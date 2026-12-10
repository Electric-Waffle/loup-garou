"""
Valeur d'information du Sourcier comparée à la Voyante (calcul exact par énumération, [Calculé]).

Question : après une réponse du Sourcier (« le non-villageois le plus proche du testé est à d places »),
combien de joueurs restent candidats pour être ce non-villageois, et quelle est la probabilité de
désigner un ennemi en votant au hasard parmi eux ? On compare au vote à l'aveugle.

Table de n joueurs en cercle, k ennemis placés au hasard, le testé est un villageois.
CONCEPT : entropie et réduction d'incertitude, ici mesurées simplement par la taille de l'ensemble
de candidats et la probabilité de toucher un ennemi.
"""
import itertools
from fractions import Fraction


def distance(i, j, n):
    d = abs(i - j) % n
    return min(d, n - d)


def analyse(n, k):
    teste = 0
    places = list(range(1, n))
    total = 0
    proba_touche = Fraction(0)
    taille_moy = Fraction(0)
    for ennemis in itertools.combinations(places, k):
        d = min(distance(teste, e, n) for e in ennemis)
        candidats = [p for p in places if distance(teste, p, n) == d]
        touches = sum(1 for c in candidats if c in ennemis)
        proba_touche += Fraction(touches, len(candidats))
        taille_moy += len(candidats)
        total += 1
    return float(proba_touche / total), float(taille_moy / total), k / (n - 1)


for n, k in ((8, 2), (10, 2), (10, 3), (12, 3), (14, 4)):
    p, t, aveugle = analyse(n, k)
    print(f"{n} joueurs, {k} non-villageois : candidats après réponse {t:.2f} ; "
          f"P(toucher un ennemi en votant parmi eux) {100 * p:.0f} % contre {100 * aveugle:.0f} % à l'aveugle "
          f"(Voyante : 100 % sur sa cible si elle est ennemie, une nuit sur une)")
