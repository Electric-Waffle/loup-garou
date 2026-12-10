"""Sensibilité de la recommandation : profil classique, village méfiant (visions crues 1 fois sur 2,
précision 1,2) contre la référence (9 fois sur 10, précision 1,5). 5 000 parties par case."""
import random
from collections import Counter
import paqari_modele as pm

POUVOIRS = ["voyante", "sorciere", "salvateur", "chasseur"]
for libelle, regles in (("référence", pm.Regles()), ("village méfiant", pm.Regles(confiance_voyante=0.5, precision=1.2))):
    print(f"\n{libelle}")
    for n in range(6, 17):
        cases = []
        for w in range(1, 6):
            if w >= n / 2:
                break
            cartes = ["loup"] * w + POUVOIRS + ["villageois"] * (n - w - len(POUVOIRS))
            rng = random.Random(1000 * n + w)
            t = Counter(pm.camp_du_vainqueur(pm.jouer_une_partie(list(cartes), regles, rng)[0]) for _ in range(5000))["village"] / 5000
            cases.append((w, t))
        best = min(cases, key=lambda c: abs(c[1] - 0.5))
        print(f"   {n:2} joueurs : " + "  ".join(f"{w}L {100 * t:4.1f}" for w, t in cases) + f"   → {best[0]} loups")
