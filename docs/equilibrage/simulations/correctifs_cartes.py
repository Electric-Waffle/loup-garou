"""Correctifs de cartes : valeur avant / après dans les contextes A et B (20 000 parties par mesure).
Mêmes tables et mêmes graines que experiences_v2.py."""
from dataclasses import replace
import paqari_modele as pm
from experiences_v2 import CONTEXTE_A, CONTEXTE_B, variante, jouer, taux

N = 20_000
BASE = pm.Regles()
ESSAIS = [
    ("ancien", "pas de catastrophe quand il est voté", replace(BASE, ancien_catastrophe=False)),
    ("marchand", "fèves perdues s'il est dévoré", replace(BASE, feves_perdues_si_mordu=True)),
    ("loup-salamandre", "une nuit sur deux", replace(BASE, salamandre_toutes_les=2)),
    ("loup-salamandre", "ne peut pas se protéger lui-même", replace(BASE, salamandre_pas_elle_meme=True)),
    ("fetard", "la fête dure 2 nuits", replace(BASE, fetard_nuits=2)),
    ("loup-demon", "possession seulement avant le tour 3", replace(BASE, demon_tour_max=3)),
    ("skinwalker", "Loup Blanc (une nuit sur deux, gagne seul)", replace(BASE, skinwalker_toutes_les=2, skinwalker_seul_survivant=True)),
    ("aberration", "une nuit sur deux", replace(BASE, aberration_toutes_les=2)),
    ("cupidon", "amoureux gagnants seulement derniers survivants", replace(BASE, amoureux_derniers_survivants=True)),
]


def valeur(role, ctx, regles):
    sans, avec = variante(ctx, role)
    return taux(jouer(avec, regles, N, 1)[0], N) - taux(jouer(sans, regles, N, 1)[0], N), jouer(avec, regles, N, 1)[0]


for role, libelle, regles in ESSAIS:
    cellules = []
    for ctx in (CONTEXTE_A, CONTEXTE_B):
        avant, ca = valeur(role, ctx, BASE)
        apres, cb = valeur(role, ctx, regles)
        cellules.append(f"{100 * avant:+5.1f} → {100 * apres:+5.1f}")
    solo = ""
    if role in ("skinwalker", "aberration", "fou"):
        solo = f" | victoires {role} (B) {100 * ca[role] / N:.1f} → {100 * cb[role] / N:.1f} %"
    if role == "cupidon":
        solo = f" | amoureux (B) {100 * ca['amoureux'] / N:.1f} → {100 * cb['amoureux'] / N:.1f} %"
    print(f"{role:16} {libelle:48} A : {cellules[0]} | B : {cellules[1]}{solo}")
