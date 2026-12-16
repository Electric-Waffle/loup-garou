# Contexte du projet Loup-Garou (Paqari)

> Ce document résume tout le contexte du projet : ma façon de travailler, l'architecture, les décisions prises et l'état du code. Il est écrit pour être lu par Claude Code au début d'une session (ou placé à la racine du dépôt sous le nom `CLAUDE.md`).
> **Dernière mise à jour : 01/11/2026, branche `remote`.**

---

## 1. Qui je suis et comment je veux travailler

- **Sylvain Favre**, alternant développeur web et logiciel (BTS SIO SLAM), profil backend **PHP / Symfony**. Je fais ce projet pour **apprendre** : architecture, design patterns, React et TypeScript. **L'efficacité n'est pas la priorité, la compréhension l'est.**
- Je tiens un vault Obsidian de notes de compréhension. Les notes que tu me produis doivent être en **Markdown compatible Obsidian** (frontmatter, callouts `> [!note]`, liens `[[...]]`, diagrammes Mermaid).
- **Langue** : français, pour les réponses, les commentaires et les messages de commit.

### Règles de réponse
- Pas de compliments génériques. Si un contenu est bon, dis simplement qu'aucune erreur notable n'a été détectée.
- **Commente beaucoup.** Ne passe pas par des raccourcis : préfère une compréhension explicite à la place gagnée.
- Si un de mes choix est mauvais, conteste-le et propose deux meilleures alternatives. S'il est bon, valide-le.

### Style de code attendu : du code « d'étude »
- **Clean Code d'abord** : noms explicites, fonctions courtes. On ne compense jamais un mauvais nom par un commentaire.
- **On commente le POURQUOI, pas le QUOI.** Pas de paraphrase d'une ligne triviale.
- Un **en-tête « carte »** en haut de chaque fichier : son rôle, le déroulé en étapes numérotées, les patterns utilisés.
- Des **commentaires étiquetés** aux points clés :
  - `PATTERN :` nom du pattern et son rôle ici ;
  - `POURQUOI :` justification d'un choix, avec l'alternative écartée ;
  - `FLUX :` comment les éléments s'enchaînent ;
  - `ATTENTION :` piège, cas limite, effet de bord ;
  - `CONCEPT :` mécanisme du langage ou du framework (commentaire pédagogique, à retirer en production) ;
  - `RÉUTILISABLE :` bloc à reprendre ailleurs ;
  - `shortcut :` un raccourci assumé, à revoir si le besoin grandit.
- **Décomposer les one-liners** : les transformations en chaîne (`map` / `filter` / `reduce`…) et les ternaires imbriqués deviennent des étapes nommées. Indiquer ce que renvoie chaque étape.
- Après le code, une courte section **« Points d'étude »** : 3 à 5 notions à retenir, plus un petit exercice.
- Intensité réglable : léger / standard (« moyen ») / profond / production. Le dernier niveau demandé reste actif. **Niveau actuel : standard.**

### Mon niveau
- **Acquis, à nommer sans expliquer** :
  - POO, MVC, DAO, Adapter, Singleton, inversion de dépendance, Clean Code ;
  - Symfony : services, autowiring, events, subscribers, Doctrine ;
  - Git ;
  - React de base : composants, props, `useState`, `useEffect`, `useReducer`, contextes, `useCallback` / `useMemo`, `useRef`, closures.
- **En cours d'apprentissage, à expliquer en profondeur** :
  - les transformations en chaîne en JS (ce que renvoie chaque étape, immutabilité) ;
  - React avancé : cycle de rendu, re-renders, effets et leurs pièges (dépendances, nettoyage), état dérivé, composition, custom hooks ;
  - TypeScript : typage des props, génériques, unions ;
  - Next.js.
- **Pont utile** : je pense souvent en PHP. Une comparaison du type « c'est l'équivalent de `array_column($x, null, 'id')` » m'aide.

---

## 2. Le projet

Un site **local, en full JavaScript / TypeScript**, pour **préparer et animer des parties de Loup-Garou** du point de vue de l'**oracle** (une seule application, pilotée par l'oracle, qui voit toutes les cartes).

- **Dépôt** : `Electric-Waffle/loup-garou` (privé).
  - `main` : le premier prototype (8 rôles).
  - `explication` : l'interface réécrite en version d'étude (commentaires, décompositions), puis toutes les nouvelles cartes et mécaniques.
  - `remote` : branche créée à partir de `explication`. Elle contient ce document à jour, et la vision des rôles par Cupidon et le Loup succube déplacée à la nuit 3.
- **Stack** : React 18, TypeScript (mode strict), Vite 8, `tsx` pour les tests (`node:test`, pas de Vitest).
- **Commandes** :
  - `npm run dev` : serveur de développement, accessible aussi depuis le téléphone via l'adresse réseau ;
  - `npm test` : scénarios du moteur (`src/moteur/scenario.test.ts`) ;
  - `npm run scenario` : affiche le journal du cas particulier ;
  - `npm run build` : `tsc --noEmit` puis `vite build`.
- **Stockage actuel** : `localStorage`, via un seul fichier, `src/ui/stockage.ts`. **Prévu plus tard** : une API Express + SQLite qui remplacera uniquement `charger()` et `sauver()`. Attention : ces fonctions deviendront asynchrones.

### Deux pages
1. **Options** :
   - tout en haut, les **réglages de la partie** (section « Partie ») : durée du débat, relique, hybrides des loups, cartes fantômes, totem, fiche de la carte au clic. Chacun passe par le composant `Reglage` (`src/ui/Reglage.tsx`) ;
   - pour chaque carte, on peut modifier **seulement** le titre, l'image et l'activation ;
   - les joueurs (nom, image).
2. **Préparer** (rien d'autre, à la demande de l'utilisateur) :
   - les joueurs présents autour d'une table ronde (échange de places par deux clics) ;
   - le **nombre de loups** ;
   - la distribution aléatoire des cartes activées : dans le camp des loups, loups spéciaux et Loups-Garous en proportion aléatoire ; un exemplaire de chaque autre rôle spécial ; complété par des villageois. Un bouton Redistribuer permet de recommencer ; un appui long sur un siège donne une carte à la main ;
   - le lancement.

### Le cycle d'une partie
Nuit (les cartes une par une, par priorité) → aube (conséquences des tags, crochets `aube()` des rôles, rapport) → **élection du maire** (seulement s'il n'y a pas de maire vivant) → **événement** (tiré au hasard ; « Un autre », « Passer » = Soleil ; appliqué seulement à la validation) → débat (minuteur, dont la durée peut venir de l'événement) → vote → résultat du vote → nuit suivante.

Si l'éliminé paie avec ses fèves de cacao (tag `or`), le vote est annulé : **plaidoirie** (un nouveau débat où il parle seul), puis un nouveau vote.

La victoire est vérifiée après le rapport de l'aube (`suiteDeLAube()`) et au passage à la nuit suivante.

---

## 3. Décisions d'architecture (et pourquoi)

| Décision | Raison | Alternatives écartées |
| --- | --- | --- |
| **Cartes codées en dur**, un fichier par rôle | Simplicité, lisibilité | **Configurateur de comportements** (règles en JSON / mini-langage) : abandonné, trop complexe et code « boîte noire » |
| **Rôles = objets** respectant l'interface `Role`, avec des **crochets optionnels** appelés par le moteur | Un rôle prend juste ce dont il a besoin | **Héritage** `CarteInfo` / `CarteAction` (mon idée de départ) : un rôle rentre rarement dans une seule catégorie |
| **Moteur séparé de l'interface** (`src/moteur/` sans React, `src/ui/` sans règle de jeu) | Moteur testable sans navigateur, et déplaçable côté serveur plus tard | Logique dans les composants ; logique côté Express à chaque clic |
| **Architecture « donner / recevoir »** avec des tags (voir §4) | Aucun rôle ne connaît les autres | Résolveur avec un `switch` par carte (approche A), règles en données (B), intercepteurs portés par les tags (C) |
| **Chaque carte reste indépendante**, même au prix d'un peu de code copié (`contaminerLeMaire` dans Rat / Rat-garou) | Supprimer ou modifier une carte ne casse jamais l'autre | Une fonction partagée entre rôles |
| **Les règles valables pour tous les rôles vivent dans le moteur** (enchantement et malédiction, carte fantôme, lien de l'Arlequin, or) | Un nouveau rôle en profite sans une ligne de code | Les réécrire dans chaque rôle |
| **Journal** en ajout seul ; le rapport est **recalculé** depuis le journal | Rapport, débogage, base pour un futur « annuler » | Comparer l'état avant / après ; variables dédiées |
| **Moteur mutable + rendu forcé** (`rafraichir()`, un compteur `useReducer` dans `App.tsx`) | Moteur simple à écrire | Moteur immuable ; `useSyncExternalStore`. **Compromis assumé** : appeler `rafraichir()` après chaque méthode qui modifie la partie |
| **L'interface tire la décision courante** (`partie.decisionCourante()` à chaque rendu) | Les décisions urgentes (Chasseur, Rat, Paysan, or) s'intercalent à tout moment | Un moteur `async` qui attendrait les clics |

---

## 4. Le moteur : comment ça marche

### Fichiers de `src/moteur/`
- **`types.ts`** : les contrats.
  - Principaux types : `Role`, `Joueur`, `Tag`, `Meta`, `Decision`, `OptionChoix`, `ChoixFait`, `ResultatAction`, `Reponses`, `Entree`.
  - `Phase` : `nuit`, `aube`, `evenement`, `election`, `debat`, `vote`, `resultat_vote`, `fin`.
  - `Camp` : `village`, `loups`, `solo`, `fou`.
  - `Meta.expire` : `"aube"` ou `"aube_suivante"`.
- **`partie.ts`** : la **classe `Partie`**, c'est-à-dire l'état et les transitions de phases.
  - Décisions : `decisionCourante()`, `jouer(choix)`, `passer()`.
  - Phases : `leverLeJour()`, `suiteDeLAube()`, `elire(id)`, `ouvrirEvenement(alias?)`, `autreEvenement()`, `passerEvenement()`, `appliquerEvenement()`, `ouvrirDebat()`, `ouvrirVote(secondesRestantes?)`, `voter(id | null)`, `nuitSuivante()`.
  - Événements : `dureeDuDebat(parDefaut)` (suite du Sablier, puis minuteur de l'événement, puis réglage), `reportDuSablier`. Un événement avec `decision` passe par `decisionCourante()` / `jouer()`, avec le maire comme `moi` (`DecisionCourante.evenement`, et `titre` / `image` fournis par le moteur).
  - Lecture : `morts()`, `voteImpossible()` (Aberration), `infosPubliques(phases?)` (filtrées par phase : la nuit va au rapport de l'aube, l'événement à l'événement), `rappelsDuVote()` (tags `silence` / `dirige`), `ciblesPossibles(type, moi, porteurs)`, `aBesoinDUnMaire()`.
  - Joueurs : `porteursDe(alias)` (les porteurs d'une carte, plus les rôles qui la « rejoignent »), `joueursAvecRole()`, `joueursAvecTag()`, `partenairesDe()` (tous les amoureux d'un joueur, réseau), `partenaireLie()` (Arlequin).
  - Champs : `cartesHorsJeu` (activées mais non distribuées), `cartesDuSavant` (3 cartes hors jeu, tirées au lancement si le Loup savant est activé), `plaidoirie`.
  - Annuler : `copie()` (copie profonde par `structuredClone`, l'événement, la relique et le hasard partagés). `PartieVue.agir()` empile une copie avant chaque action ; la pile vit dans `App.tsx` (`historique`, 40 étapes) pour survivre à un passage par Explications.
  - Corrections de l'oracle (fiche du joueur, appui long ou clic droit sur un siège) : `retirerDuJeu(id)`, `ramenerEnJeu(id)` (hors des règles : `vivant` modifié directement, aucun effet en chaîne) et `nommerMaire(id)` (par `donnerTag`, qui retire l'écharpe à l'ancien). Toutes passent par `agir()`, donc annulables.
  - Écran de nuit : `aVenirCetteNuit()` (les cartes après celle en cours, lecture seule).
  - Autres : `mettreEnAttente()` (ignorée pour un joueur enchanté ou maudit), `aTag()`, `aTagDe(j, tag, source)` (ex. protégé PAR le Salvateur), `retirerTag()`, `auHasard()`.
  - Le hasard est injectable via l'option `aleatoire`.
  - Options du constructeur : `apparence`, `aleatoire`, `cartesActives`, `cartesFantomes`.
- **`donner.ts`** : `tourDeCarte()` appelle `role.agir()`, puis `appliquerResultat()` distribue les tags et les infos. Les événements, le vote, l'élection, `debut()` et `aube()` passent aussi par là.
- **`recevoir.ts`** : **`donnerTag()`, le point d'entrée unique** de tout tag posé sur un joueur. Il contient aussi `transmettreLOr()`.
- **`aube.ts`** :
  1. retire `protege_hier` ;
  2. applique le tableau ordonné `CONSEQUENCES` ;
  3. appelle le crochet `aube()` de chaque rôle vivant ;
  4. fait expirer les tags (`aube` est retiré, `aube_suivante` devient `aube`).
  - **L'ordre des lignes de `CONSEQUENCES` est une règle du jeu** : `mordu`, `agonisant`, `catatonique`, `empoisonne`, `protege`, puis la peste **écrite à l'envers** (`peste_mortelle`, `peste`), pour qu'un tag posé par une ligne ne soit pas repris par les suivantes dans la même aube.
- **`victoire.ts`**, dans l'ordre :
  1. plus aucun vivant ;
  - **Aberration vivante** : aucun autre camp ne gagne ; elle gagne quand tous les autres vivants sont horrifiés (ou si elle est seule) ;
  2. les amoureux (tag `amoureux`, liés entre eux ou pas, quel que soit leur camp) sont en **majorité stricte** parmi les vivants ;
  3. (supprimé : le rat-garou dernier de la meute relève maintenant de l'option Hybrides) ;
  4. plus de loup (sans vrai loup vivant, les hybrides ne comptent pas, sauf en mode « Frères de meute ») → le village gagne ;
  5. toutes les maisons des villageois vivants sont renforcées → le village gagne ;
  6. au moins autant de loups que de non-loups → les loups gagnent, ou **le Fou** s'il est vivant.
  - **Skinwalker vivant** : la victoire du village (y compris les maisons renforcées) devient « Le skinwalker (il vole la victoire du village…) », avec la raison quand il y en a une (maisons renforcées). Il ne compte pas comme un loup ;
  - **Cartes qui en deviennent une autre** (tag `devient`) : aucun cas particulier. Un Prêtre pur devenu Prêtre impur, ou un Beau Parleur devenu Faux Parleur, a changé de CARTE, donc de camp : il compte comme un loup et gagne avec eux. Si le Fou vole la victoire, ils perdent aussi.
- **`tours.ts`** (`peutAgir`), **`distribution.ts`** (`composer(nbJoueurs, nbLoups, actifs)`, `composerLesLoups`, `melanger`), **`evenements/`** : un fichier par événement, `index.ts` est le registre (`LISTE_EVENEMENTS` pour le tirage, plus les événements imposés comme la suite du Sablier). Champs d'un `Evenement` : `appliquer?` (effet sans choix), `decision?` + `agir?` (le maire désigne), `minuteur?` (minutes, `null` = pas de minuteur), `reporteLeTempsRestant?`, `force?`, `rappelVote?` (affiché à l'écran du vote), `apresVote?(partie, elimine?)` (appelé par `voter()` une fois le vote définitif, jamais pendant une plaidoirie ; peut renvoyer `revoter: true`, un seul second vote par jour via `partie.revoter()`). Sans aucun de ces champs, c'est une animation.
- **`roles/index.ts`** : le **registre** (`LISTE_ROLES`, `ROLES`).
- **`roles/_template.ts`** : le modèle commenté pour créer un rôle. **`roles/ajouter-corbeau.md`** : un tutoriel.

### Les crochets d'un rôle
| Crochet | Quand | Renvoie | Exemple |
| --- | --- | --- | --- |
| `init()` | création du joueur | la `memoire` initiale (privée) | potions de la Sorcière |
| `debut(partie, moi)` | au lancement, avant la nuit 1 | ce qu'il donne (tags visibles) | l'or du Marchand, l'invulnérabilité du Loup vampire |
| `decision(partie, moi)` | carte montrée (nuit ou urgence) | message + options | toutes les cartes appelées |
| `agir(choix, partie, moi)` | choix validé | `{ donner, infos }` | Loup, Voyante… |
| `recevoir(tag, meta, r, partie, moi)` | AVANT qu'un tag soit posé sur lui | une réponse, ou rien | Ancien |
| `reagir(tag, meta, partie, moi)` | APRÈS qu'un tag a été accepté | rien (il agit via `mettreEnAttente` / `appliquerResultat`) | Chasseur, Rat, Paysan |
| `aube(partie, moi)` | à l'aube, après les conséquences | `{ donner, infos }` | Conquistador emprisonné |
| `avantVote(partie, moi, accuse)` | le village a désigné quelqu’un, AVANT sa mort, pour chaque vivant | rien ; s’il appelle `mettreEnAttente`, le vote est SUSPENDU (`partie.voteEnSuspens`) jusqu’à `partie.trancherLeVote(relancer)` | Beau Parleur maire |
| `apresVote(partie, moi, elimine?)` | après chaque vote définitif (`elimine` absent si personne n'est éliminé ou si le vote est bloqué), pour chaque vivant | rien (il agit via `mettreEnAttente`) | Fêtard, Stratège |
| `estVise(partie, moi, alias, choix, acteur)` | une carte le désigne comme cible (`tourDeCarte`, avant `agir`), avec ou sans tag | rien | Hurleur |
| `rappelVote(partie, moi)` | à l'écran du vote, pour chaque vivant | une ligne de rappel, ou rien | Stratège |

Champ **`porteurs(partie)`** : pour une **étape** de la nuit qu'aucun joueur ne reçoit (Réunion des amoureux, Conciliabule des maudits). Elle calcule qui se réveille, entre dans la file de chaque nuit et est sautée si la liste est vide. Rangée dans `ETAPES` (`roles/index.ts`) : présente dans `ROLES`, absente de `LISTE_ROLES`, donc ni dans Options ni dans la distribution.

Champ **`rejoint: ["loup"]`** : le rôle se réveille et vote avec les loups (Loup amoureux, Loup succube, Loup-démon, Loup salamandre, Loup savant, Loup vampire, Fou). Les **hybrides passés chez les loups** (Rat-garou, Faux Parleur, Prêtre impur, Alux) n'ont plus `rejoint` : l'option **Hybrides** (`moteur/hybrides.ts`, `Partie.modeHybrides`, défaut « Éveillés ») décide s'ils se réveillent (`seReveilleAvecLaMeute`), et sans vrai loup vivant ils meurent à l'aube (aube.ts, étape 3 bis, cause `isole`), sauf en « Frères de meute ». Il est lu par `porteursDe()` et `commencerNuit()`. Un Loup succube seul survivant peut donc encore dévorer.

### Le cycle en 4 étapes
1. **Carte montrée** : `role.decision(partie, moi)` renvoie un message et des options. Chaque option a un type de cible : `aucune`, `un_joueur`, `un_autre`, `un_mordu`, `deux_joueurs`, `n_importe_qui` (morts compris). Une décision sans option n'affiche que « Passer ».
2. **Décision de l'oracle** : un `ChoixFait { id, cibles }`.
3. **DONNER** : `role.agir()` **ne modifie rien**. Il renvoie `{ donner: [{ tag, a, meta }], infos: [{ pour, texte }] }`.
4. **RECEVOIR** : `donnerTag(partie, joueur, tag, meta, profondeur)` :
   - a. `role.recevoir()` du **receveur**, appelé AVANT : s'il renvoie une réponse, le traitement s'arrête là ;
   - b. sinon, le **`switch` des règles générales** par tag (voir ci-dessous) ; `default` = accepter ;
   - c. si le tag est accepté : `role.reagir()` du receveur, appelé APRÈS.
   - Cinq réponses possibles, via l'objet `r`, qui écrit toujours au journal : `accepter`, `bloquer`, `consommer`, `transformer`, `rediriger`.
   - **Garde-fou** : `profondeur > 5` lève une erreur (boucle de tags).

### Règles générales du `switch` de `recevoir.ts`
- `mordu` : bloqué si le joueur porte `protege`.
- `sauve` : retire `mordu`, puis il est consommé.
- `agonisant` (Rat qui mord) : retire `mordu`, donc la Sorcière ne voit plus la victime. Mort certaine à l'aube.
- `devient` : change la carte du joueur (`meta.role`). Tags et mémoire sont conservés. Rat → Rat-garou.
- `protege` : bloqué par `protege_hier`, expire à l'aube.
- `benediction` (événement) : retire `protege_hier`, puis donne `protege` avec `source: "salvateur"` (effet complet du Salvateur), puis est consommé.
- `maire` : un seul maire, le nouveau retire le tag à l'ancien (Passation).
- `recharge` (Marché noir) : consommé ; la Sorcière et le Loup hypnotiseur l'interceptent dans leur `recevoir()` pour remettre leurs charges.
- `mort` :
  - bloqué si le joueur est déjà mort ;
  - **bloqué si le joueur porte `invulnerable`** (Loup vampire), sauf si la cause est le vote du village. Liste blanche : toute future cause de mort est bloquée d'office ;
  - **mort par vote d'un porteur d'or** : l'or est dépensé et la mort est consommée (puis plaidoirie et nouveau vote) ;
  - **mort par vote d'un joueur `ignifuge`** (Loup salamandre), une fois l'or passé : bloquée ;
  - sinon la mort est acceptée, l'or passe à un tueur vivant (ou au choix du mourant, via la décision urgente de la carte Marchand), et la chaîne des amoureux s'applique.

### Règles appliquées par le moteur à tous les rôles
- **Protection du Salvateur contre les loups qui lient ou regardent** : le Loup amoureux, le Loup succube, le Loup voyante et le Loup hypnotiseur jouent après lui (102 à 115) et testent `aTagDe(cible, "protege", "salvateur")` dans leur `agir()`. L'échec n'est jamais annoncé au village.
- **Tags bloquants** (`TAGS_BLOQUANTS` dans `partie.ts`) : `enchante` (Fée, Paysan), `maudit` (Pleureuse), `impuissant` (Ancien éliminé par le vote) et `catatonique` (a vu l'Aberration).
  - une carte dont tous les porteurs sont bloqués n'offre que « Passer » ;
  - `mettreEnAttente()` ignore un joueur bloqué : un Chasseur enchanté ou maudit ne tire pas, un Rat ne choisit pas ;
  - un pouvoir qui agit tout de suite, sans file d'attente, commence par `if (partie.estEmpeche(moi, alias)) return;` : peste du Rat éliminé, hurlement du Hurleur, loups blessés par le Paysan. Les rappels de vote (`rappelVote`, Stratège) sont aussi ignorés pour un joueur bloqué ;
  - les pouvoirs passifs continuent (`recevoir` de l'Ancien, invulnérabilité, or) ; seule exception : `impuissant` retire aussi la seconde vie du Beau et du Faux Parleur ;
  - une **étape** (carte avec `porteurs`) n'est bloquée que par `enchante` : sinon le Conciliabule, dont tous les porteurs sont maudits, ne se jouerait jamais.
- **Cartes fantômes** (option de préparation) : les cartes activées mais non distribuées sont appelées la nuit, avec seulement « Passer », pour que personne ne sache lesquelles sont réellement en jeu.
- **`lie`** (Arlequin) : un joueur lié qui joue **seul** sa carte ne peut viser que lui-même et son partenaire. Pour une carte de groupe (les loups), l'oracle applique la règle de tête.

### Tags existants
`mordu`, `sauve`, `agonisant`, `empoisonne`, `protege`, `protege_hier`, `amoureux`, `vie_perdue`, `mort`, `devient`, `peste` → `peste_mortelle`, `maire`, `enchante`, `lie`, `or`, `blesse`, `renforce`, `invulnerable`, `silence`, `dirige`, `maudit`, `delivre`, `apaisee`, `fete`, `benediction`, `recharge`, `sauf_conduit` (non éliminable au vote du jour : `voter()` refuse, siège non cliquable), `soupcon` (rappel au vote), `eclaire` (la Voyante et le Loup voyante ne voient que ce joueur cette nuit), `impuissant` (plus de pouvoir jusqu'à la fin de la partie), `horrifie` (Aberration, permanent tant qu'elle vit), `catatonique` (bloquant, devient `mort` à l'aube, cause `horreur`), `possede` (Loup-démon), `ignifuge` (Loup salamandre : bloque une mort par vote, après l'or, jusqu'à l'aube suivante), `garde` / `otage` / `tonnerre` / `prisonnier` (Conquistador).

**Causes de mort** : `mordu`, `poison`, `chagrin`, `chasseur`, `vote`, `peste`, `isole`.

### Où mettre une règle ?
- Elle dépend de ce que le rôle actif décide → `agir()` de ce rôle.
- Elle dépend de la carte du receveur → `recevoir()` (avant) ou `reagir()` (après) du rôle receveur.
  - Leçon apprise avec le Chasseur : pour « faire quelque chose quand je meurs », utiliser `reagir()`. Un `recevoir()` qui accepte lui-même court-circuite la chaîne des amoureux.
- Elle dépend des tags déjà présents, ou elle suit un objet qui change de main (l'or) → un `case` dans `recevoir.ts`.
- Elle se déclenche au passage de la nuit au jour → une ligne de `CONSEQUENCES`, ou le crochet `aube()` du rôle si elle dépend de l'état de la partie.
- Elle vaut pour tous les rôles → le moteur (`partie.ts`).

### Ajouter un rôle (checklist)
1. Copier `roles/_template.ts` en `roles/<alias>.ts`.
2. L'enregistrer dans `roles/index.ts`. Il apparaît alors automatiquement dans Options et dans la distribution. Il est appelé la nuit s'il a `appelNuit: true` et une méthode `decision()`.
3. Si le rôle invente un nouveau tag : un `case` dans `recevoir.ts`, éventuellement une ligne dans `aube.ts`, et un libellé dans `TAGS` de `src/ui/libelles.ts`.
4. Si un tag doit durer au-delà de l'aube : un nouveau moment dans `Meta.expire` (`types.ts`), et son retrait au bon moment.
5. Nouveau type de cible : `TypeCible`, `ciblesDuType()`, `nbCibles()`.
6. Nouveau camp ou condition de victoire : `types.ts` (`Camp`), `victoire.ts`, `LIBELLES_CAMPS` et `LIBELLES_GROUPES` dans `src/ui/libelles.ts`, plus une couleur `.camp-<camp>` dans `styles.css`. Nouvelle cause de mort : `CAUSES` dans `PartieVue.tsx`.
7. Écrire un test dans `scenario.test.ts`.
8. Remplir `explication` et `conseil` (une ligne par paragraphe) : c'est la fiche de la page Explications. `src/ui/explications.test.ts` vérifie que chaque carte et chaque événement a une explication, et que chaque carte (sauf Loup-Garou et Villageois) a un conseil. Si la carte change une condition de victoire, mettre à jour la partie « Fin du jeu » (`src/ui/finsDuJeu.ts`). Un cas particulier qui la concerne s'ajoute dans `src/ui/casParticuliers.ts` (4 cas au plus par carte, vérifié par le même test).

### Ordre d'appel la nuit (`priorite`)
Toujours une **dizaine** : une nouvelle carte s'insère entre deux avec un nombre simple (ex. 125), jamais de décimales. Sans priorité, une carte joue en fin de nuit (999).

| Priorité | Carte | Nuits |
| --- | --- | --- |
| 10 | Fée | à partir de la 2 |
| 12 | Conciliabule des maudits (étape) | toutes, s'il y a au moins un maudit vivant ; minuteur de 60 s |
| 15 | Pleureuse | à partir de la 2 |
| 20 | Arlequin | 1, 3, 5… |
| 25 | Aberration | toutes |
| 50 | Cupidon | 1 (lier) et 3 (voir) |
| 60 | Réunion des amoureux (étape) | toutes, s'il y a au moins 2 amoureux vivants hors Loup succube ; minuteur de 60 s |
| 70 | Prêtre pur | 1 (pur ou impur) |
| 72 | Beau Parleur | 1 (villageois ou loup) |
| 80 | Voyante | toutes |
| 82 | Sourcier | toutes : teste les nuits impaires, reçoit le résultat la nuit suivante |
| 85 | Stratège | à partir de la 2 |
| 90 | Bâtisseur | toutes |
| 100 | Salvateur | toutes |
| 102 | Loup amoureux | 1 (se lier) ; après le Salvateur |
| 105 | Loup succube | toutes ; choix seulement sans compagnon vivant ; après le Salvateur, dont la protection fait échouer le lien |
| 107 | Loup voyante | toutes ; après le Salvateur |
| 108 | Loup salamandre | toutes |
| 110 | Loup savant | 1 |
| 115 | Loup hypnotiseur | toutes, tant qu'il lui reste un médaillon |
| 120 | Loup-Garou (avec ceux qui le rejoignent) | toutes |
| 122 | Conquistador | toutes, tant qu'il a sa balle |
| 124 | Loup barbare | toutes ; ne mord que la nuit qui suit l'élimination d'un non-loup par le village |
| 126 | Skinwalker | à partir de la 2 ; après le Salvateur, dont la protection fait échouer le meurtre |
| 130 | Sorcière | toutes |

**L'état d'un joueur va dans `joueur.memoire`** (créé par `init()`), **jamais dans l'objet rôle**, qui est partagé par tous les joueurs ayant ce rôle.

---

## 5. Les rôles

| Rôle | Camp | Règle |
| --- | --- | --- |
| Loup-Garou | loups | Dévore une victime chaque nuit. Ne chasse pas si tous les loups sont `blesse`. |
| Villageois | village | Aucun pouvoir. |
| Voyante | village | Voit la carte d'un joueur, ou une des 3 cartes hors jeu du Loup savant. |
| Loup voyante | loups | Comme la Voyante (copie indépendante de `voyante.ts`), et vote avec les loups. Sur un joueur protégé par le Salvateur, la vision échoue (« la carte de X reste cachée ») : elle apprend donc qu'il est protégé. |
| Sorcière | village | Une potion de vie, une potion de mort. |
| Salvateur | village | Protège un joueur, jamais deux nuits de suite le même. |
| Chasseur | village | En mourant, abat un joueur (décision urgente). |
| Ancien | village | Survit à la première morsure (sa mort devient `vie_perdue`). Éliminé par le vote du village : son `reagir()` donne `impuissant` (voir `perdLeurPouvoir()`) aux villageois vivants et à **toutes les cartes hybrides**, quel que soit leur camp et même mortes (un Prêtre mort ne chuchote plus). Le Fou, l'Aberration, le Skinwalker et les loups le gardent. Sans pouvoir, un Beau ou Faux Parleur perd aussi sa seconde vie. Raison : un hybride côté loups qui agirait encore trahirait son camp. |
| Cupidon | village | Nuit 1 : lie deux amoureux, même déjà liés à quelqu'un d'autre (réseau). Nuit 3 : voit les rôles de tous les amoureux vivants. |
| Loup amoureux | loups | Nuit 1 : se lie à un joueur (chagrin dans les deux sens, partenaire prévenu). Cible protégée par le Salvateur : le lien échoue, sans seconde chance. Son partenaire ne vient à la Réunion des amoureux qu'à partir de la nuit 2. Vote avec les loups. |
| Loup succube | loups | Se lie à un compagnon à sens unique : le compagnon est dans ses `partenaires`, mais lui n'est pas dans ceux du compagnon. S'il meurt, le compagnon meurt ; si le compagnon meurt, il en choisit un autre la nuit suivante (compagnon gardé dans sa `memoire`). Un compagnon protégé par le Salvateur fait échouer le lien : il reste seul jusqu'à la nuit suivante. Un nouveau compagnon ne vient à la Réunion des amoureux que la nuit d'après. Vote avec les loups. Ne vient pas à la Réunion des amoureux. |
| Loup savant | loups | Nuit 1 : découvre 3 cartes activées non distribuées. Vote avec les loups. |
| Loup hypnotiseur | loups | Vote avec les loups. Deux médaillons à usage unique (`memoire`), un par nuit au plus : silence (tag `silence`) ou suggestion (tag `dirige`), qui durent jusqu'à l'aube suivante. Au vote seulement, `partie.rappelsDuVote()` rappelle à l'oracle de ne pas compter le vote du silencé et de faire voter le dirigé comme l'hypnotiseur (sauf s'il est mort). Sur une cible protégée par le Salvateur : rien, médaillon perdu, sans annonce. |
| Loup vampire | loups | Vote avec les loups. Reçoit `invulnerable` au lancement : rien ne peut le tuer sauf le vote du village (l'or peut quand même racheter ce vote). Amoureux, il survit au chagrin ; voté, son amoureux meurt de chagrin. |
| Rat | village (hybride) | Dévoré, il choisit en secret (décision urgente) : **mordre**, il meurt à l'aube (`agonisant`) et un participant au vote des loups attrape la **peste** (mort à la 2e aube) ; ou **rejoindre la meute**, la morsure est annulée et il devient Rat-garou (tag `devient`). Éliminé par le vote, il contamine le maire. |
| Rat-garou | loups (hybride) | Réveil et vote selon l'option Hybrides. Éliminé par le vote, il contamine le maire. |
| Skinwalker | skinwalker | Nuit 2+ (126) : donne `mort` (cause `skinwalker`, carte non révélée au rapport) et se donne `imite` avec la carte de la victime (`init()` neuf). `porteursDe()` et `commencerNuit()` l'appellent au tour de cette carte ; Voyante et Loup voyante la voient (`partie.carteImitee()`). Victime protégée par le Salvateur : échec, et pas de meurtre la nuit suivante. Pouvoirs passifs de la carte volée non joués. Vole la victoire du village s'il est vivant. |
| Fou | fou | Se réveille et vote avec les loups, mais son vote ne compte pas. Ne compte pas comme loup. Si les loups devraient gagner alors qu'il est vivant, il gagne seul. |
| Fée | village (hybride) | Nuit 1 : « rester » Fée ou « devenir » Alux (`devient`). À partir de la nuit 2, enchante un joueur, qui ne fait rien de la nuit. |
| Alux | loups (hybride) | Le lutin maya, carte à part entière ou atteinte par une Fée. Enchante comme elle (priorité 10, dès la nuit 2), pour les loups. |
| Arlequin | village | Nuits 1, 3, 5… : lie deux joueurs jusqu'à l'aube ; ils ne peuvent viser qu'eux-mêmes ou l'autre. |
| Marchand | village | Commence avec des fèves de cacao (le tag reste `or`). Voté, il le dépense pour une plaidoirie et un second vote. Tué, l'or passe à son tueur. |
| Paysan | village | Voté : assomme 2 joueurs (`enchante` la nuit suivante). Dévoré : tous les loups sont `blesse` et ne chassent pas la nuit suivante. |
| Prêtre pur | village (hybride) | Alias `pretre`. Nuit 1 : choisit en secret **pur** (il reste Prêtre pur) ou **impur** (`devient` → Prêtre impur). Sans choix (« Passer »), il est pur. Mort, il continue de faire semblant de jouer et peut chuchoter au maire pendant le débat. |
| Prêtre impur | loups (hybride) | Carte à part entière, distribuable seule, ou atteinte par un Prêtre pur. Aucun pouvoir vivant, ne se réveille pas avec la meute (les loups l'ignorent). Compte comme un loup pour la victoire. Mort, il peut chuchoter au maire (pour le tromper). |
| Bâtisseur | village | Renforce une maison par nuit. Toutes les maisons des villageois vivants renforcées : le village gagne. |
| Loup-démon | loups | Vote avec les loups. Éliminé par le vote du village : son `reagir()` donne `possede` puis `devient` (`role: "loup"`) à un villageois vivant tiré au hasard, qui devient Loup-Garou (tags et mémoire conservés). Tué autrement : il meurt simplement. |
| Beau Parleur | village (hybride) | Nuit 1 (72) : « Rester Beau Parleur » ou « Devenir Faux Parleur » (`devient`). Deux vies face aux loups (`vie_perdue`). Maire : `avantVote()` suspend chaque vote, l'oracle lui montre la carte de l'accusé ; il laisse la mort, ou relance le vote une fois par partie (`memoire.relanceUtilisee` ; il choisit son camp la nuit 1, avant toute élection, donc jamais de relance avant de devenir Faux Parleur). Bloqué (impuissant…), le vote tue tout de suite. Règle de table : le pouvoir de maire ne compte que s'il a été élu sans révéler sa carte ; l'oracle en juge et, sinon, choisit « Laisser le vote » sans rien montrer. |
| Faux Parleur | loups (hybride) | Carte à part entière, distribuable seule, ou atteinte par un Beau Parleur. Vote avec la meute (`rejoint: ["loup"]`). Mêmes pouvoirs que le Beau Parleur (deux vies, regard du maire), recopiés dans son fichier. |
| Loup barbare | loups | Ne vote PAS avec la meute (pas de `rejoint`) : les loups ignorent qu'il est loup. Son `apresVote()` retient la nuit suivante si le village a éliminé un non-loup ; cette nuit-là (124), il donne `mordu`. Compte comme un loup pour la victoire. |
| Loup salamandre | loups | Chaque nuit, donne `ignifuge` (expire `aube_suivante`) à un joueur, jamais le même deux nuits de suite (`memoire`). Au vote FINAL (l'or se rachète d'abord), la mort d'un ignifuge est **bloquée** (`recevoir.ts`) : il ressort indemne des flammes, `voter()` annonce qu'un loup l'a protégé, et le jour compte comme « personne n'est éliminé » pour l'événement. Vote avec les loups. |
| Aberration | aberration | Chaque nuit, donne `horrifie` (permanent) à un autre joueur. Tous ceux qui votent avec les loups horrifiés : ils ne mangent plus (`loup.ts`). Tous les villageois vivants horrifiés : pas de vote (`voteImpossible()`). La Voyante ou le Loup voyante qui voit sa carte devient `catatonique` (tag bloquant) et meurt à l'aube (cause `horreur`), sauf si la vision échoue (protection). Vivante, elle bloque toutes les autres victoires. Morte, son `reagir()` retire `horrifie` à tout le monde. |
| Conquistador | village | Une balle (`memoire.balle`), deux usages. Nuit (122) : `mort` cause `conquistador` (pas une morsure ; fèves de la victime héritées comme tout tueur). Ou voté avec sa balle : `recevoir()` bloque la mort et prend le maire en otage (`garde` aux deux, `otage` au maire ; maire lui-même : seul dans son palais). `gardeDuConquistador()` (appelée en étape 0 de `donnerTag`) bloque tout tag nuisible ; la 1re CARTE qui essaie fait tirer : `tonnerre` (expire aube, exclu de `ciblesDuType`, rappel « intouchables » dans `decisionCourante`), annonce privée à l'oracle. Aube suivante : garde levée, `prisonnier` (ne parle, ne vote, n'est pas votable ; perd l'écharpe s'il était maire). `meta.consequence` : les conversions de l'aube ne font pas tirer. |
| Sourcier | village | Nuits impaires (82) : teste un joueur (memoire : `teste`, `nuitDuResultat`). Nuit suivante : l'oracle lui montre « à N places du non-villageois le plus proche », rien si le testé est mort. Table = cercle des vivants dans l'ordre de `partie.joueurs`, plus court des deux sens, voisins = 1. Le testé est exclu : 0 = il n'y a pas d'autre non-villageois. |
| Hurleur | village | `estVise()` : la nuit, toute carte qui le désigne (morsure, Voyante, Salvateur…) ajoute une info publique « le Hurleur a été visé par Carte (« libellé ») », lue au rapport de l'aube. Jamais le nom du Hurleur : il le retire du libellé du bouton (« Sonder J3 » devient « Sonder »). Le Clair de lune le déclenche aussi : l'option impose sa cible (`OptionChoix.cibles`), recopiée par `partie.jouer()` dans `choix.cibles`. |
| Stratège | village | `rappelVote()` : « regardez pour qui vote le stratège ». `apresVote()` : décision urgente « un loup a-t-il voté comme lui ? » (oui/non), rangée en memoire avec la nuit suivante. Nuit (85, dès la 2) : l'oracle lui donne la réponse. |
| Fêtard | village | Après un vote qui élimine un loup, `apresVote()` demande à l'oracle (décision urgente) s'il a voté contre lui. Oui : tag `fete` jusqu'à l'aube, et son `recevoir()` bloque la morsure cette nuit-là. Les loups ne le savent pas. |
| Pleureuse | village | À partir de la nuit 2, maudit un joueur par nuit (`maudit` : il ne fait plus son rôle). Chaque nuit, le Conciliabule réunit les maudits vivants (60 s) qui désignent un joueur, mort ou vivant : si c'est elle, tous reçoivent `delivre` et elle `apaisee` (plus de pouvoir). Le Conciliabule continue après sa mort. À sa mort, l'oracle annonce « une villageoise ». |

> [!note] Le Fou a changé de règle
> L'idée d'origine (désigner un joueur A puis un joueur B, et faire l'action du rôle de A sur B) **n'est pas implémentée**. Le Fou actuel est celui décrit dans le tableau.

### Les événements (`src/moteur/evenements/`, un fichier chacun)
Tirés après l'élection du maire. L'oracle peut demander « Un autre » ou « Passer » (Soleil) tant que l'événement n'est pas validé. Dans les événements où le maire désigne, il ne peut jamais se désigner (cible `un_autre`, avec le maire comme `moi`).

| Genre | Événements |
| --- | --- |
| Rien | Inti rayonne (`soleil`, aussi forcé par « Passer »). La Rumeur (camp d'un joueur au hasard) a été retirée : trop puissante. |
| Animation (aucun champ de jeu) | Colère de Supay (`baillon`), Éclipse (`tenebres`), Inti Raymi (`carnaval`), Bâton de Viracocha (`baton-de-parole`), Voix d'outre-tombe (`murmures`), Masque de jade (`bouche-cousue`), fêtes des saisons Kayab/Yax/Xul/Sip/Bacabs (`fete-hiver|automne|ete|printemps|quatre-saisons` : champs `rappelDebat` / `rappelVote`, `minuteur: null` pour la vague), Pantomime (`pantomime` : tag `votant`, un seul vote compte ; rappels dans `rappelsDuDebat()` et `rappelsDuVote()`, nom révélé par l'Œil du Chilam) |
| Minuteur | Course d'Inti (`sablier` : 8 min, temps restant reporté au lendemain, suite imposée), Grondement d'Illapa (`urgence` : 2 min), Paix de Pachamama (`treve` : pas de minuteur) |
| Le maire désigne | Asile du temple (`sauf-conduit`, tag `sauf_conduit`), Vol du condor (`soupcon`), Bénédiction de Pachamama (`benediction`), Passation (tag `maire`), Souffle de Supay (`contagion`, tag `peste` : mort à la 2e aube), Lumière de Mama Killa (`clair-de-lune`, tag `eclaire`), Coupe de kakaw (`coupe-de-chocolat` : `amoureux` au maire et à l'élu, annonce publique) |
| Sans choix | Caravane de lamas (`marche-noir` : `recharge` à tous les vivants) |
| Selon le résultat du vote | Jugement d'Inti (`ultimatum` : pas de loup éliminé, ou personne, le maire meurt), Chasse du puma (`coup-double` : un loup éliminé, un second vote, une seule fois), Balance de Pachacámac (`esprit-de-la-justice` : `etatEvenements.justice`, lu par `campJugeCetteNuit()` dans `decisionCourante()` ; un hybride compte comme villageois) |

> Thème Paqari : les titres et textes affichés sont andins (divinités incas, Mayas pour quelques touches) ; les **alias et noms de fichiers restent ceux d'origine** (`soleil`, `ultimatum`…), et les **noms des cartes ne changent jamais** : c'est le repère des joueurs. Le thème visuel est tout en CSS (`styles.css`), sans image ni police externe, pour rester utilisable hors ligne.

---

**Jeu de balle (roulotte)** : l'oracle peut tricher. Après la couleur, `decisionDeLaBalle()` propose « accepter » ou « relancer » autant de fois qu'il veut (`ResultatRoulotte.etape = "accepter"`, `lancers` sert de clé à l'animation) ; l'effet ne s'applique qu'à l'acceptation. `roulotte` (Pok-ta-pok : le maire mise sa vie sur rouge/noir/vert, roue de 5 cases = 2/5, 2/5, 1/5 ; vert gagné = distance au non-villageois le plus proche, `moteur/distance.ts` partagé avec le Sourcier) et `roulotte-malefique` (Xibalba : joué par un loup MORT ; gagné = il enchante un joueur, perdu = `etatEvenements.loupsBridesNuit = tour + 1`, les loups ne font que manger ; vert gagné = en plus le pouvoir à usage unique de faire passer le vote, demandé tout de suite puis chaque matin). **Choix de l'événement** : l'écran d'événement (étape 1) montre tout événement tiré ; son titre est un `<select>` (`partie.evenementsPossibles()`, `choisirLEvenement(alias)`). « Valider l'événement » (`appliquerEvenement()`) applique un événement sans choix, ou ENTAME un événement avec choix : `decisionDeLEvenement()` n'apparaît qu'avec `evenementEntame`. Dans le panneau de décision, plus de 3 options → `<select>` puis « Valider ». Nouveaux crochets d'`Evenement` : `acteur()` (qui joue, défaut = le maire), `possible()` (filtre le tirage), `fini()` (événement à plusieurs décisions : le moteur le valide à la dernière ; `evenementEntame` interdit alors « Un autre »). État : `partie.etatDuJour` (vidé à chaque événement : la balle, lue par `<Roulotte>` pour animer la roue) et `partie.etatEvenements` (persistant : `pouvoirDuVote`, `pouvoirDemandeLe`, `jourSaute`, `loupsBridesNuit`). `jourEstSaute()` lit à la fois la Larme et `etatEvenements.jourSaute`.

**Jeux qui remplacent le vote** : `jeux-de-la-mort` (Jeux de Hun Came) et `patate-chaude` (Braise de Kinich Ahau). Tous deux font mourir leur perdant « comme par un vote » via `Partie.conclureUnJeuDuVote(perdant, { annonce, retour })` : `donnerTag("mort", cause "vote")`, donc vampire, ignifuge et or s'appliquent ; l'or (issue « consomme ») ne mène pas à une plaidoirie mais relance le jeu (`retour` = phase où revenir). `Evenement.remplaceLeVote` dit à `ouvrirVote()` de lancer le jeu. **Jeux de la mort** (`moteur/jeux-de-la-mort.ts`) : compteur secret de 50 dans `etatDuJour.jeux`, un tour = une décision urgente (pseudo-carte `jeux-de-la-mort`, siège du joueur surligné via `porteurs`), l'oracle joue en dernier, rien n'est affiché ni journalisé ; L'APOCALYPSE n'a lieu que si l'ORACLE « meurt » (il retire le dernier nombre) : `perdreLesPouvoirs()` (appliquée à la tombée de la nuit par `appliquerLaPerteDesPouvoirs()`, après les décisions du jour ; permanent : loups → `loup`, tous les autres vivants → `villageois`, `etatEvenements.jeuxDeLaMort` : `tirerEvenement()` ne renvoie que le Soleil, `commencerNuit()` n'appelle que `loup`). **Braise sacrée** (`moteur/patate.ts`) : le moteur n'a pas d'horloge, l'interface lui PASSE le temps de débat écoulé (`Minuteur.surTic`, hors pauses, `pauseExterne` pendant le choix du receveur) ; seuils secrets N (4 à 15 passages) et T (3 à 8 min) dans `etatDuJour.braise`, jamais exposés (`partie.braise()` ne rend que le porteur) ; l'ORACLE peut tenir la braise (`detenteur = "oracle"`, `partie.braise().chezLOracle`) : on la lui passe, il ne la repasse qu'au maire (sinon un joueur au hasard) ; si elle lui explose, apocalypse comme ci-dessus, jamais pour un joueur ; garde de plus de 20 s = passage sûr (N retiré entre passage + 1 et 20), plafond au 20e passage.

**Khipu maudit** (`demon-des-nombres`) : `appliquer()` tire la liste (`etatDuJour.khipu`, 2 à 3,5 nombres par vivant) et l'annonce ; `remplaceLeVote.lancer` ouvre la pseudo-carte `khipu` (`ALIAS_RECITATION`) : « juste » → `consulterLeTotem()` puis le vote, « faux » → `conclureUnJeuDuVote(undefined)`. `Evenement.remplaceLeVote` = `{ bouton, lancer(partie) }`.

**Pseudo-cartes** (`ALIAS_TOTEM_DON`, `ALIAS_TOTEM`, `ALIAS_POUVOIR_DU_VOTE` dans `partie.ts`) : décisions URGENTES qui ne sont ni un rôle ni la relique, reconnues par `decisionCourante()` / `jouer()` avant `ROLES`. **Totem d'immunité** (option en haut des Options, `Donnees.totem` → `OptionsPartie.totem`) : la nuit 1 l'oracle donne le tag `totem` ; `ouvrirPhaseDeVote()` (le premier vote, un revote, un vote relancé) consulte le détenteur ; « utiliser » retire `totem`, donne `immunise` (expire à l'aube), annonce publique ; `voter()` refuse un `immunise` et son siège n'est pas cliquable.

### Les reliques (`src/moteur/reliques/`, un fichier chacune)
Un modificateur de partie, choisi à la préparation (une seule par partie, `Partie.relique`, état dans `Partie.etatRelique`). Lore : le camp qui a perdu la partie précédente offre une relique à l'autre. Le Pyramide de Chichén Itzá (défaut) ne fait rien : la partie a toujours une relique, le moteur ne teste jamais « s'il y en a une ».

| Crochet de `Relique` | Appelé par | Exemple |
| --- | --- | --- |
| `debut(partie)` | constructeur de `Partie`, après les `debut()` des rôles | Copal d'Itzamná : choisit et révèle un loup |
| `recevoir(tag, meta, r, partie, joueur)` | `donnerTag()`, après le `recevoir()` du rôle, avant le `switch` | Peau de Balam, Encens, Graal, Écaille, Fontaine |
| `reagir(tag, meta, partie, joueur)` | `accepter()`, après le `reagir()` du rôle | Sifflet d'Ah Puch, Œil du Chilam |
| `apresCarte` / `debutDeNuit` → `decision` / `porteurs` / `agir` | `jouer()` après une carte, ou `commencerNuit()` : une décision URGENTE de la relique (alias `relique`). Un `agir()` à plusieurs temps la rouvre avec `ouvrirDecisionDeRelique(moi)` | Larme d'Ixchel (après la morsure) ; Boussole de Xibalba (nuits paires : duel, puis désignation) |
| `apresVote(partie, elimine?)` | `finDuVote()` | Hache d'Ek Chuah : revote sans limite (`revoter: true`) |
| `apresEvenement(partie, evenement)` | validation de l'événement | Œil du Chilam : révèle son nom |
| `remplacerDecision(partie, alias, moi)` | `decisionCourante()`, en dernier (après Balance, roulotte maléfique, Fée, Pleureuse) | Bâton d'or : le tour du Loup voyante devient « tendez l'écran », sans option |
| champs `loupsImposes` / `cacheLesMorts` / `evenementsRetires` | Préparer + `composer()` / `PartieVue` + Fêtard + Loup barbare / `tirerEvenement()` | Bâton d'or (Loup voyante imposé) ; Codex de Maní |

- **Première victime des loups** (Graal, Écaille) : on intercepte le tag `mort` (cause `mordu`, source = une carte du camp des loups), pas `mordu` : à l'aube, la morsure a déjà passé le Salvateur, la Sorcière et l'Ancien. `reliques/outils.ts` : `estUneMorsureDeLoup`, `loupsVivants`.
- **Un vote qui ne tue pas** (Encens, Fontaine, ignifuge) : `executerLeVote()` le traite comme « personne n'est éliminé ». Celui qui empêche la mort écrit lui-même l'annonce publique (elle n'est plus dans `Partie`).
- **Écaille** : `Partie.aTagDe(j, "protege", "salvateur")` répond vrai pour un joueur « ecaille » : les loups qui lient ou regardent y sont déjà branchés.
- **Larme d'Ixchel** : `etatRelique.jourSaute` = numéro de nuit ; `suiteDeLAube()` enchaîne alors la nuit suivante (`jourEstSaute()`).
- **Œil du Chilam** lit `Role.hybride` et le nouveau champ `Role.partagee` (Pleureuse, Fêtard, Marchand, Bâtisseur).
- **Noms (thème maya)** : Pyramide de Chichén Itzá (`temple-divin`, défaut), Fontaine de fée, Copal d'Itzamná (`encens-de-verite`), Écaille de Kukulkan (`ecaille-de-quetzalcoatl`), Hache d'Ek Chuah, Œil du Chilam, Masque de Hun Batz (`masque-de-rumeurs`), Boussole de Xibalba (`boussole-des-morts`), Sifflet d'Ah Puch, Coupe de Camazotz (`graal-de-sang`), Peau de Balam (`toison-d-or`), Larme d'Ixchel (`larme-de-lune`), Domaine des ombres (`domaine-des-ombres`), Bâton d'or de Manco Cápac, Codex de Maní, Quena de Wayra (inca/quechua). Les ALIAS ne changent pas : les réglages enregistrés les citent.
- **Masque de Hun Batz** : `debut()` lit `Role.camp` de la table et annonce les cartes hors du village (nombre par carte, jamais qui). `AnnoncesDuDebut` (PartieVue) la rappelle à l'oracle tant qu'aucune carte n'a joué à la nuit 1.
- **Boussole de Xibalba** : nuits paires, si un mort du camp des loups ET un du camp du village existent. Temps 1 : l'oracle indique le gagnant du pierre-feuille-ciseaux ; temps 2 : le gagnant désigne un vivant, annoncé au matin sans son camp. État : `etatRelique.boussole`.
- **Domaine des ombres** (animation) : `separation()` fixe le côté de chaque joueur d'après sa place (impair : le siège 0, en haut, est scindé ; pair : moitié-moitié) ; `droitsDuJour()` alterne qui parle et qui vote selon `partie.tour`. `<Table trait>` dessine le trait et DÉCALE les sièges d'un demi-siège quand leur nombre est pair (aucun siège sur le trait) : la règle de `cotesDeTable()` et `decalageDuTrait()` (Table.tsx) vont ensemble. Rappels : `rappelsDuDebat()` / `rappelsDuVote()`, pastilles 💬 / 🗳️ sur les sièges. Le moteur n'impose rien.
- **Bâton d'or de Manco Cápac** (`baton-de-manco-capac`) : `loupsImposes: ["loup-voyante"]`. `composer(…, aleatoire, loupsImposes)` les place d'abord parmi les `nbLoups` (même non activés : Préparer les ajoute à `actifs`). Choisir la relique (Options) vide la distribution s'il manque le loup imposé (`loupsManquants()`, stockage.ts) ; « Lancer » refuse tant qu'il manque (carte retirée à la main).
- **Codex de Maní** (`codex-de-mani`) : le rapport de l'aube / résultat du vote écrit « carte non révélée » ; Fêtard et Loup barbare testent `partie.relique.cacheLesMorts` ; Chasse du puma, Balance, Jugement d'Inti retirés du tirage.
- **Quena de Wayra** (`quena-de-wayra`) : `apresCarte("loup")` → décision urgente OBLIGATOIRE, un vent par zone restante (4 au total). Zone du siège i sur n : `VENTS[floor((8i + n) / 2n) % 4]` (diagonales ; un siège pile sur un axe va à la zone suivante, sens horaire ; 2 par zone à 8). Tag `vent` (expire `aube_suivante`) : `voter()` refuse, siège non cliquable, `INOFFENSIFS` du Conquistador ; annoncé au vote (`rappelsDuVote`, `etatRelique.tourDuVent`). Les diagonales ne sont PAS dessinées sur la table (la table de jeu au téléphone n'est pas carrée).
- Ajouter une relique : un fichier, `LISTE_RELIQUES` dans `reliques/index.ts`, une `explication`, un test dans `scenario.test.ts`. Un tag nouveau : un libellé dans `TAGS` (`libelles.ts`).
- Interface : un `<select>` en haut des Options (`Donnees.relique`), la relique rappelée dans « Tour N · 💧 », la page Explications (section Reliques) et l'écran de fin, qui rappelle le lore.
- **Page Oracle** (`ui/Oracle.tsx`) : le tutoriel de l'oracle (gestes, boutons, corrections). Les autres pages n'expliquent plus les gestes (appui long, échange de places) : c'est ici qu'on les documente.

### Manipulation en jeu et verrou des rôles

**Page Manip** (pas d'onglet : on y arrive par le bouton « Manipuler » de la fiche d'un joueur, `ui/FicheJoueur.tsx`, ouverte par appui long ou clic droit sur son siège ; la fiche ne montre que la carte et ce qu'elle fait) : `ui/Manipulation.tsx` (liste des joueurs, carte, tags, mort ; un second joueur se désigne dans une fenêtre avec la table) et `moteur/manipulation.ts` (réutilise `retirerDuJeu` / `ramenerEnJeu` / `nommerMaire`). Chaque geste passe par `corriger()` (App.tsx), donc « Annuler » fonctionne. `PartieVue` reste montée et cachée pendant ce temps : le minuteur continue.

**Outils du meneur** (après les parties simulées de `docs/simulations-meneur.md`) :
- **Sauvegarde** : App enregistre `partie.sauvegarde()` (données simples, sans images ni fonctions) dans `loup-garou:partie:v1` après chaque action ; au démarrage, `Partie.restaurer()` reprend la partie et ouvre l'onglet Partie. Gardée après la fin (l’écran de fin revient au rechargement, Annuler compris) ; effacée par « Nouvelle partie » ou « Arrêter la partie » (Options). Le minuteur, lui, est effacé à la fin. La pile d'Annuler suit dans `loup-garou:annuler:v1` : le JSON de chaque marche est gardé en cache (WeakMap `textesDesMarches` dans App) ; trop lourde pour le stockage, la pile perd sa moitié la plus ancienne.
- **Options en cours de partie** : un effet d'App sur `[partie, donnees]` appelle `partie.reglerOptions(optionsDeLaPartie(donnees), parLOracle)` (tout sauf la relique). La ref `optionsAppliquees` distingue un vrai changement (ligne de journal qui nomme l'option, puis `verifierApresCorrection()`) d'un réalignement silencieux (copie rendue par Annuler, partie reprise). Décoché la nuit 1, le choix de camp retire les hybrides de la file en cours.
- **Page de jeu** : PartieVue reste montée (cachée en `display: none`) sur toutes les pages dès qu'il y a une partie, pour que le minuteur et la braise ne repartent pas de zéro.
- **Totem** : redonné au début d'une nuit (`commencerNuit`) tant qu'il n'a pas été utilisé (`totemUtilise`) et que personne de vivant ne l'a. Pas pendant l'apocalypse.
- **Préparer** : `partieJoueeDAvance(nbJoueurs, nbLoups, hybrides)` (distribution.ts) avertit quand les loups gagnent à la première aube ou à leur première victime ; au conditionnel si c'est seulement en comptant les hybrides distribués (`hybridesQuiPeuventBasculer`).
- **Noms et titres en direct** : le même effet d'App appelle `partie.reglerAffichage(noms, apparence)` ; l'apparence est mémorisée (useMemo) car comparée par référence. Les photos des joueurs ne suivent qu'au rechargement.
- **Minuteurs repris** : clé `loup-garou:minuteur:v1` ({ tour, debut, carte?, ecoule, restantes }), écrite à chaque seconde par EtapeDeJour (débat) et MinuteurDeNuit (Réunion des amoureux) ; le Minuteur la lit au montage (prop `depart`) si tour, `debutPhase` et carte correspondent. Effacée à la fin de la partie.
- **Braise relancée** : PartieVue.annuler(), si l'étape défaite contient une explosion (`braiseAExploseDepuis`, annonce `ANNONCE_EXPLOSION`), appelle `copie.relancerLaBraise(ecoule)` (patate.rechargerLaBraise, partagée avec la mort payée).
- **Simulation** : `src/moteur/simulation.test.ts` joue des parties entières au hasard (graine rejouable, imprévus de Manip, options, Annuler, rechargement) et vérifie des invariants (pas de blocage, un seul maire, rapport cohérent, journal sans « undefined », sauvegarde identique après restauration). `PARTIE=n` rejoue une partie, `NB` et `DEBUT` en lancent plus.
- **Difficulté** : Options → « Difficulté » ouvre une modale (`ui/Difficulte.tsx`) qui tire un mélange avec `genererMelange` (`moteur/difficulte.ts`) : cartes activées, nombre de loups, options, relique, événements retirés, selon un niveau (Facile ≤ 3, Moyen ≤ 5, Difficile ≤ 7, Complète) et le nombre de joueurs. « Activer » passe par `appliquerMelange` (`stockage.ts`) ; bloqué pendant une partie en cours ou si les rôles sont verrouillés. Toute nouvelle carte, relique ou événement doit recevoir une note dans `difficulte.ts` (sinon `difficulte.test.ts` échoue). Notes et raisons : `docs/difficulte-cartes.md`.
- **Maire ramené** : `ramenerEnJeu` retire l'écharpe au revenant s'il y a déjà un maire vivant.
- **Options et conséquences** : décocher le totem le retire aux détenteurs ; retirer l'événement affiché (pas encore validé) le remplace. Faites aussi en réalignement, sans ligne au journal.
- **Braise** : à l'explosion, PartieVue appelle `revenir()` (App ramène sur la page de jeu, sauf depuis Manip).
- **Victoire après Manip** : `App.corriger()` appelle `partie.verifierApresCorrection()` (sauf décision urgente en attente) et ouvre l'écran de fin. Sortir ou tuer le porteur de la braise la rend à l'oracle (`confierLaBraiseALOracle`). `morts()` n'annonce que les joueurs encore morts.
- **Braise** : la donner dans Manip passe par `deplacerLaBraise()` (patate.ts), qui déplace le vrai porteur ; on ne peut pas la retirer à son porteur.
- **Ramener** : `mortsLiees()` (manipulation.ts) relit le journal (chagrin : `source` = l'id ; tir du Chasseur : ses actions après sa mort) et ramène aussi ces joueurs, en cascade.
- **Arrivée en cours de partie** : bouton « Entrer en jeu » dans Options → `partie.ajouterJoueur()` (villageois, dernière place), puis la page Manip s'ouvre ; « Changer de place » (`echangerPlaces`) le met au bon siège.
- **Événements désactivés** : `Donnees.evenementsDesactives` → `OptionsPartie.evenementsDesactives`, filtrés dans `evenementsPossibles()` (jamais le Soleil).
- **Égalité au vote** : le maire décide ; rappelé en dernier dans `rappelsDuVote()`.

**Options de partie** : `choixHybride` (décoché : Fée, Prêtre, Beau Parleur non appelés la nuit 1 ; le Rat ne peut que mordre) et `priseDOtage` (décoché : le Conquistador voté meurt).

**Verrou** (`Donnees.verrou`, bouton de Préparer) : `respecterLeVerrou()` (stockage.ts), appliquée par App à toute modification, gèle la distribution, `nbLoups` et les joueurs assis (les places s'échangent). Les boutons concernés sont aussi grisés (Préparer et Options).

**Appui long** (`PlaceDeTable`, Table.tsx) : 500 ms, et le `contextmenu` tactile d'Android vaut appui long ; images non saisissables ; `Modale` ne se ferme au clic sur le fond que si l'appui y a commencé. En Préparer, « 🛠 Choisir les cartes » fait la même chose sans geste.

## 6. Le cas d'étude de référence
« L'Ancien amoureux du Chasseur » (`docs/cas-particulier.md`, rejoué par `npm test` et `npm run scenario`). Les loups mordent l'Ancien et la Sorcière empoisonne le Chasseur. À l'aube, l'Ancien transforme sa mort en `vie_perdue`, puis le Chasseur meurt. L'Ancien meurt alors de chagrin (amoureux). Le Chasseur tire sur le loup, et le village gagne.

---

## 7. Limites connues et points d'attention
- `decisionCourante()` peut modifier la file : elle saute une carte qui n'a plus de porteur vivant (sauf carte fantôme).
- Pour une carte de groupe, `moi` est le premier porteur vivant, qui peut être un rôle qui la « rejoint » (Loup succube pendant le tour des loups) : ne pas lire sa `memoire` en croyant tenir un loup.
- `joueur.memoire` est typé `any`.
- Le vote ne compte pas les voix : l'oracle clique directement sur l'éliminé. En mode « Éveillés », les hybrides se réveillent avec la meute mais c'est l'oracle qui ignore leur avis (rappel dans la carte Loup-Garou).
- **Cycle d'import** : un rôle ne doit jamais importer le registre `roles/index.ts` (plantage au chargement). Pour savoir si un alias est une carte : `partie.estUneCarte(alias)`.
- `jouer()` vérifie le nombre de cibles, pas leur validité (c'est l'interface qui filtre).
- Rien n'est sauvegardé pendant une partie.
- **Alias connus en dehors de leur fichier** (raccourcis assumés) :
  - `partie.ts` connaît `loup-savant` (tirage des cartes au lancement) ;
  - `recevoir.ts` connaît la décision de `marchand` ;
  - `PartieVue.tsx` connaît `pretre`.
- **Code copié volontairement** : `contaminerLeMaire` (Rat et Rat-garou), la logique « sonder » (Voyante et Loup voyante). Une correction est à reporter dans les deux fichiers.
- Le `useEffect([cle])` de `PartieVue` pourrait être remplacé par la prop `key` sur un sous-composant (amélioration possible). Il choisit aussi d'office l'option d'une décision qui n'en a qu'une et qui vise quelqu'un ; retoucher l'option choisie la retire.
- **Téléphone** (mesuré à 393 × 760, le plus petit cas du Poco X8) : panneau à hauteur fixe (45 %) ; en ciblage, `.pied-ciblage` met l'option choisie (ou « Passer » si l'option est unique) à côté du bouton de validation, qui porte le verbe (« Tirer : Karim ») ; sièges étroits (`@container siege`, ≤ 64 px de contenu) : image de la carte seule, prénom en entier. Préparer : disque réduit comme en partie, table carrée jusqu'à 12 joueurs puis 1,5 fois plus haute ; les réglages de la partie sont dans Options, chacun via le composant `Reglage` (titre, contrôle à droite, aide dessous).
- `distribution.ts` importe le registre des rôles pour connaître leur camp.

---

## 8. Questions de règles encore ouvertes
- **Réseau d'amoureux** : un joueur peut être lié par plusieurs cartes. `recevoir.ts` (case `"amoureux"`) ajoute le nouveau partenaire à `meta.partenaires` au lieu de remplacer le tag, et la mort d'un amoureux emporte tous ses partenaires, en cascade. La cascade s'arrête sur les morts ; la limite `PROFONDEUR_MAX` (5) suffit tant qu'il n'y a que trois cartes de lien.
- **Réunion des amoureux** : chaque nuit (priorité 60), tous les amoureux vivants sauf le Loup succube se réveillent 60 secondes pour se reconnaître et comploter, s'ils sont au moins 2.
- L'oracle choisit selon le nombre de joueurs quelles cartes de lien activer : trois liens dans une petite partie peuvent donner la majorité aux amoureux dès la première aube.
- Le Fou : faut-il un jour revenir à l'idée d'origine (l'action de A sur B) ?
- Conditions de victoire des futurs rôles solitaires.

---

## 9. Notes de documentation existantes
Ces notes sont dans mon projet claude.ai « Paqari » et dans mon vault Obsidian. Dans le dépôt, on trouve `docs/cas-particulier.md`, ce document, et `src/moteur/roles/ajouter-corbeau.md`.
- `loup-garou-projet` : vue d'ensemble.
- `resolveur-approches` : historique, les approches A / B / C comparées.
- `donner-recevoir` : l'architecture retenue.
- `cas-particulier` : l'Ancien amoureux du Chasseur, pas à pas.
- `ajouter-corbeau` : tutoriel d'ajout d'un rôle avec un nouveau moment d'expiration.
- `fonctionnement-du-code` : 10 diagrammes Mermaid d'une partie de bout en bout, plus un tableau « je veux changer X → j'ouvre Y ». **Écrite avant les nouvelles cartes** : elle ne parle ni du maire, ni des crochets `debut()` / `aube()`, ni de `rejoint`.
- `design-patterns` : les 21 patterns utilisés, chacun comparé à ses alternatives.

## 10. Encore à trancher pour le projet
- L'oracle seul, ou chaque joueur sur son téléphone ? Dans le second cas, le moteur passerait côté serveur.
- Le comptage réel des votes (le Fou et le Rat-garou en dépendent).
- Le bouton « annuler ».
- L'API Express + SQLite.
