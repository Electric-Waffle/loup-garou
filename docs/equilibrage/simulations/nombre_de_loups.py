"""
Nombre de loups recommandé selon le nombre de joueurs et la richesse des pouvoirs du village.

DÉROULÉ
    1. Trois profils de table (pouvoirs du village), de 6 à 16 joueurs, de 1 à 5 Loups-Garous.
    2. Pour chaque case : taux de victoire du village (5 000 parties).
    3. Recommandation : le nombre de loups qui place le village au plus près de 50 %.
    4. « Équivalent-loup » : ce que vaut un loup de plus, pour convertir la force d'une carte.

POURQUOI simuler les profils plutôt qu'additionner des points : la prédiction par points se
trompe de 12,5 points en médiane (validation de experiences_v2.py), à cause des interactions
et de la parité (nombre pair ou impair de joueurs).
"""
import random
from collections import Counter

import paqari_modele as pm

PROFILS = {
    "léger (Voyante, Sorcière)": ["voyante", "sorciere"],
    "classique (+ Salvateur, Chasseur)": ["voyante", "sorciere", "salvateur", "chasseur"],
    "riche (+ Bâtisseur, Pleureuse, Paysan)": ["voyante", "sorciere", "salvateur", "chasseur", "batisseur", "pleureuse", "paysan"],
}
N = 5000


def village(cartes, graine):
    rng = random.Random(graine)
    return Counter(pm.camp_du_vainqueur(pm.jouer_une_partie(list(cartes), pm.Regles(), rng)[0]) for _ in range(N))["village"] / N


for nom, pouvoirs in PROFILS.items():
    print(f"\nProfil {nom}")
    print("   joueurs |" + "".join(f"{w:^8}" for w in range(1, 6)) + "| recommandé")
    for n in range(6, 17):
        if len(pouvoirs) + 1 > n:
            continue
        ligne, meilleur = [], None
        for w in range(1, 6):
            if w >= n / 2 or w + len(pouvoirs) > n:
                ligne.append("   —   ")
                continue
            cartes = ["loup"] * w + pouvoirs + ["villageois"] * (n - w - len(pouvoirs))
            t = village(cartes, 1000 * n + w)
            ligne.append(f" {100 * t:5.1f}  ")
            if meilleur is None or abs(t - 0.5) < abs(meilleur[1] - 0.5):
                meilleur = (w, t)
        print(f"   {n:7} |" + "".join(ligne) + f"| {meilleur[0]} loup(s) ({100 * meilleur[1]:.0f} %)")

print("\nÉquivalent-loup : écart de victoire du village quand on ajoute un Loup-Garou (10 joueurs)")
for nom, pouvoirs in PROFILS.items():
    ecarts = []
    for w in (2, 3):
        a = village(["loup"] * w + pouvoirs + ["villageois"] * (10 - w - len(pouvoirs)), 77)
        b = village(["loup"] * (w + 1) + pouvoirs + ["villageois"] * (10 - w - 1 - len(pouvoirs)), 77)
        ecarts.append(b - a)
    print(f"   {nom:40} {100 * ecarts[0]:+.1f} pts (2 → 3 loups), {100 * ecarts[1]:+.1f} pts (3 → 4 loups)")
