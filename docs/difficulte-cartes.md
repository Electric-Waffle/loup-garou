# Difficulté des cartes, des options, des événements et des reliques (16/12, codé le 16/12)

Base de données du futur bouton **« Difficulté »** de la page Options :

1. l'oracle ouvre une modale, choisit la difficulté et le nombre de joueurs ;
2. la modale tire un mélange : cartes activées, options, relique, événements ;
3. **Activer** applique ce mélange aux réglages ; **Régénérer** en tire un autre.

Pour que ce tirage soit possible, **tout ce qui se règle a une note**, et la note d'une carte dépend des valeurs
des options qui la changent.

---

## 1. Échelle et règles de notation

**0** = compris immédiatement (Villageois) · **10** = beaucoup de pouvoirs et de cas particuliers (aucune
note à 10 aujourd'hui : la place reste libre pour une carte plus lourde).

**Ce qui fait monter une note**, environ un point par élément :

| Élément | Points |
|---|---:|
| Un pouvoir distinct (la nuit, à la mort, au vote) | +1 chacun |
| Un moment particulier (nuit 1 seulement, dès la nuit 2, une nuit sur deux) | +1 |
| Une ressource limitée à gérer (potions, balle, médaillons, fèves) | +1 |
| Une information différée ou à interpréter | +1 |
| Un effet que d'autres joueurs subissent et doivent comprendre | +1 à +2 |
| Un choix secret de camp | +2 |
| Une condition de victoire différente | +1 à +2 |
| Une exception propre (« jamais », « sauf ») | +1 chacune |
| Une règle que l'oracle doit juger | +1 à +2 |

**Quatre principes :**

1. **Toute la table compte**, pas seulement le porteur. L'Ancien est simple à jouer, mais son effet quand il
   est voté touche tout le monde.
2. **Un cas particulier est compté sur l'élément qui le provoque.** La Voyante qui meurt en regardant
   l'Aberration compte dans la note de l'Aberration. De même, une relique ou un événement ne change pas la note
   des cartes : il a sa propre note.
3. **Une option qui change une carte lui donne une note par valeur** (section 2). Toutes les autres options
   ne changent rien à la carte.
4. **La note d'une option est ce que la table doit comprendre en plus** quand elle est mise. Cette note sert à
   la filtrer par difficulté, indépendamment des cartes.

---

## 2. Les cartes, selon les options

### Les options qui changent une carte

Seules trois options modifient des cartes :
- le **choix de camp** des hybrides ;
- le **mode des hybrides** ;
- la **prise d'otage**.

Totem, cartes fantômes, relique et événements ne changent aucune note de carte (principe 2) : ils ont leur
propre note, en section 3.

**Mode des hybrides** : il s'applique aux cartes du camp des loups qui ne sont pas de vrais loups (Rat-garou,
Alux, Prêtre impur, Faux Parleur), qu'elles soient distribuées telles quelles ou atteintes par un choix de camp.

| Mode | Ajout | Pourquoi |
|---|---:|---|
| Frères de meute | +0 | « Tu es un loup », sans règle en plus. |
| Cannibales | +1 | Il vote avec la meute, mais meurt à l'aube s'il ne reste plus de vrai loup. |
| Masqués | +1 | Il ne se réveille pas et ne connaît pas les loups ; il meurt aussi sans vrai loup. |
| Éveillés (défaut actuel) | +2 | Il se réveille avec la meute, mais son vote ne compte pas, et il meurt sans vrai loup. |

> J'avais d'abord dit « masqués » pour le plus simple. Noter chaque mode m'a fait changer d'avis : « frères
> de meute » est le seul sans règle à retenir. Il change l'équilibre, en revanche : l'hybride survit seul.

### Village

| Carte | Note | Changée par | Pourquoi |
|---|---|---|---|
| Villageois | **0** | — | Aucun pouvoir. |
| Chasseur | **2** | — | Tire à sa mort. Seule exception : enchanté ou maudit, il ne tire pas. |
| Voyante | **2** | — | Un regard par nuit. |
| Hurleur | **2** | — | Passif ; la table doit comprendre l'annonce de l'aube. |
| Salvateur | **3** | — | Une protection par nuit, jamais deux fois de suite la même personne, seulement contre les loups. |
| Paysan | **3** | — | Deux réactions : voté, il assomme deux joueurs ; dévoré, il blesse les loups. |
| Fêtard | **3** | — | Passif, dépend du vote ; carte partagée avec trois autres rôles. |
| Sorcière | **4** | — | Deux potions, une action par nuit, voit la victime. |
| Ancien | **4** | — | Deux vies ; voté, tout le village perd son pouvoir. |
| Bâtisseur | **4** | — | Action simple, mais une seconde condition de victoire. |
| Stratège | **4** | — | Information tirée du vote, donnée la nuit suivante, dès la nuit 2. |
| Cupidon | **5** | — | Lien, chagrin en chaîne, rôles vus la nuit 3, Réunion, victoire des amoureux. |
| Marchand | **5** | — | Fèves : second vote, ou transmises à son tueur. |
| Sourcier | **6** | — | Une nuit sur deux, réponse différée, distance à compter. |
| Pleureuse | **6** | — | Malédiction permanente, Conciliabule qui peut la démasquer. |
| Arlequin | **6** | — | Lien d'une nuit sur deux qui restreint les cibles. |
| Fée | **3** sans choix · **5** avec | choix de camp | Avec le choix : devenir Alux en secret (le mode des hybrides est inclus dans le +2). |
| Prêtre pur | **3** sans choix · **5** avec | choix de camp | Joue mort (chuchote au maire) ; avec le choix, peut devenir impur. |
| Rat | **5** sans choix · **6** avec | choix de camp | Mordre un loup, peste différée, maire contaminé ; avec le choix, il peut aussi rejoindre la meute. |
| Beau Parleur | **7** sans choix · **8** avec | choix de camp | Deux vies, pouvoir de maire jugé par l'oracle, relance unique ; avec le choix, il peut devenir Faux Parleur. |
| Conquistador | **3** sans otage · **9** avec | prise d'otage | Sans l'otage, il ne fait que tirer une fois. L'otage ajoute ses règles : joueurs intouchables, prison, cas du maire. |

### Loups

| Carte | Note | Changée par | Pourquoi |
|---|---|---|---|
| Loup-Garou | **1** | — | Choisir une victime avec la meute. |
| Loup vampire | **2** | — | Invulnérable, sauf au vote du village. |
| Loup voyante | **3** | — | Un loup + un regard de Voyante. |
| Loup savant | **3** | — | Un loup + 3 cartes hors jeu vues la nuit 1. |
| Loup-démon | **3** | — | Voté, il transforme un villageois en Loup-Garou. |
| Loup amoureux | **4** | — | Un loup + un lien d'amoureux la nuit 1. |
| Loup barbare | **5** | — | Solitaire inconnu de la meute, ne mord qu'après l'élimination d'un non-loup. |
| Loup salamandre | **5** | — | Ignifuge un joueur par nuit ; protection révélée au bûcher. |
| Loup succube | **6** | — | Lien à sens unique, rechoisi à la mort du compagnon. |
| Loup hypnotiseur | **6** | — | Deux médaillons uniques, effet au vote du lendemain. |
| Prêtre impur | **3** + mode | mode des hybrides | Aucun pouvoir vivant ; mort, il chuchote au maire pour le tromper. (frères 3 · cannibales 4 · masqués 4 · éveillés 5) |
| Rat-garou | **4** + mode | mode des hybrides | Compte comme un loup sans en être un ; voté, il contamine le maire. (4 · 5 · 5 · 6) |
| Alux | **4** + mode | mode des hybrides | Enchante comme la Fée, dès la nuit 2. (4 · 5 · 5 · 6) |
| Faux Parleur | **7** + mode | mode des hybrides | Tout le Beau Parleur, au service des loups. (7 · 8 · 8 · 9) |

### Solitaires

| Carte | Note | Changée par | Pourquoi |
|---|---|---|---|
| Fou | **4** | — | Fait semblant d'être un loup ; vole leur victoire s'il est vivant. |
| Skinwalker | **8** | — | Tue dès la nuit 2, joue en plus la carte volée, vole la victoire du village. |
| Aberration | **9** | — | Camp à part, horrifie, tue la Voyante qui la regarde, bloque toute victoire. |

Les étapes **Réunion des amoureux** et **Conciliabule des maudits** ne sont pas notées : elles suivent
Cupidon (ou un loup amoureux ou succube) et la Pleureuse.

---

## 3. Options, relique et événements

### Options

| Option | Valeurs et notes | Remarque |
|---|---|---|
| Choix de camp des hybrides | non **0** · oui **6** | Camps secrets, cartes annoncées sans leur camp à la mort. |
| Mode des hybrides | frères **1** · cannibales **4** · masqués **4** · éveillés **6** | Notes choisies pour servir de filtre : Facile n'autorise que « frères de meute », Moyen ajoute cannibales et masqués, Difficile ajoute éveillés. Sans hybride en jeu, la valeur n'a pas d'effet. |
| Prise d'otage | non **0** · oui **9** | Ne sert que si le Conquistador est activé. |
| Totem d'immunité | non **0** · oui **3** | Donné la nuit 1, détruit à l'usage, redonné si son détenteur meurt sans l'avoir utilisé. |
| Cartes fantômes | oui **0** · non **0** | Ne concerne que l'oracle. À laisser sur « oui » : les cartes absentes restent cachées. |

### Reliques

Une seule par partie. « Camp » indique le camp que la relique avantage.

| Note | Relique | Camp | Remarque |
|---:|---|---|---|
| 0 | Pyramide de Chichén Itzá | — | Aucun effet. |
| 2 | Hache d'Ek Chuah | village | Revoter tant qu'on élimine un loup. |
| 2 | Œil du Chilam | village | Plus d'informations annoncées. Utile seulement avec des hybrides ou des cartes partagées. |
| 2 | Masque de Hun Batz | village | Les cartes non villageoises en jeu sont annoncées au début. |
| 3 | Fontaine de fée | village | Le premier villageois voté survit en simple Villageois. |
| 3 | Copal d'Itzamná | village | Un loup révélé, invincible tant qu'il n'est pas le dernier. |
| 3 | Sifflet d'Ah Puch | loups | Les voisins des deux premières victimes sont muets au vote. |
| 3 | Peau de Balam | loups | Loups immortels jusqu'au premier loup voté. |
| 3 | Larme d'Ixchel | loups | Une fois, les loups font sauter un jour. |
| 4 | Écaille de Kukulkan | village | Première victime sauvée, puis immunisée contre les loups. |
| 4 | Coupe de Camazotz | loups | Première victime transformée en loup, en secret. |
| 4 | Bâton d'or de Manco Cápac | loups | **Impose le Loup voyante**, qui voit l'écran de l'oracle. |
| 5 | Codex de Maní | loups | Les cartes des morts ne sont plus révélées. **Rend inutiles le Fêtard et le Loup barbare**, et retire trois événements. |
| 6 | Boussole de Xibalba | village | Les nuits paires, un pierre-feuille-ciseaux entre deux morts. |
| 6 | Quena de Wayra | loups | Les loups choisissent un quart de la table contre lequel personne ne peut voter. |
| 7 | Domaine des ombres | loups | La table coupée en deux : une moitié parle, l'autre vote, en alternance. |

### Événements

Un événement est tiré chaque jour. Le générateur règle **la liste des événements retirés** : tous ceux dont
la note dépasse le seuil.

| Note | Événements |
|---:|---|
| 0 | Inti rayonne |
| 1 | Colère de Supay, Éclipse, Inti Raymi, Bâton de Viracocha, Voix d'outre-tombe, Masque de jade, Fête de Yax, Grondement d'Illapa, Passation |
| 2 | Fête de Kayab, Fête de Xul, Fête de Sip, Paix de Pachamama, Asile du temple, Vol du condor, Chasse du puma, Caravane de lamas¹ |
| 3 | Khipu maudit, Course d'Inti, Bénédiction de Pachamama, Souffle de Supay, Lumière de Mama Killa¹, Jugement d'Inti |
| 4 | Pantomime, Fête des quatre Bacabs, Jeu de balle Pok-ta-pok, Balance de Pachacámac |
| 5 | Coupe de kakaw (amoureux devant tout le village, victoire des amoureux) |
| 6 | Jeu de balle de Xibalba, Jeux de Hun Came, Braise de Kinich Ahau (ces deux derniers peuvent déclencher l'apocalypse) |

¹ **Dépendants d'une carte** : la Caravane de lamas ne sert qu'avec la Sorcière ou le Loup hypnotiseur, la
Lumière de Mama Killa qu'avec la Voyante ou le Loup voyante. Sans ces cartes, le générateur les retire.

---

## 4. Les niveaux

Un élément peut sortir si sa note, **avec les options tirées**, ne dépasse pas le seuil du niveau. Chaque
niveau contient le précédent.

| Niveau | Seuil | Note moyenne visée des cartes spéciales |
|---|---:|---:|
| Facile | 3 | 2,5 |
| Moyen | 5 | 3,5 |
| Difficile | 7 | 4,5 |
| Complète | 10 | 5,5 |

**Pourquoi une note moyenne en plus du seuil** : sans elle, une partie « Moyen » pourrait ne contenir que des
cartes à 5 et serait plus dure que prévu. Le générateur peut ainsi tirer au hasard, puis recommencer quand la
moyenne s'écarte trop de la cible.

### Ce que donnent les seuils

| Niveau | Options possibles | Cartes possibles (en plus du niveau précédent) |
|---|---|---|
| **Facile** | choix de camp non · mode frères · prise d'otage non · totem oui ou non · relique ≤ 3 | Villageois, Chasseur, Voyante, Hurleur, Salvateur, Paysan, Fêtard, Fée, Prêtre pur, Conquistador (sans otage) · Loup-Garou, Loup vampire, Loup voyante, Loup savant, Loup-démon, Prêtre impur (frères) |
| **Moyen** | + modes cannibales et masqués · relique ≤ 5 | + Sorcière, Ancien, Bâtisseur, Stratège, Cupidon, Marchand, Rat (sans choix) · Loup amoureux, Loup barbare, Loup salamandre, Rat-garou, Alux (≤ 5 selon le mode) · Fou |
| **Difficile** | + choix de camp oui · mode éveillés · relique ≤ 7 | + Fée, Prêtre et Rat avec choix de camp, Sourcier, Pleureuse, Arlequin, Beau Parleur (sans choix) · Loup succube, Loup hypnotiseur, Faux Parleur (frères) |
| **Complète** | + prise d'otage | + Beau Parleur avec choix, Conquistador avec otage · Faux Parleur (tous modes) · Skinwalker, Aberration |

---

## 5. Le générateur (codé : `src/moteur/difficulte.ts`, modale `src/ui/Difficulte.tsx`)

**Entrées** : le niveau et le nombre de joueurs.

**Étapes :**

1. **Les options.** Une valeur au hasard parmi celles dont la note ne dépasse pas le seuil. Les options passent
   d'abord, parce qu'elles changent la note des cartes.
2. **Le nombre de loups.** Environ un loup pour quatre joueurs : 1 jusqu'à 7 joueurs, 2 de 8 à 11, 3 de 12
   à 15, 4 au-delà. On vérifie avec `partieJoueeDAvance`, en comptant les hybrides qui peuvent basculer.
3. **Les cartes.** On calcule la note de chaque carte avec les options tirées, et l'on garde celles sous le
   seuil. Ensuite :
   - **Loups** : on active toujours le Loup-Garou, plus quelques loups spéciaux (Facile : 1 au plus ; Moyen :
     environ la moitié des loups ; au-delà : sans limite). C'est Préparer qui tire combien seront distribués
     (`composerLesLoups`).
   - **Village** : on active environ un tiers des places du village en Facile, la moitié en Moyen, les deux
     tiers en Difficile, et toutes en Complète. Le reste est rempli de Villageois, comme Préparer le fait
     déjà.
   - **Solitaires** : aucun en Facile, un au plus sinon.
   - **Cartes en plus** : 1 en Difficile, 3 en Complète. Elles ne restent hors jeu que si les cartes spéciales
     dépassent les places ; sinon, Préparer les distribue toutes. D'où aucune en Facile et en Moyen.
   - Le tirage est fait 60 fois. On garde le plus proche de la note moyenne visée, sans partie jouée d'avance.
4. **La relique.** Une au hasard sous le seuil. Le Bâton d'or impose le Loup voyante. Le Codex de Maní retire
   le Fêtard et le Loup barbare de la liste.
5. **Les événements.** On retire ceux au-dessus du seuil, et ceux dont les cartes nécessaires ne sont pas
   activées.
6. **L'affichage.** La modale montre la liste : cartes activées par camp, options, relique, événements gardés.
   - **Activer** remplace les réglages.
   - **Régénérer** relance le tirage aux étapes 1 à 5.

### Dans le code

- `src/moteur/difficulte.ts` : les notes (`NOTES_CARTES`, `NOTES_OPTIONS`, `NOTES_RELIQUES`, `NOTES_EVENEMENTS`),
  les niveaux (`NIVEAUX`) et `genererMelange(niveau, nbJoueurs, aleatoire)`.
- `src/ui/Difficulte.tsx` : la modale. `appliquerMelange` (`stockage.ts`) fait « Activer ».
- « Activer » est bloqué pendant une partie en cours (les options s'y appliqueraient en plein jeu) et quand les
  rôles sont verrouillés (le verrou garderait l'ancienne distribution).
- `src/moteur/difficulte.test.ts` vérifie que chaque carte, relique et événement a sa note (une nouvelle carte
  oubliée fait échouer `npm test`), puis que 2 400 mélanges (4 niveaux, 4 à 18 joueurs) respectent leur
  niveau, se distribuent dans Préparer et ne donnent pas de partie jouée d'avance.

---

## 6. Choix faits en codant, à revoir si besoin

1. **Les notes** : ce sont les miennes, tirées du texte des règles. Corrigez celles qui ne collent pas à vos
   tables.
2. **Le mode des hybrides** en Facile : « frères de meute », le plus simple à comprendre, mais il change
   l'équilibre.
3. **Le camp de la relique** : tirage libre, sans tenir compte du camp qui a perdu la partie précédente.
4. **Ce que la modale ne touche pas** : les joueurs assis, la durée du débat, les titres et images des cartes,
   la fiche du joueur. Le nombre de joueurs de la modale part des joueurs assis.
