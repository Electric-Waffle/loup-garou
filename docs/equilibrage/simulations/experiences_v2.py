"""
Mesures v2 : force de chaque carte, effet de chaque événement, distributions à surveiller,
nombre de loups recommandé (barème de points).

DÉROULÉ
    C. Cartes : valeur marginale dans deux contextes (table sans pouvoir, table classique).
    E. Événements : imposés au jour 1 puis au jour 3 ; effet moyen et effet selon le camp du maire.
    D. Distributions à surveiller : des tables concrètes, jouées telles quelles.
    L. Barème : table de base (joueurs × loups) et validation de la prédiction par points.

CONCEPT : valeur marginale = écart de victoire du village quand une carte remplace un Villageois
(ou un Loup-Garou), toutes choses égales par ailleurs. C'est la méthode du bot étalon de Dominion.
"""
from __future__ import annotations

import random
import statistics
import sys
from collections import Counter, defaultdict

import paqari_modele as pm
from gabarits_simulation import wilson_interval

N = int(sys.argv[1]) if len(sys.argv) > 1 else 20_000
REGLES = pm.Regles()

CONTEXTE_A = ["loup"] * 2 + ["villageois"] * 8                                   # sans pouvoir
CONTEXTE_B = ["loup"] * 3 + ["voyante", "sorciere", "salvateur", "chasseur"] + ["villageois"] * 3   # classique

CARTES_SIMULEES = ["voyante", "sorciere", "salvateur", "chasseur", "ancien", "cupidon", "batisseur", "conquistador",
                   "marchand", "paysan", "pleureuse", "fetard", "rat", "fee", "pretre", "beau-parleur",
                   "loup-voyante", "loup-salamandre", "loup-vampire", "loup-demon", "loup-barbare",
                   "loup-amoureux", "loup-succube", "alux", "rat-garou", "pretre-impur", "faux-parleur",
                   "fou", "skinwalker", "aberration"]


def jouer(cartes, regles: pm.Regles, n: int, graine: int):
    rng = random.Random(graine)
    issues, par_maire = Counter(), defaultdict(Counter)
    for _ in range(n):
        v, _, camp_maire = pm.jouer_une_partie(list(cartes), regles, rng)
        v = pm.camp_du_vainqueur(v)
        issues[v] += 1
        par_maire[camp_maire][v] += 1
    return issues, par_maire


def taux(c: Counter, n: int) -> float:
    return c["village"] / n


def ic(k: int, n: int) -> str:
    lo, hi = wilson_interval(k, n)
    return f"[{100 * lo:.1f} ; {100 * hi:.1f}]"


def variante(contexte: list[str], role: str) -> tuple[list[str], list[str]]:
    """(table sans la carte, table avec la carte). Si la carte est déjà dans le contexte,
    on la compare à la même table où elle est remplacée par une carte de base."""
    if role in contexte:
        sans = list(contexte)
        sans[sans.index(role)] = "loup" if pm.CAMP[role] == "loups" else "villageois"
        return sans, list(contexte)
    avec = list(contexte)
    avec[avec.index("loup" if pm.CAMP[role] == "loups" else "villageois")] = role
    return list(contexte), avec


def mesurer_cartes() -> dict:
    print(f"C — Valeur de chaque carte (écart de victoire du village, {N} parties par mesure, sans événement)")
    base_a = taux(jouer(CONTEXTE_A, REGLES, N, 1)[0], N)
    base_b = taux(jouer(CONTEXTE_B, REGLES, N, 1)[0], N)
    print(f"   Contexte A (10 joueurs, 2 Loups-Garous, 8 Villageois) : village {100 * base_a:.1f} %")
    print(f"   Contexte B (10 joueurs, 3 Loups-Garous, Voyante, Sorcière, Salvateur, Chasseur, 3 Villageois) : "
          f"village {100 * base_b:.1f} %")
    print(f"   {'carte':16} {'A : écart':>10} {'B : écart':>10}   autres issues (B)")
    valeurs = {}
    for role in CARTES_SIMULEES:
        ecarts = []
        autres_b = ""
        for ctx, graine in ((CONTEXTE_A, 1), (CONTEXTE_B, 1)):
            sans, avec = variante(ctx, role)
            c_sans = jouer(sans, REGLES, N, graine)[0]
            c_avec = jouer(avec, REGLES, N, graine)[0]
            ecarts.append(taux(c_avec, N) - taux(c_sans, N))
            if ctx is CONTEXTE_B:
                autres_b = ", ".join(f"{k} {100 * v / N:.1f} %" for k, v in c_avec.items() if k not in ("village", "loups") and v)
        valeurs[role] = tuple(ecarts)
        print(f"   {role:16} {100 * ecarts[0]:+9.1f}  {100 * ecarts[1]:+9.1f}   {autres_b}")
    return valeurs


def mesurer_evenements() -> None:
    print(f"\nE — Événements imposés dans le contexte B ({N} parties par mesure). Écart en points de victoire "
          "du village par rapport au Soleil le même jour ; puis selon le camp du maire ce jour-là.")
    for jour_force in (1, 3):
        ref, ref_maire = jouer(CONTEXTE_B, pm.Regles(evenement_force="soleil", jour_force=jour_force), N, 7)
        print(f"   Jour {jour_force} — Soleil : village {100 * taux(ref, N):.1f} %"
              f" | maire villageois {pct_maire(ref_maire, 'village')} | maire loup {pct_maire(ref_maire, 'loups')}")
        lignes = []
        for ev in pm.TOUS_LES_EVENEMENTS[1:]:
            c, par_maire = jouer(CONTEXTE_B, pm.Regles(evenement_force=ev, jour_force=jour_force), N, 7)
            ecart = taux(c, N) - taux(ref, N)
            ev_v = ecart_maire(par_maire, ref_maire, "village")
            ev_l = ecart_maire(par_maire, ref_maire, "loups")
            autres = ", ".join(f"{k} {100 * v / N:.1f} %" for k, v in c.items() if k not in ("village", "loups") and v)
            lignes.append((ecart, ev, ev_v, ev_l, autres))
        for ecart, ev, ev_v, ev_l, autres in sorted(lignes):
            print(f"     {ev:22} {100 * ecart:+6.1f} pts | maire villageois {ev_v} | maire loup {ev_l}"
                  + (f" | {autres}" if autres else ""))


def pct_maire(par_maire, camp) -> str:
    n = sum(par_maire[camp].values())
    return f"{100 * par_maire[camp]['village'] / n:.1f} % (n={n})" if n else "—"


def ecart_maire(par_maire, ref_maire, camp) -> str:
    n, n_ref = sum(par_maire[camp].values()), sum(ref_maire[camp].values())
    if n < 200 or n_ref < 200:
        return "   —   "
    return f"{100 * (par_maire[camp]['village'] / n - ref_maire[camp]['village'] / n_ref):+6.1f}"


DISTRIBUTIONS = {
    "D1  8 j. — Cupidon + Loup amoureux": ["loup-amoureux", "loup", "cupidon", "voyante", "sorciere", "villageois", "villageois", "villageois"],
    "D1b 12 j. — Cupidon + Loup amoureux + Loup succube": ["loup-amoureux", "loup-succube", "loup", "cupidon", "voyante", "sorciere", "salvateur"] + ["villageois"] * 5,
    "D2  8 j. — Loup-démon + Ancien": ["loup-demon", "loup", "ancien", "voyante", "sorciere", "salvateur", "chasseur", "villageois"],
    "D3  10 j. — Skinwalker + Aberration": ["loup", "loup", "skinwalker", "aberration", "voyante", "sorciere", "salvateur", "chasseur", "villageois", "villageois"],
    "D4  10 j. — Loup voyante sans Salvateur": ["loup-voyante", "loup", "loup", "voyante", "sorciere", "chasseur"] + ["villageois"] * 4,
    "D4b 10 j. — Loup voyante avec Salvateur": ["loup-voyante", "loup", "loup", "voyante", "sorciere", "salvateur", "chasseur"] + ["villageois"] * 3,
    "D5  8 j. — Fou avec 2 loups": ["fou", "loup", "loup", "voyante", "sorciere", "villageois", "villageois", "villageois"],
    "D6  8 j. — Bâtisseur, 2 loups": ["batisseur", "loup", "loup", "voyante", "sorciere", "villageois", "villageois", "villageois"],
    "D7  10 j. — 3 hybrides (Fée, Prêtre, Beau Parleur)": ["loup", "loup", "fee", "pretre", "beau-parleur", "voyante"] + ["villageois"] * 4,
    "D8  10 j. — Loup salamandre + Voyante": ["loup-salamandre", "loup", "voyante", "sorciere", "salvateur", "chasseur"] + ["villageois"] * 4,
    "D9  12 j. — sans Voyante, 3 loups, protections": ["loup"] * 3 + ["sorciere", "salvateur", "chasseur", "ancien", "fetard", "paysan", "marchand", "villageois", "villageois"],
    "D10 12 j. — 3 loups spéciaux lourds (vampire, démon, salamandre)": ["loup-vampire", "loup-demon", "loup-salamandre", "voyante", "sorciere", "salvateur", "chasseur", "ancien"] + ["villageois"] * 4,
    "D11 8 j. — 1 seul loup + Voyante": ["loup", "voyante", "sorciere", "salvateur"] + ["villageois"] * 4,
    "D12 10 j. — Pleureuse + Fée + Paysan (village qui bloque)": ["loup", "loup", "loup", "pleureuse", "fee", "paysan", "voyante"] + ["villageois"] * 3,
}


def mesurer_distributions() -> None:
    print(f"\nD — Distributions à surveiller ({N} parties chacune, sans événement)")
    for nom, cartes in DISTRIBUTIONS.items():
        c, _ = jouer(cartes, REGLES, N, 11)
        detail = " ; ".join(f"{k} {100 * v / N:.1f} %" for k, v in c.most_common())
        print(f"   {nom:62} {detail}")


def bareme(valeurs: dict) -> None:
    print(f"\nL — Barème : village (%) sur une table sans pouvoir, selon joueurs × loups ({N // 2} parties par case)")
    base = {}
    print("   joueurs |" + "".join(f"{w:^8}" for w in range(1, 6)))
    for n in range(6, 17):
        ligne = []
        for w in range(1, 6):
            if w >= n / 2:
                ligne.append("   —   ")
                continue
            t = taux(jouer(["loup"] * w + ["villageois"] * (n - w), REGLES, N // 2, 100 * n + w)[0], N // 2)
            base[(n, w)] = t
            ligne.append(f" {100 * t:5.1f}  ")
        print(f"   {n:7} |" + "".join(ligne))

    # Validation : prédiction (base + somme des valeurs A) contre simulation, sur des tables d'oracle plausibles
    print("\n   Validation de la prédiction par points (300 tables composées au hasard parmi les cartes simulées, "
          "sans solitaire, 1 000 parties chacune)")
    rng = random.Random(5)
    village_pool = [r for r in CARTES_SIMULEES if pm.CAMP[r] == "village"]
    loups_pool = [r for r in CARTES_SIMULEES if pm.CAMP[r] == "loups"]
    erreurs, ecarts = [], []
    for k in range(300):
        n = rng.randint(7, 14)
        w = max(1, min(4, round(n / 4) + rng.choice((-1, 0, 0, 1))))
        speciaux_loups = rng.sample(loups_pool, rng.randint(0, w))
        speciaux_village = rng.sample(village_pool, rng.randint(1, min(n - w, 6)))
        cartes = speciaux_loups + ["loup"] * (w - len(speciaux_loups)) + speciaux_village
        cartes += ["villageois"] * (n - len(cartes))
        if not any(c not in pm.HYBRIDES_LOUPS for c in cartes if pm.CAMP[c] == "loups"):
            continue
        predit = base[(n, w)] + sum(valeurs[c][0] for c in cartes if c in valeurs)
        predit = min(max(predit, 0.0), 1.0)
        reel = taux(jouer(cartes, REGLES, 1000, 900 + k)[0], 1000)
        erreurs.append(abs(predit - reel))
        ecarts.append((predit, reel))
    erreurs.sort()
    print(f"   erreur absolue : médiane {100 * statistics.median(erreurs):.1f} pts, "
          f"80e centile {100 * erreurs[int(0.8 * len(erreurs))]:.1f} pts, max {100 * erreurs[-1]:.1f} pts "
          f"(sur {len(erreurs)} tables)")
    proches = [(p, r) for p, r in ecarts if 0.35 <= p <= 0.65]
    if proches:
        dans = sum(0.3 <= r <= 0.7 for _, r in proches) / len(proches)
        print(f"   tables prédites entre 35 et 65 % : {len(proches)} ; réellement entre 30 et 70 % : {100 * dans:.0f} %")


if __name__ == "__main__":
    valeurs = mesurer_cartes()
    mesurer_evenements()
    mesurer_distributions()
    bareme(valeurs)
