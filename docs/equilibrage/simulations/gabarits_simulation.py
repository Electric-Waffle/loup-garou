"""
Gabarits de simulation pour l'analyse d'équilibrage d'un jeu.

Rôle du fichier
---------------
Une boîte à outils de petites fonctions indépendantes, chacune répondant à UNE
question d'équilibrage fréquente. On copie le gabarit utile, on remplace le
modèle de jeu jouet par les règles du jeu étudié, et on exécute.

Déroulé type d'une analyse chiffrée
-----------------------------------
1. Formuler la question (« le premier joueur gagne-t-il trop souvent ? »).
2. Choisir le gabarit : calcul exact (hypergéométrique, Lanchester) si possible,
   Monte-Carlo sinon.
3. Fixer les hypothèses (bots, règles simplifiées) et les écrire en clair.
4. Lancer assez d'itérations pour que l'intervalle de confiance soit étroit.
5. Rapporter : résultat, IC 95 %, hypothèses, limites.

PATTERN : chaque simulation reçoit un `random.Random` en paramètre au lieu
d'utiliser le module `random` global.
POURQUOI : on peut fixer la graine (reproductibilité) et lancer plusieurs
simulations indépendantes sans qu'elles se perturbent. C'est de l'injection de
dépendance appliquée au hasard : la source d'aléa est un service fourni de
l'extérieur, comme un service injecté par le container Symfony.
"""

from __future__ import annotations

import math
import random
from collections import Counter
from dataclasses import dataclass
from typing import Callable, Sequence


# ---------------------------------------------------------------------------
# 1. Outils statistiques : un taux sans intervalle de confiance ne veut rien dire
# ---------------------------------------------------------------------------

def wilson_interval(successes: int, trials: int, z: float = 1.96) -> tuple[float, float]:
    """Intervalle de confiance à 95 % d'un taux (victoires / parties).

    CONCEPT : intervalle de Wilson. L'approximation naïve p ± 1,96·√(p(1−p)/n)
    déraille près de 0 % ou 100 % et pour de petits n ; Wilson reste correct.
    Lecture : « le vrai taux de victoire est, avec 95 % de confiance, dans
    [bas, haut] ». Si 50 % est dans l'intervalle, on ne peut pas conclure à un
    déséquilibre.
    """
    if trials == 0:
        return (0.0, 1.0)
    p = successes / trials
    denominator = 1 + z**2 / trials
    centre = (p + z**2 / (2 * trials)) / denominator
    half_width = z * math.sqrt(p * (1 - p) / trials + z**2 / (4 * trials**2)) / denominator
    return (centre - half_width, centre + half_width)


def games_needed(margin: float, p: float = 0.5, z: float = 1.96) -> int:
    """Nombre de parties pour mesurer un taux à ± `margin` près.

    POURQUOI : avant de simuler, on décide de la précision voulue. Pour
    distinguer 52 % de 50 %, il faut une marge de 1 point, soit ~9 600 parties ;
    les « 100 parties de test » d'un playtest humain donnent ± 10 points.
    """
    return math.ceil(z**2 * p * (1 - p) / margin**2)


# ---------------------------------------------------------------------------
# 2. Probabilités de pioche : calcul exact avant tout Monte-Carlo
# ---------------------------------------------------------------------------

def prob_at_least_one(deck_size: int, copies: int, cards_seen: int) -> float:
    """P(voir au moins 1 des `copies` exemplaires en `cards_seen` cartes vues).

    CONCEPT : loi hypergéométrique (tirage SANS remise). P(aucune) =
    C(N−K, n) / C(N, n). Le complément donne « au moins une ».
    Exemple : 3 exemplaires dans 40 cartes, main de 7 → ≈ 45 %.
    """
    if cards_seen > deck_size:
        return 1.0
    p_none = math.comb(deck_size - copies, cards_seen) / math.comb(deck_size, cards_seen)
    return 1 - p_none


def prob_combo(deck: Sequence[str], pieces: Sequence[str], cards_seen: int,
               rng: random.Random, iterations: int = 100_000) -> float:
    """P(avoir TOUTES les pièces d'un combo parmi `cards_seen` cartes), par Monte-Carlo.

    POURQUOI Monte-Carlo ici : avec plusieurs pièces différentes et des copies
    multiples, la formule exacte (hypergéométrique multivariée) devient pénible ;
    la simulation est simple et vérifiable.
    ATTENTION : ce modèle ignore les effets de pioche supplémentaire, de
    recherche (tutor) et de mulligan. Ajoute-les si le jeu en a, ils changent
    souvent tout.
    """
    needed = Counter(pieces)
    hits = 0
    cards = list(deck)
    for _ in range(iterations):
        seen = Counter(rng.sample(cards, cards_seen))
        if all(seen[card] >= count for card, count in needed.items()):
            hits += 1
    return hits / iterations


# ---------------------------------------------------------------------------
# 3. Duel de stratégies : le « bot étalon » (méthode Dominion / Big Money)
# ---------------------------------------------------------------------------

# Une partie = fonction (stratégie du joueur 0, stratégie du joueur 1, rng) → 0 ou 1.
GameFn = Callable[[Callable, Callable, random.Random], int]


@dataclass
class DuelResult:
    wins_a: int
    games: int
    first_player_wins: int

    @property
    def win_rate_a(self) -> float:
        return self.wins_a / self.games

    @property
    def first_player_rate(self) -> float:
        return self.first_player_wins / self.games


def duel(play_game: GameFn, strategy_a: Callable, strategy_b: Callable,
         games: int, rng: random.Random) -> DuelResult:
    """Fait jouer A contre B en alternant qui commence.

    PATTERN : Strategy. Les stratégies sont des fonctions interchangeables
    passées en paramètre ; le moteur de jeu ne sait pas qui il fait jouer.
    POURQUOI alterner les sièges : sinon l'avantage du premier joueur se mêle
    à la force de la stratégie et fausse la mesure. En alternant, on mesure les
    deux séparément : `win_rate_a` (force de A) et `first_player_rate`
    (avantage du siège).
    """
    wins_a = first_wins = 0
    for game_index in range(games):
        a_starts = game_index % 2 == 0
        players = (strategy_a, strategy_b) if a_starts else (strategy_b, strategy_a)
        winner_seat = play_game(players[0], players[1], rng)
        a_won = (winner_seat == 0) == a_starts
        wins_a += a_won
        first_wins += winner_seat == 0
    return DuelResult(wins_a, games, first_wins)


# ---------------------------------------------------------------------------
# 4. Snowball et rattrapage : comment un petit écart évolue
# ---------------------------------------------------------------------------

def simulate_lead(rounds: int, snowball: float, catch_up: float, noise: float,
                  rng: random.Random, start_lead: float = 0.0) -> float:
    """Évolution de l'écart entre deux joueurs de même niveau.

    Modèle : à chaque manche, écart += snowball·écart − catch_up·écart + bruit.
    - `snowball` (boucle positive) : l'avance rapporte de l'avance (or, territoire).
    - `catch_up` (boucle négative) : la prime au retardataire (bounty de comeback
      de Dota, upkeep de Warcraft III, conflits de Dune).
    - `noise` : le hasard et les erreurs de jeu.
    CONCEPT : si snowball > catch_up, l'écart croît exponentiellement : la
    partie est décidée tôt et la fin n'est qu'une formalité. Si catch_up >
    snowball, l'écart revient vers 0 : les parties restent ouvertes, mais le
    bon début de partie compte moins.
    """
    lead = start_lead
    for _ in range(rounds):
        lead += (snowball - catch_up) * lead + rng.gauss(0, noise)
    return lead


def decided_early_rate(snowball: float, catch_up: float, rng: random.Random,
                       iterations: int = 5_000, rounds: int = 30, check_at: int = 10) -> float:
    """Part des parties où le leader de la manche `check_at` gagne à la fin.

    Indicateur utile : proche de 50 %, le début ne compte pas ; proche de 100 %,
    tout se joue au début (snowball). Les jeux compétitifs visent souvent
    65-80 % : l'avance compte, sans être définitive. [Estimé : ordre de grandeur]
    """
    same_leader = 0
    for _ in range(iterations):
        lead_mid = simulate_lead(check_at, snowball, catch_up, 1.0, rng)
        lead_end = simulate_lead(rounds - check_at, snowball, catch_up, 1.0, rng, start_lead=lead_mid)
        same_leader += (lead_mid > 0) == (lead_end > 0)
    return same_leader / iterations


# ---------------------------------------------------------------------------
# 5. Matrice de contres : existe-t-il une option dominante ?
# ---------------------------------------------------------------------------

def nash_mixed_strategy(payoff: Sequence[Sequence[float]]) -> tuple[list[float], float]:
    """Stratégie mixte optimale d'un jeu à somme nulle (matrice ligne vs colonne).

    `payoff[i][j]` = taux de victoire de l'option i contre l'option j (0 à 1).
    CONCEPT : équilibre de Nash en stratégie mixte. C'est la fréquence de jeu
    de chaque option qu'aucun adversaire ne peut exploiter. Lecture :
    - une option à 0 % à l'équilibre est dominée (jamais utile à haut niveau) ;
    - une option proche de 100 % est dominante (la méta s'y réduit) ;
    - un bon équilibrage donne des poids répartis sur beaucoup d'options.
    POURQUOI la programmation linéaire : c'est la méthode exacte standard ;
    scipy la résout en une ligne une fois le problème posé.
    """
    from scipy.optimize import linprog

    n = len(payoff)
    # Variables : x_0..x_{n-1} (fréquences), v (valeur garantie). On maximise v.
    c = [0.0] * n + [-1.0]
    # Pour chaque réponse adverse j : v − Σ_i x_i·payoff[i][j] ≤ 0
    a_ub = [[-payoff[i][j] for i in range(n)] + [1.0] for j in range(n)]
    b_ub = [0.0] * n
    a_eq = [[1.0] * n + [0.0]]
    result = linprog(c, A_ub=a_ub, b_ub=b_ub, A_eq=a_eq, b_eq=[1.0],
                     bounds=[(0, 1)] * n + [(None, None)])
    return [float(x) for x in result.x[:n]], float(result.x[n])


# ---------------------------------------------------------------------------
# 6. Empilement d'effets : additif, multiplicatif, hyperbolique, plafonné
# ---------------------------------------------------------------------------

def stacking_curves(per_stack: float, max_stacks: int) -> dict[str, list[float]]:
    """Valeur totale d'un bonus empilé n fois, selon la formule d'empilement.

    POURQUOI c'est central : la formule d'empilement décide si un objet trouvé
    20 fois casse le jeu. Risk of Rain 2 utilise les quatre :
    - linéaire : n·b (prévisible, peut devenir énorme) ;
    - multiplicatif/exponentiel : (1+b)^n − 1 (explose : à réserver au PvE) ;
    - hyperbolique : 1 − 1/(1 + b·n) (tend vers 100 % sans l'atteindre) ;
    - plafonné : min(n·b, 1) (simple, mais les exemplaires au-delà du plafond
      deviennent inutiles).
    """
    curves: dict[str, list[float]] = {"lineaire": [], "multiplicatif": [], "hyperbolique": [], "plafonne": []}
    for n in range(1, max_stacks + 1):
        curves["lineaire"].append(n * per_stack)
        curves["multiplicatif"].append((1 + per_stack) ** n - 1)
        curves["hyperbolique"].append(1 - 1 / (1 + per_stack * n))
        curves["plafonne"].append(min(n * per_stack, 1.0))
    return curves


# ---------------------------------------------------------------------------
# 7. Combat d'armées : loi carrée de Lanchester
# ---------------------------------------------------------------------------

def lanchester_square(units_a: float, dps_a: float, hp_a: float,
                      units_b: float, dps_b: float, hp_b: float, dt: float = 0.01) -> tuple[str, float]:
    """Qui gagne un combat à distance où chacun peut viser n'importe qui ?

    CONCEPT : loi carrée de Lanchester. La force d'une armée vaut
    (nombre)² × efficacité par unité. Doubler l'effectif quadruple la force :
    c'est pourquoi, en STR, une unité « 10 % moins chère » vaut bien plus que
    10 % en masse, et pourquoi les dégâts de zone (splash) servent de
    contre-poids naturel.
    """
    while units_a > 0 and units_b > 0:
        losses_b = units_a * dps_a / hp_b * dt
        losses_a = units_b * dps_b / hp_a * dt
        units_a, units_b = units_a - losses_a, units_b - losses_b
    return ("A", max(units_a, 0)) if units_a > 0 else ("B", max(units_b, 0))


# ---------------------------------------------------------------------------
# 8. Diversité d'une méta : combien d'options sont réellement jouées ?
# ---------------------------------------------------------------------------

def meta_diversity(play_counts: dict[str, int]) -> dict[str, float]:
    """Indices de diversité à partir des fréquences de jeu.

    CONCEPT : le « nombre effectif d'options » (exp de l'entropie de Shannon)
    répond à : « la méta ressemble à combien d'options également jouées ? ».
    Un jeu avec 120 héros dont 15 jouent tout vaut ~15, pas 120.
    L'indice de Simpson inverse (1/Σp²) est plus sensible aux options dominantes.
    """
    total = sum(play_counts.values())
    shares = [count / total for count in play_counts.values() if count > 0]
    shannon = -sum(p * math.log(p) for p in shares)
    return {
        "options_disponibles": len(play_counts),
        "nombre_effectif_shannon": math.exp(shannon),
        "simpson_inverse": 1 / sum(p * p for p in shares),
        "part_option_la_plus_jouee": max(shares),
    }


# ---------------------------------------------------------------------------
# 9. Part de compétence vs part de hasard (et format de match)
# ---------------------------------------------------------------------------

def skill_gap(win_rate_strong_vs_random: float, players: int) -> float:
    """Écart normalisé entre un bot compétent et un bot aléatoire.

    0 = la compétence ne sert à rien (pur hasard, ex. la Bataille) ;
    1 = le bon joueur gagne toujours (ex. échecs entre maître et débutant).
    Le taux de base d'un joueur sur `players` est 1/players ; on mesure la
    part de l'écart maximal possible que la compétence réalise.
    ATTENTION : la mesure dépend de la qualité du « bon » bot. Un bot naïf
    sous-estime la part de compétence ; c'est une borne basse.
    """
    base = 1 / players
    return (win_rate_strong_vs_random - base) / (1 - base)


def match_win_probability(p: float, best_of: int) -> float:
    """P(gagner un match en `best_of` manches) quand on gagne chaque manche avec p.

    CONCEPT : loi binomiale. On gagne le match si l'on gagne au moins ⌈N/2⌉ manches.
    POURQUOI : c'est le correctif de variance le moins coûteux pour un jeu court.
    Exemple : p = 0,60 → BO1 60 %, BO7 71 % ; p = 0,53 → BO7 56 % seulement.
    Si p est trop proche de 50 %, aucun format raisonnable ne suffit : il faut changer
    les règles pour augmenter la part de compétence par manche.
    """
    need = best_of // 2 + 1
    return sum(math.comb(best_of, k) * p**k * (1 - p)**(best_of - k)
               for k in range(need, best_of + 1))


# ---------------------------------------------------------------------------
# Démonstration : exécuter `python3 gabarits_simulation.py`
# ---------------------------------------------------------------------------

def _toy_dice_game(first: Callable, second: Callable, rng: random.Random) -> int:
    """Jeu jouet : chacun lance 2d6 + bonus de stratégie ; le premier gagne les égalités."""
    score_first = rng.randint(1, 6) + rng.randint(1, 6) + first()
    score_second = rng.randint(1, 6) + rng.randint(1, 6) + second()
    return 0 if score_first >= score_second else 1


if __name__ == "__main__":
    rng = random.Random(42)

    print("1. Parties nécessaires pour ±1 point :", games_needed(0.01))
    print("   IC 95 % de 540 victoires / 1000 :", tuple(round(x, 3) for x in wilson_interval(540, 1000)))

    print("2. P(≥1 exemplaire sur 3, deck 40, 7 cartes) :", round(prob_at_least_one(40, 3, 7), 3))
    deck = ["A"] * 2 + ["B"] * 2 + ["X"] * 26
    print("   P(combo A+B en 10 cartes, deck 30) :", round(prob_combo(deck, ["A", "B"], 10, rng, 20_000), 3))

    result = duel(_toy_dice_game, lambda: 1, lambda: 0, 20_000, rng)
    low, high = wilson_interval(result.wins_a, result.games)
    print(f"3. Stratégie +1 vs +0 : {result.win_rate_a:.3f} [{low:.3f}; {high:.3f}], "
          f"premier joueur : {result.first_player_rate:.3f}")

    for snow, catch in [(0.05, 0.0), (0.05, 0.05), (0.0, 0.05)]:
        print(f"4. snowball={snow} rattrapage={catch} → leader à mi-partie gagne :",
              round(decided_early_rate(snow, catch, rng, iterations=3_000), 3))

    rps = [[0.5, 0.2, 0.8], [0.8, 0.5, 0.2], [0.2, 0.8, 0.5]]
    weights, value = nash_mixed_strategy(rps)
    print("5. Pierre-feuille-ciseaux :", [round(w, 2) for w in weights], "valeur", round(value, 2))
    unbalanced = [[0.5, 0.6, 0.8], [0.4, 0.5, 0.3], [0.2, 0.7, 0.5]]
    weights, value = nash_mixed_strategy(unbalanced)
    print("   Matrice déséquilibrée :", [round(w, 2) for w in weights])

    curves = stacking_curves(0.15, 20)
    print("6. 20 objets à 15 % :", {k: round(v[-1], 2) for k, v in curves.items()})

    print("7. Lanchester 20 unités vs 15 unités 30 % plus fortes :",
          lanchester_square(20, 10, 100, 15, 13, 100))

    print("8. Diversité :", {k: round(v, 2) for k, v in
                             meta_diversity({"h1": 40, "h2": 30, "h3": 20, "h4": 5, "h5": 5}).items()})

    print("9. Part de compétence (bot fort gagne 45 % à 4 joueurs) :", round(skill_gap(0.45, 4), 3))

    print("10. Match BO7 avec 60 % par manche :", round(match_win_probability(0.60, 7), 3),
          "| avec 53 % :", round(match_win_probability(0.53, 7), 3))
