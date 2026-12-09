# Équilibrage de Paqari

Ce dossier rassemble l'analyse d'équilibrage des cartes et des événements, et le code des simulations qui la fondent.

| Fichier | Contenu |
| --- | --- |
| [`cartes-et-evenements.md`](cartes-et-evenements.md) | **Le rapport.** Il contient la valeur de chaque carte et de chaque événement, les distributions à éviter, le nombre de loups recommandé, les correctifs mesurés et la to-do list. |
| [`simulations/`](simulations/) | Le modèle réduit en Python et les scripts de mesure. |
| [`simulations/resultats/`](simulations/resultats/) | Les sorties brutes des scripts, telles qu'utilisées dans le rapport (20 000 parties par mesure). |

Le premier rapport, [« Paqari — analyse d'équilibrage »](https://claude.ai/artifact/MVp3XqNauZjQ1GXLXtmVAE), jugeait la distribution des cartes au hasard. Il ne vaut que si l'oracle laisse faire le hasard. Celui-ci part du principe que l'oracle compose la table.

## Ce que fait la page Oracle de l'application

Le tableau « Distributions à éviter » de la page Oracle (`src/ui/Oracle.tsx`) reprend la section du même nom du rapport. Si un chiffre change dans le rapport, mets-le aussi à jour dans `DISTRIBUTIONS_A_EVITER`.

## Relancer les simulations

Python 3.10 ou plus récent, sans dépendance. Lance chaque script depuis le dossier `simulations/`.

```bash
cd docs/equilibrage/simulations
python3 experiences_v2.py 20000   # valeur des cartes et des événements, distributions (D1 à D12)
python3 correctifs_cartes.py      # correctifs avant / après
python3 nombre_de_loups.py        # tableau du nombre de loups et équivalents-loups
python3 sensibilite_loups.py      # même tableau, village méfiant
python3 info_sourcier.py          # valeur d'information du Sourcier (énumération exacte)
```

Avec l'argument `20000`, `experiences_v2.py` est long : il joue des millions de parties. Un petit nombre (`300`) suffit pour vérifier que tout tourne.

## Fichiers du dossier `simulations/`

| Fichier | Rôle |
| --- | --- |
| `paqari_modele.py` | Modèle réduit d'une partie : nuit, aube, jour, avec des bots. Il couvre 38 cartes et 32 événements. Les correctifs sont des options de `Regles`. |
| `experiences_v2.py` | Mesures C (cartes), E (événements), D (distributions) et L (validation des équivalents-loups). |
| `correctifs_cartes.py` | Mesure avant et après de chaque correctif proposé. |
| `nombre_de_loups.py` / `sensibilite_loups.py` | Recommandation du nombre de loups, de 6 à 16 joueurs. |
| `info_sourcier.py` | Calcul exact de l'information que donne le Sourcier. |
| `gabarits_simulation.py` | Outils statistiques du skill (intervalle de Wilson, etc.). |

## Limites du modèle

- Les bots ne débattent pas, et les loups ne mentent pas : le niveau absolu favorise un peu le village.
- Les cartes de parole sont jugées par raisonnement (Stratège, Hurleur, Arlequin, Loup savant, Loup hypnotiseur).
- La prise d'otage du Conquistador n'est pas simulée.

Les écarts entre variantes sont plus solides que les pourcentages absolus. Les vraies parties restent l'arbitre final : la to-do list du rapport propose de noter leurs résultats pour recaler les tableaux.
