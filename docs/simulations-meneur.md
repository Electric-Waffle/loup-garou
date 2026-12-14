# Parties simulées : les imprévus du meneur

Douze parties imaginées, chacune avec un **élément perturbateur** : un imprévu hors du contrôle du meneur. Le
niveau des joueurs varie d'une partie à l'autre. Chaque rapport dit ce qui, dans l'application ou entre les mains
du meneur, règle le problème, ou ce qui manque pour le régler.

**Méthode.** Les cas marqués « vérifié » ont été rejoués sur le vrai moteur (`Partie`, `manipulation.ts`), version
du 14/12. Les autres s'appuient sur la lecture du code. Rien n'a été testé avec de vrais joueurs.

Légende : ✅ résolu · 🟡 résolu en partie, ou par un détour · ❌ pas résolu.

---

## Partie 1 — Débutants complets (8 joueurs) · ✅

**Perturbateur.** Le Conquistador n'a pas compris sa prise d'otage. Le meneur ne l'a pas expliquée pour ne pas
noyer la table. Jour 2, le village le vote… et l'application déclenche la prise d'otage.

**Rapport.**
- Prévention : décocher **Prise d'otage du Conquistador** dans Options avant la partie. Voté, il meurt comme un autre.
- En pleine partie, si l'option était restée cochée : **↶ Annuler** pour revenir avant le vote, puis
  appui long sur lui → **Manipuler** → **Tuer (avec les règles)**. Vérifié : il meurt, sans otage. Sa mort par
  « l'oracle » ne déclenche pas sa règle, réservée au vote.
- Le meneur annonce simplement « le village l'élimine ».

## Partie 2 — Groupe mixte (9 joueurs) · ✅

**Perturbateur.** Nuit 3, un joueur doit partir (la baby-sitter appelle). C'est le Chasseur, et il est amoureux.
Le tuer « pour de vrai » ferait tirer le Chasseur et mourir sa partenaire de chagrin.

**Rapport.**
- **Manipuler → Sortir (sans effet)** : il quitte la partie sans tir, sans chagrin, sans transmission d'or.
  Vérifié : la partenaire reste en vie, et une décision du Chasseur déjà en attente disparaît.
- La partenaire garde son tag « amoureux » vers un absent. C'est sans effet sur la victoire (il faut une majorité
  stricte d'amoureux vivants), mais le meneur peut le retirer en un appui dans **Manipuler → Tags**.

## Partie 3 — Habitués (10 joueurs) · ❌ puis 🟡

**Perturbateur.** Jour 3, le téléphone du meneur se met en veille pendant un long débat. Au réveil, le navigateur
a rechargé la page (Safari et Chrome le font souvent avec les onglets en arrière-plan). **La partie a disparu.**

**Rapport.**
- Rien ne la sauve : la partie ne vit que dans la mémoire de la page. Seuls les **réglages** sont enregistrés
  (joueurs, cartes, distribution).
- Détour possible : si les rôles étaient **verrouillés**, relancer la même distribution, puis reconstruire à la main
  avec **Manipuler** (morts, tags, cartes transformées). C'est long, et les états cachés (potions utilisées, balle
  tirée, compteurs) sont perdus. Remettre une carte « à neuf » ne les retrouve pas.
- **Ce qui manque** : enregistrer automatiquement la partie à chaque action, et proposer « Reprendre la partie »
  à l'ouverture. Tout est déjà là pour le faire : la partie sait se copier (`partie.copie()`, utilisée par Annuler).

## Partie 4 — Enfants de 8 à 11 ans (7 joueurs) · ❌

**Perturbateur.** Le téléphone est posé au milieu de la table pour lancer le minuteur. Un enfant voit les sièges :
**chaque carte y est écrite**. Il annonce fièrement qui est le loup.

**Rapport.**
- Rien ne cache les cartes : la table de l'application est l'écran du maître du jeu.
- Pour réparer après coup : **Manipuler → Sa carte** sur les joueurs découverts (échanger leurs rôles), ou relancer.
- **Ce qui manque** : un bouton « 👁 masquer les cartes » sur la table, pour montrer l'écran (minuteur, vote) sans
  rien révéler. Utile aussi en partie d'adultes, dès que le téléphone circule.

## Partie 5 — Débutants (8 joueurs) · 🟡

**Perturbateur.** Le Rat est mordu. Il ne comprend pas la question et touche au hasard : il « rejoint la meute ».
Le lendemain, il s'en rend compte et le dit à voix haute.

**Rapport.**
- Tout de suite : **↶ Annuler**, et on lui repose la question.
- Découvert le lendemain : **Manipuler → Sa carte → Rat**. Vérifié : il redevient Rat, mais la morsure a déjà été
  annulée, donc il est vivant. Pour appliquer son vrai choix (« mordre »), le meneur doit poser lui-même
  « 🐀 agonisant » sur le Rat et « 🦠 peste » sur un loup. C'est faisable, mais il faut savoir quels tags poser.
- Ce qui est dit à voix haute ne se répare pas : c'est au meneur de juger s'il continue.
- **Ce qui manque** : une aide dans la fiche ou dans Manip, qui dit ce que fait chaque choix de la carte en tags.
  Ou un « rejouer la décision » quand l'annulation est trop loin.

## Partie 6 — Groupe mixte (6 joueurs) · 🟡

**Perturbateur.** Vote du jour 2 : 3 voix contre Alice, 3 contre Bob. Débat houleux : « c'est le maire qui
tranche ! », « non, personne ne meurt ! ».

**Rapport.**
- L'application ne compte pas les voix : le meneur choisit un éliminé ou « Personne n'est éliminé ». Elle ne
  bloque rien.
- Mais **aucune règle d'égalité n'est écrite** dans Explications ni dans la page Oracle : le meneur n'a rien à
  montrer pour clore la dispute.
- **Ce qui manque** : une règle d'égalité écrite (au choix : le maire tranche, ou un second vote entre les deux),
  rappelée à l'écran du vote.

## Partie 7 — Habitués (11 joueurs) · ❌

**Perturbateur.** Jour 2, deux joueurs échangent leur place pour se rapprocher. Problème : les places comptent
(distance du Sourcier, voisins du Sifflet d'Ah Puch, côtés du Domaine des ombres).

**Rapport.**
- On ne peut échanger les places que dans **Préparer**, avant la partie. En jeu, rien.
- Le meneur peut demander aux joueurs de reprendre leur place, mais il ne peut pas suivre le nouvel ordre.
- **Ce qui manque** : « échanger deux places » en partie (dans Manip, ou par deux appuis sur la table).

## Partie 8 — Groupe mixte (8 joueurs puis 9) · ❌

**Perturbateur.** Un ami arrive à la nuit 2 et veut jouer.

**Rapport.**
- Impossible : **Manipuler** ne gère que les joueurs déjà à la table (« Ramener » ne vaut que pour eux).
- Seul choix : lui faire attendre la partie suivante, ou tout relancer.
- **Ce qui manque** : « Ajouter un joueur » en cours de partie (nom, place, carte), au moins avant la fin de la
  nuit 1. C'est à doser : ça change l'équilibre, donc c'est le meneur qui décide.

## Partie 9 — Débutants (7 joueurs) · ✅ puis 🟡

**Perturbateur.** L'événement tiré est le **Domaine des ombres**, ou les **Jeux de Hun Came** : trop complexe
pour une première partie.

**Rapport.**
- **Un autre**, **Passer (Soleil)**, ou choisir soi-même l'événement dans la liste : le meneur ne joue jamais un
  événement qu'il ne veut pas. Une fois l'événement entamé (roulotte lancée), **Annuler** reste possible.
- Mais il faut l'écarter **à chaque fois** qu'il sort. Les cartes s'activent et se désactivent dans Options, pas
  les événements.
- **Ce qui manque** : activer ou désactiver les événements pour la soirée, comme les cartes (un mode « débutants »
  serait un raccourci).

## Partie 10 — Experts rapides (12 joueurs) · ❌ (bug)

**Perturbateur.** Braise de Kinich Ahau : les joueurs se passent la braise de main en main plus vite que le meneur
ne peut appuyer sur « Passer la braise ». Il veut remettre l'application d'accord avec la table : **Manipuler →
Tags**, il retire « 🔥 braise » au premier et la donne au bon joueur.

**Rapport.**
- **Bug vérifié** : le tag change de siège, mais le moteur garde l'ancien porteur dans son état caché. À
  l'explosion, c'est l'**ancien** porteur qui meurt.
- Le bon détour aujourd'hui : **Annuler** jusqu'au dernier passage correct, puis repasser dans l'ordre. Lent en
  plein débat.
- **Ce qui manque** : que Manip déplace la vraie braise (ou retirer « braise » des tags manuels), et un
  « donner la braise à… » qui ne compte pas comme un passage.

## Partie 11 — Fin de soirée, joueurs fatigués (9 joueurs) · ✅

**Perturbateur.** Le meneur touche le mauvais siège au vote. C'était le dernier loup : l'écran affiche la victoire
du village et lance l'animation de fin.

**Rapport.**
- **↶ Annuler** fonctionne aussi après la fin. Vérifié : la copie d'avant le vote est intacte.
- Le vote en deux temps (toucher, puis « Éliminer X ») limite déjà ce genre d'erreur.

## Partie 12 — Habitués (10 joueurs) · 🟡

**Perturbateur.** En corrigeant un oubli, le meneur utilise **Manipuler → Tuer** sur le mauvais joueur. Ce joueur
était amoureux : son partenaire meurt de chagrin avec lui.

**Rapport.**
- **↶ Annuler** défait les deux morts d'un coup : c'est la bonne réponse, et elle marche depuis la page Manip.
- Si l'erreur n'est vue que plus tard : **Ramener en jeu** ne ramène **que** le joueur choisi (vérifié). Il faut
  penser à ramener aussi le partenaire, et le meneur n'en est pas averti.
- **Ce qui manque** : à « Ramener », proposer aussi ceux qui sont morts **à cause** de lui (chagrin, tir du
  Chasseur), que le journal connaît déjà.

---

## Synthèse

### Ce qui marche bien
- **↶ Annuler** : la réponse la plus utile, dans presque toutes les parties (vote raté, mauvais choix, fausse
  manipulation), même après la fin de partie.
- **Sortir (sans effet)** : un joueur part sans rien déclencher (chagrin, Chasseur, or, décisions en attente).
- **Tuer (avec les règles)** : contourne les règles propres au vote, comme la prise d'otage.
- **Changer la carte et les tags** : de quoi réparer une erreur de distribution ou un choix mal compris.
- **Les options de partie** : prise d'otage, choix de camp des hybrides, cartes activables, verrou des rôles.
  Elles adaptent la partie au niveau de la table **avant** qu'un problème survienne.
- **Les événements** : Un autre, Passer, ou choix direct : un événement n'est jamais imposé.
- **Le journal** : il tranche les « j'étais protégé ! » en montrant ce qui s'est vraiment passé.

### Ce qui manque, par priorité
1. **Sauvegarder la partie et la reprendre** après un rechargement (partie 3). C'est le seul imprévu qui peut
   arrêter une soirée net. La base existe déjà : `partie.copie()`.
2. **Le bug de la braise** dans Manip (partie 10) : corriger, ou retirer ce tag des tags manuels.
3. **Masquer les cartes** sur la table (partie 4), dès que d'autres yeux voient l'écran.
4. **Échanger deux places** en cours de partie (partie 7).
5. **Ajouter un joueur** en cours de partie (partie 8).
6. **Activer ou désactiver les événements** pour la soirée (partie 9).
7. **Une règle d'égalité au vote**, écrite et rappelée à l'écran (partie 6). Rien à coder dans le moteur.
8. **Ramener en cascade** les morts liés (partie 12), et une aide sur les tags que produit chaque choix d'une
   carte (partie 5).

---

## Suites données (14/12)

- **Partie 3** ✅ : la partie est enregistrée dans le navigateur après chaque action et reprend après un
  rechargement. La pile d'« Annuler », elle, repart de zéro.
- **Partie 4** : laissée telle quelle. Seul le meneur sait lire les emojis des cartes.
- **Partie 5** : inchangée (Annuler, ou Manip avec les bons tags).
- **Partie 6** ✅ : en cas d'égalité, c'est le maire qui décide. Écrit dans les règles, rappelé à l'écran du vote.
- **Parties 7 et 8** ✅ : « Entrer en jeu » dans Options (en simple villageois), puis la page Manip : sa carte, et
  « Changer de place » pour le mettre à son siège. Ce bouton sert aussi à deux joueurs qui ont échangé leur place.
- **Partie 9** ✅ : les événements se cochent ou se décochent dans Options, pour les prochaines parties.
- **Partie 10** ✅ : donner la braise dans Manip déplace le vrai porteur. On ne peut plus la retirer à son porteur.
- **Partie 12** ✅ : « Ramener en jeu » ramène aussi ceux qui sont morts à cause de lui (chagrin, tir du
  Chasseur, en cascade), et le bouton les nomme.

---

# Deuxième série (14/12)

Douze nouvelles parties, avec des imprévus différents de la première série et sur la version qui contient ses
corrections (sauvegarde, braise, retour en cascade, retardataire, événements désactivables). Les cas marqués
« vérifié » ont été rejoués sur le vrai moteur.

## Partie 13 — Enfants de 9 à 12 ans (8 joueurs) · ❌

**Perturbateur.** Il est 22 h, la partie s'éternise au tour 6, les parents arrivent. Le meneur veut arrêter et
dire qui menait.

**Rapport.**
- Aucun moyen de terminer une partie en cours. La seule sortie est de lancer une nouvelle partie depuis Préparer,
  qui demande de confirmer l'abandon. Pas d'écran de fin, pas de récapitulatif.
- Vérifié : le moteur n'a aucune méthode pour finir une partie sans vainqueur.
- **Ce qui manque** : un bouton « Arrêter la partie », qui mène à l'écran de fin (journal, récapitulatif PDF)
  avec « partie arrêtée » ou un camp choisi par le meneur.

## Partie 14 — Groupe mixte (10 joueurs) · ❌

**Perturbateur.** Tour 4, le téléphone du meneur n'a plus de batterie. Un joueur prête le sien.

**Rapport.**
- La sauvegarde est faite pour un rechargement, sur le **même** appareil et le même navigateur. Sur un autre
  téléphone, il n'y a rien à reprendre.
- Le détour habituel (rejouer la distribution, puis tout corriger dans Manip) demande les réglages, qui sont eux
  aussi sur le téléphone éteint.
- **Ce qui manque** : exporter la partie (un fichier, ou un texte à copier) et l'importer sur un autre appareil.
  Un QR code serait le plus rapide, mais une partie avancée risque d'être trop longue pour un seul code.

## Partie 15 — Débutants (7 joueurs) · ❌ (piège vérifié)

**Perturbateur.** Événement « Asile du temple » : le maire doit désigner quelqu'un. C'est l'heure de son train :
il part. Le meneur le sort du jeu, puis appuie sur « Valider l'événement ».

**Rapport.**
- **Piège vérifié** : sans maire, l'événement n'a personne pour décider. « Valider » ne fait rien de visible,
  mais marque l'événement comme commencé. Dès lors, « Un autre » et « Passer » sont refusés, et « Ouvrir le
  débat » n'apparaît pas. La journée est bloquée.
- Sorties possibles : **Manip → Nommer maire** sur un autre joueur (la décision réapparaît), ou **↶ Annuler**.
  Elles marchent, mais rien ne les indique au meneur.
- **Ce qui manque** : sans maire, l'écran de l'événement doit le dire (« pas de maire : nommez-en un, ou un
  autre événement ») et ne pas bloquer « Un autre ». Ou bien relancer l'élection dès que le maire quitte la partie.

## Partie 16 — Habitués (9 joueurs) · 🟡

**Perturbateur.** Nuit 2, la carte d'un joueur tombe face visible. Le meneur échange sa carte avec celle d'un autre
joueur pour sauver la partie. C'était la Sorcière, qui avait déjà bu ses deux potions.

**Rapport.**
- **Manip → Sa carte**, sur les deux joueurs : l'échange se fait.
- Vérifié : la nouvelle Sorcière **retrouve ses deux potions**. Changer de carte repart d'une carte neuve, comme
  « Remettre à neuf ». Même chose pour la balle du Conquistador ou les médaillons de l'hypnotiseur.
- **Ce qui manque** : « Échanger les cartes avec… », qui garde l'état de chaque carte (potions bues, balle tirée).

## Partie 17 — Experts (11 joueurs) · ✅

**Perturbateur.** Pendant le tour des loups, un joueur a clairement ouvert les yeux. Le meneur veut rejouer la nuit
depuis le début, après avoir changé les places.

**Rapport.**
- **↶ Annuler**, plusieurs fois, jusqu'au début de la nuit (40 étapes en mémoire, largement assez pour une nuit).
  Puis **Manip → Changer de place** si besoin.
- Limite : après un rechargement de la page, la pile d'Annuler est vide (voir partie 20).

## Partie 18 — Groupe mixte (8 joueurs) · 🟡

**Perturbateur.** La Voyante est aux toilettes quand vient son tour. Le meneur appuie sur « Passer » pour avancer,
puis elle revient pendant le tour des loups.

**Rapport.**
- Vérifié : une fois passée, la carte quitte la file de la nuit. On ne peut pas la rappeler plus tard.
- **↶ Annuler** la fait revenir, mais défait aussi tout ce qui a été joué depuis (le choix des loups, par exemple).
- Détour : attendre la Voyante avant de passer. L'application ne presse pas : rien ne bloque.
- **Ce qui manque** : « Rappeler plus tard », qui remet la carte en fin de file de la nuit au lieu de la passer.

## Partie 19 — Débutants (9 joueurs) · 🟡

**Perturbateur.** Les loups n'arrivent pas à se mettre d'accord. Cinq minutes passent, le reste de la table
s'impatiente les yeux fermés.

**Rapport.**
- Le meneur peut « Passer » : les loups ne mangent personne. C'est un vrai choix de règle, à annoncer avant.
- Il n'y a pas de minuteur la nuit, sauf pour le Conciliabule et la Réunion des amoureux.
- **Ce qui manque** : un minuteur facultatif pour le tour des loups (par exemple une minute, dans Options),
  et une règle écrite pour quand il sonne (pas de victime, ou le loup le plus proche du meneur tranche).

## Partie 20 — Habitués (10 joueurs) · 🟡

**Perturbateur.** Le téléphone se met en veille et la page se recharge. La partie reprend bien. Mais juste avant,
le meneur avait touché le mauvais joueur pour la Voyante, et il voulait annuler.

**Rapport.**
- La partie reprend exactement là où elle en était (corrigé après la première série).
- Mais **↶ Annuler** repart à vide : la pile des étapes n'est pas enregistrée.
- Détour : **Manip** pour corriger ce que la Voyante a vu. Mais une information donnée à un joueur ne se reprend
  pas, quoi qu'il arrive.
- **Ce qui manque** : enregistrer aussi les dernières étapes d'Annuler. Le poids est à surveiller, car chaque étape
  est une copie complète de la partie.

## Partie 21 — Groupe mixte (8 joueurs) · ✅

**Perturbateur.** À l'aube, Hugo est annoncé mort. Il proteste : « la Sorcière m'a sauvé, elle me l'a dit ! ».

**Rapport.**
- **📜 Journal** : chaque action de la nuit y est, dans l'ordre, secrets compris. Le meneur vérifie en silence que
  la Sorcière a gardé sa potion, puis tranche sans rien révéler.
- La Sorcière voit bien les victimes de la nuit avant de choisir (« Victime(s) de la nuit : … »).

## Partie 22 — Débutants (7 joueurs) · ✅

**Perturbateur.** Le meneur, pressé, veut lever le jour alors que la Sorcière n'a pas encore joué.

**Rapport.**
- Impossible : le moteur refuse de lever le jour tant qu'une carte doit jouer (« Des cartes doivent encore
  jouer »). Le panneau montre la carte suivante, et le bouton de l'aube n'apparaît qu'à la fin de la nuit.

## Partie 23 — Enfants (8 joueurs) · ✅

**Perturbateur.** Le maire élu fond en larmes : il ne veut pas être maire.

**Rapport.**
- **Manip → Nommer maire** sur un autre joueur : l'écharpe change de main, et l'ancien maire la perd.
- À l'élection, le meneur peut aussi désigner qui il veut : l'application n'impose rien.

## Partie 24 — Habitués, deuxième partie de la soirée (9 joueurs) · 🟡

**Perturbateur.** Après la première partie, le meneur relance. Il ne voit pas que le verrou des rôles est resté
mis : chacun reçoit la **même carte** que dans la partie précédente.

**Rapport.**
- Le verrou se voit dans Préparer (bouton doré « 🔒 Rôles verrouillés », « Redistribuer » grisé), mais « Lancer
  la partie » ne prévient pas.
- Rattrapage : **↶ Annuler** ne revient pas avant le lancement. Il faut relancer après avoir déverrouillé et
  redistribué, puis confirmer l'abandon de la partie à peine commencée.
- **Ce qui manque** : à la fin d'une partie, retirer le verrou ou poser la question (« garder les mêmes rôles ? »).
  Ou rappeler le verrou sur le bouton « Lancer la partie ».

---

## Synthèse de la deuxième série

### Ce qui marche bien
- **Annuler, le journal, Manip** couvrent les erreurs de la nuit, les contestations et les changements de maire.
- **Le moteur refuse les erreurs d'ordre** : lever le jour trop tôt, ouvrir le débat sans événement.
- **La reprise après rechargement** fonctionne.

### Ce qui manque, par priorité
1. **Le piège de l'événement sans maire** (partie 15) : la journée se bloque. C'est un bug, pas un manque.
2. **Arrêter une partie** en cours, avec un écran de fin (partie 13).
3. **Exporter et importer une partie** pour changer d'appareil (partie 14).
4. **Le verrou oublié** d'une partie à l'autre (partie 24).
5. **Échanger les cartes en gardant leur état** (partie 16).
6. **Rappeler une carte plus tard** dans la nuit, au lieu de la passer (partie 18).
7. **Garder Annuler après un rechargement** (partie 20).
8. **Un minuteur facultatif pour les loups**, avec sa règle (partie 19).

## Suites données à la deuxième série (14/12)

- **Partie 13** ✅ : « Arrêter la partie », en haut d'Options, l'efface sans vainqueur et ramène à Préparer.
  Lancer une nouvelle partie depuis Préparer l'efface aussi, après confirmation. Sinon, on pose le téléphone.
- **Partie 14** : écartée. Le téléphone du meneur ne tombera pas en panne en pleine partie.
- **Partie 15** : laissée telle quelle. Un maire qui part en plein événement est rare. S'il le fait, il
  désigne son successeur, ou Manip → « Nommer maire » en élit un, et la journée repart.
- **Partie 18** : écartée. L'ordre de passage des cartes est une règle, pas un détail : une carte absente
  passe son tour.
- **Partie 20** ✅ : la pile d'« Annuler » est enregistrée avec la partie et revient après un rechargement. Si
  le stockage du navigateur est plein, elle perd d'abord ses étapes les plus anciennes.

---

# Troisième série (14/12)

Douze parties sur la version qui contient les suites de la deuxième série (Arrêter la partie, pile d'Annuler
enregistrée). Les imprévus viennent surtout de la vraie vie autour de la table : un téléphone posé, un joueur
qui part, une soirée qui s'étire. Les cas marqués « vérifié » ont été rejoués sur le vrai moteur ; les autres
s'appuient sur la lecture du code.

## Partie 25 — Groupe mixte (9 joueurs) · ❌

**Perturbateur.** Le meneur pose le téléphone au milieu de la table pour le débat de 5 minutes. Au bout d'une
minute, l'écran s'éteint.

**Rapport.**
- Le minuteur retire une seconde à chaque « tic » du navigateur (`setInterval`). Écran éteint, les navigateurs
  de téléphone ralentissent ou suspendent ces tics : **le décompte s'arrête**, et reprend où il en était au
  rallumage. Le débat dure bien plus que prévu, sans que personne le sache.
- Rien ne garde l'écran allumé pendant la partie.
- Même effet sur la **braise sacrée** : son temps d'explosion est compté avec les mêmes tics.
- Si la page se recharge en plein débat, le minuteur repart de la durée complète (la partie, elle, reprend).
- **Ce qui manque** : garder l'écran allumé pendant une partie (l'API *Screen Wake Lock* du navigateur), et un
  minuteur qui calcule le temps restant depuis une heure de fin plutôt qu'en comptant les tics.

## Partie 26 — Habitués (10 joueurs) · 🟡 (vérifié)

**Perturbateur.** Braise sacrée. Jules la tient quand son téléphone sonne : il doit partir. Le meneur le sort du
jeu (Manip → Sortir).

**Rapport.**
- Vérifié : la braise **reste chez Jules**, sorti de la partie. Rien ne prévient le meneur.
- Si elle explose chez lui : personne ne meurt, mais le vote du jour saute quand même.
- Le meneur peut la passer de la part de Jules (le moteur l'accepte), ou la donner à quelqu'un dans Manip.
  Encore faut-il y penser.
- **Ce qui manque** : à la sortie du porteur, donner la braise à son voisin vivant (avec une ligne au journal),
  ou au moins le signaler sur le bouton « Sortir ».

## Partie 27 — Groupe mixte (7 joueurs) · ❌ (vérifié)

**Perturbateur.** Jour 3, en plein débat. Le dernier loup doit partir. Le meneur le sort du jeu.

**Rapport.**
- Vérifié : le débat continue, le vote s'ouvre, et le village **élimine un innocent**. La victoire du village
  n'est annoncée qu'à la tombée de la nuit.
- C'est voulu dans le code (« le moteur vérifiera la victoire à la prochaine transition »), mais à la table,
  c'est une élimination pour rien.
- Détour : le meneur, qui sait qui était loup, annonce la fin de lui-même et lance « Arrêter la partie ».
  Il perd alors l'écran de fin et le récapitulatif.
- **Ce qui manque** : vérifier la victoire après chaque geste de Manip qui tue, sort ou change une carte. Si un
  camp a gagné, le dire sur la page Manip, avec un bouton vers l'écran de fin.

## Partie 28 — Débutants (8 joueurs) · 🟡 (vérifié)

**Perturbateur.** Nuit 1. En distribuant les cartes en papier, le meneur en a interverti deux : Chloé tient la
Sorcière, mais l'application la croit Chasseur. Personne n'a la Sorcière dans l'application.

**Rapport.**
- **Manip → Sa carte → Sorcière** sur Chloé, puis Chasseur sur le bon joueur : les cartes sont justes.
- Vérifié : la Sorcière n'est **pas appelée cette nuit**. La file de la nuit est faite au crépuscule, et
  aucune Sorcière n'y était. Elle jouera dès la nuit 2.
- Si les deux cartes existaient déjà dans la partie, rien ne change pour la nuit : le bon siège est appelé.
- Mieux, quand c'est vu tôt : **↶ Annuler** jusqu'au début de la nuit, corriger, puis rejouer. Mais
  « Annuler » ne remonte pas avant le lancement : la file reste celle du lancement.
- **Ce qui manque**, peut-être : à un changement de carte en pleine nuit, ajouter la nouvelle carte à la file si
  son tour n'est pas passé. À discuter : c'est la règle de priorité qui décide.

## Partie 29 — Enfants (8 joueurs) · 🟡 (vérifié)

**Perturbateur.** Le maire, 9 ans, part se coucher pendant le débat du jour 2. Le meneur le sort du jeu. Au vote,
3 voix partout.

**Rapport.**
- Vérifié : sans maire, l'écran du vote ne rappelle **plus aucune règle d'égalité** (le rappel cite le maire).
- Le lendemain, une nouvelle élection a bien lieu.
- Détour : **Manip → Nommer maire** avant le vote.
- **Ce qui manque** : sans maire au vote, un rappel « pas de maire : nommez-en un dans Manip, ou personne n'est
  éliminé en cas d'égalité ». Le choix de la règle revient à l'oracle.

## Partie 30 — Habitués (10 joueurs) · 🟡 (vérifié)

**Perturbateur.** À l'aube, le meneur s'aperçoit qu'il a touché le mauvais siège pour les loups. Plutôt que
d'annuler, il ramène la victime dans Manip.

**Rapport.**
- Vérifié : le joueur est vivant sur la table, mais le **rapport de la nuit l'annonce toujours mort**. Le
  rapport relit le journal, où sa mort est restée.
- La bonne réponse est **↶ Annuler** (trois ou quatre fois), jusqu'au choix des loups, qu'on refait sur le
  bon siège. La Sorcière revoit alors la bonne victime.
- **Ce qui manque** : un rapport qui écarte les joueurs ramenés depuis, ou les marque « ramené ».

## Partie 31 — Groupe mixte (9 joueurs) · 🟡

**Perturbateur.** Fin de partie : le village gagne. On débriefe dix minutes, le téléphone se verrouille, la page
se recharge. Le meneur voulait télécharger le récapitulatif.

**Rapport.**
- La sauvegarde est **effacée dès la fin de la partie**. Après le rechargement : plus d'écran de fin, plus de
  récapitulatif, plus de journal.
- « Annuler » après la fin (partie 11) ne survit pas non plus à un rechargement.
- **Ce qui manque** : garder la partie terminée jusqu'à « Nouvelle partie » (ou au lancement suivant), et
  rouvrir l'écran de fin au rechargement.

## Partie 32 — Débutants (7 joueurs) · 🟡

**Perturbateur.** Jour 2, le meneur se rend compte que la prise d'otage va embrouiller la table. Il va dans
Options et la décoche.

**Rapport.**
- La partie a reçu ses options au lancement : **décocher en cours de partie ne change rien** pour elle. Le
  Conquistador voté prendra quand même le maire en otage.
- La section Événements le dit (« compte à partir de la prochaine partie »), mais pas la prise d'otage, le choix
  de camp des hybrides, le totem ni les hybrides des loups.
- Détour : voir la partie 1 (Manip → Tuer, qui contourne la prise d'otage).
- **Ce qui manque** : au choix, la même phrase sous ces réglages pendant une partie, ou les appliquer tout de
  suite à la partie en cours quand c'est sans danger (prise d'otage : oui ; totem et hybrides : non, la nuit 1
  est passée).

## Partie 33 — Habitués, 14 joueurs avec photos · 🟡

**Perturbateur.** Le meneur a mis une photo pour chacun des 14 joueurs et des images à ses cartes. En fin de
partie, il change un nom dans Options. Le lendemain, le changement a disparu.

**Rapport.**
- Les photos sont enregistrées en **PNG** de 256 px. Une photo en PNG pèse souvent plus de 100 Ko, contre
  20 à 30 Ko en JPEG. Avec 14 photos et des cartes illustrées, les réglages approchent la limite du navigateur
  (environ 5 Mo pour tout le site).
- Vérifié : une partie de 8 joueurs pèse environ 2 Ko par tour joué. Avec 40 étapes d'Annuler, la pile approche
  le mégaoctet en fin de longue partie (plus encore à 14 joueurs). Si le stockage est plein, la pile se raccourcit d'elle-même, mais
  **l'enregistrement des réglages échoue sans rien dire**.
- **Ce qui manque** : enregistrer les photos en JPEG (ou WebP), et prévenir quand un enregistrement des
  réglages échoue.

## Partie 34 — Groupe mixte (8 joueurs) · ✅

**Perturbateur.** Pendant la partie, le meneur va dans Options pour faire entrer un retardataire. Il touche par
erreur le titre « Partie en cours ».

**Rapport.**
- Toucher le titre appuie sur « Arrêter la partie », mais une **confirmation** s'affiche : rien n'est effacé.
- « Entrer en jeu » fonctionne ensuite comme prévu.

## Partie 35 — Habitués (9 joueurs) · ✅

**Perturbateur.** Nuit 3, le meneur se trompe deux fois de suite, puis le téléphone se met en veille et la page
se recharge.

**Rapport.**
- La partie reprend, et **↶ Annuler** remonte les deux erreurs : la pile est enregistrée avec la partie
  (vérifié dans le navigateur : rechargement, puis retour à « Loup-Garou »).

## Partie 36 — Deuxième partie de la soirée (8 joueurs, puis 7) · ✅

**Perturbateur.** Les rôles sont verrouillés pour rejouer la même distribution. Un joueur part entre les deux
parties ; le meneur veut le retirer de la table.

**Rapport.**
- Le verrou garde les joueurs assis : le bouton ✕ est grisé, et un joueur retiré par un autre chemin est remis.
  C'est le but du verrou.
- Il suffit de le retirer (« 🔓 »), d'enlever le joueur et de redistribuer.

---

## Synthèse de la troisième série

### Ce qui marche bien
- **Les ajouts de la deuxième série** : la confirmation d'« Arrêter la partie », la pile d'Annuler après un
  rechargement.
- **Annuler** reste la meilleure réponse aux erreurs vues tôt (parties 28, 30).
- **Le verrou** fait ce qu'il promet (partie 36).

### Ce qui manque, par priorité
1. **L'écran qui s'éteint** fige le minuteur du débat et la braise (partie 25) : garder l'écran allumé, et un
   minuteur fondé sur l'heure de fin. C'est l'imprévu le plus fréquent de la série : un téléphone posé.
2. **La victoire après un geste de Manip** (partie 27) : la vérifier tout de suite, pour ne pas faire voter pour
   rien.
3. **Garder la partie terminée** jusqu'à la suivante (partie 31), pour le récapitulatif et l'Annuler d'après la
   fin.
4. **La braise chez un joueur sorti** (partie 26).
5. **Les options changées en cours de partie** (partie 32) : le dire, ou les appliquer quand c'est sans danger.
6. **Les photos en JPEG**, et un avertissement quand les réglages ne s'enregistrent pas (partie 33).
7. **Le rapport de l'aube après un « Ramener »** (partie 30).
8. **Le vote sans maire** : un rappel pour l'égalité (partie 29).
9. **Une carte ajoutée en pleine nuit** (partie 28) : à discuter, c'est une question de règle.

## Suites données à la troisième série (14/12)

- **Partie 25** : l'écran reste allumé grâce au réglage du téléphone, géré par le meneur. Rien à coder.
- **Partie 26** ✅ : un joueur sorti (ou tué dans Manip) avec la braise la rend à l'oracle. Au passage suivant,
  l'oracle la donne au maire, ou à un joueur au hasard.
- **Partie 27** ✅ : la victoire est vérifiée après chaque geste de Manip. Si un camp a gagné, l'écran de fin
  s'affiche aussitôt, même en pleine nuit. « Annuler » revient avant le geste. Une décision urgente en attente
  (tir du Chasseur) fait attendre la vérification jusqu'à la transition suivante.
- **Partie 28** : écartée. On ne change pas les cartes en pleine nuit.
- **Partie 29** : sans maire, on en nomme un tout de suite (Manip → Nommer maire). Rien à coder.
- **Partie 30** ✅ : le rapport de l'aube et du vote n'annonce plus un joueur ramené depuis.
- **Partie 32** ✅ : les options valent aussi pour la partie en cours, sauf la relique (une ligne au journal).
  Le totem n'est donné que la nuit 1 : coché plus tard, personne ne l'a. Décoché, il n'est plus proposé.
- **Parties 31 et 33** : pas encore tranchées (garder la partie terminée ; photos en JPEG).

---

# Quatrième série (14/12)

Douze parties sur la version qui contient les suites de la troisième série : victoire vérifiée après Manip,
braise rendue à l'oracle, options appliquées en cours de partie, rapport de l'aube corrigé. Les imprévus
visent surtout ces nouveautés, et les allers-retours entre les pages. Les cas marqués « vérifié » ont été
rejoués sur le vrai moteur ou dans le navigateur.

## Partie 37 — Fin de soirée, il ne reste que 5 joueurs · ❌ (vérifié)

**Perturbateur.** Trois joueurs sont partis. Le meneur relance avec les 5 restants, sans toucher au nombre de
loups, resté à 2.

**Rapport.**
- Vérifié : la première victime de la nuit 1 fait **2 loups contre 2 villageois**, et les loups gagnent à l'aube.
  La partie dure une nuit.
- À 4 joueurs avec 2 loups, c'est pire : les loups gagnent à la première aube, même sans victime.
- Préparer n'interdit que « autant de loups que de joueurs ». Rien ne prévient d'une partie jouée d'avance.
- **Ce qui manque** : un avertissement dans Préparer quand les loups sont trop nombreux pour la table (par
  exemple, plus d'un loup pour quatre joueurs), sans l'interdire.

## Partie 38 — Groupe mixte (9 joueurs) · ❌ (vérifié)

**Perturbateur.** Pendant le débat, un joueur conteste une règle. Le meneur ouvre **Explications** pour la
lire, puis revient à la partie.

**Rapport.**
- Vérifié dans le navigateur : le minuteur était à 02:51, il est **revenu à 03:00**. Le débat repart de zéro.
- La cause : la page de jeu est démontée dès qu'on quitte Partie ou Manip (Options, Oracle, Explications), et
  le minuteur vit dans cette page.
- Avec la **braise sacrée**, c'est plus grave : son temps d'explosion se compte en secondes de débat, et ce
  compte repart aussi de zéro. L'explosion est retardée d'autant.
- **Ce qui manque** : garder la page de jeu montée (cachée) sur toutes les pages, comme pour Manip. Ou ranger
  l'heure de début du débat dans la partie, ce qui survivrait aussi à un rechargement.

## Partie 39 — Débutants (8 joueurs) · 🟡 (vérifié)

**Perturbateur.** Nuit 1, la Fée ne comprend pas la question « rester ou devenir loup ». Le meneur va dans
Options et décoche **Choix de camp des hybrides**.

**Rapport.**
- Vérifié : la Fée est **toujours interrogée** cette nuit. La liste des cartes de la nuit était faite avant le
  changement ; l'option compte à partir de la nuit suivante.
- Pour le Rat mordu, au contraire, elle compte tout de suite (sa question est lue à son tour).
- Détour : « Passer » sur la Fée. Elle reste du village.
- **Ce qui manque** : retirer de la nuit en cours les cartes qui n'ont plus de question à poser, ou le dire sous
  l'option.

## Partie 40 — Habitués (10 joueurs) · 🟡 (vérifié)

**Perturbateur.** Le meneur décoche la prise d'otage au jour 2, puis annule trois fois pour corriger une erreur
du vote.

**Rapport.**
- Les options restent bien celles d'Options, même sur les étapes rendues par Annuler.
- Vérifié : chaque étape rendue reçoit une ligne **« ✋ L'oracle change les options de la partie »** au journal.
  Trois annulations, trois lignes, et aucune ne dit quelle option a changé.
- Dans le récapitulatif PDF, ces lignes font croire à trois changements.
- **Ce qui manque** : une ligne qui nomme l'option (« prise d'otage : non »), et pas de ligne quand on ne fait
  que réaligner une étape rendue par Annuler.

## Partie 41 — Experts (11 joueurs) · 🟡 (vérifié)

**Perturbateur.** Hybrides en « Frères de meute ». Le dernier vrai loup meurt ; l'Alux continue de chasser.
Une joueuse proteste, et le meneur repasse l'option en « Éveillés » en pleine nuit.

**Rapport.**
- Vérifié : avec « Éveillés », la meute sans vrai loup a perdu. Mais la victoire du village n'est annoncée qu'à
  la transition suivante : la nuit continue d'appeler des cartes pour rien.
- C'est le même trou que la partie 27, par un autre chemin : les options ne vérifient pas la victoire.
- **Ce qui manque** : vérifier la victoire après un changement d'options, comme après Manip.

## Partie 42 — Groupe mixte (8 joueurs) · 🟡 (vérifié)

**Perturbateur.** Totem d'immunité. Son détenteur part au jour 2 ; le meneur le sort du jeu.

**Rapport.**
- Vérifié : le totem part avec lui. Il n'est plus proposé avant les votes et personne d'autre ne l'a.
- C'est cohérent avec les fèves de cacao, qui partent aussi avec un joueur sorti. Mais le totem est un
  objet de la partie, donné par l'oracle.
- **Ce qui manque**, peut-être : que le totem revienne à l'oracle, qui le redonne. C'est une question de règle.

## Partie 43 — Groupe mixte (9 joueurs) · ✅ (vérifié)

**Perturbateur.** Nuit 2, au moment où la Voyante doit jouer, elle reçoit un appel et part.

**Rapport.**
- **Manip → Sortir** pendant sa décision : la nuit passe directement aux loups. Rien n'est bloqué.

## Partie 44 — Habitués (10 joueurs) · ✅ (vérifié)

**Perturbateur.** Le maire sort fumer ; le meneur le sort du jeu. Dix minutes plus tard, il revient.

**Rapport.**
- **Manip → Ramener** : il revient vivant, avec son écharpe de maire, et le rapport ne l'annonce pas mort.

## Partie 45 — Groupe mixte (9 joueurs) · 🟡 (lecture du code)

**Perturbateur.** Un retardataire arrive en plein débat. Le meneur passe par Options → « Entrer en jeu ».

**Rapport.**
- Le joueur entre, la page Manip s'ouvre sur lui, comme prévu.
- Mais le passage par Options a démonté la page de jeu : **le minuteur du débat repart de zéro** (partie 38).
- **Ce qui manque** : la même correction que la partie 38.

## Partie 46 — Deuxième partie de la soirée (8 joueurs) · ✅ (lecture du code)

**Perturbateur.** Sur l'écran de fin, le meneur change déjà les options de la partie suivante.

**Rapport.**
- Une partie terminée n'est plus touchée par les options. Le récapitulatif reste celui de la partie jouée.

## Partie 47 — Débutants (7 joueurs) · ✅ (lecture du code)

**Perturbateur.** L'événement tiré fait peur au meneur. Il va le décocher dans Options, puis revient.

**Rapport.**
- L'événement affiché reste à l'écran : il n'est pas encore validé. « Un autre » ne peut plus le tirer.
- Plus simple : « Un autre » ou « Passer » directement, sans passer par Options.

## Partie 48 — Habitués (10 joueurs) · 🟡 (lecture du code)

**Perturbateur.** Le Conquistador a pris le maire en otage. Le meneur décoche la prise d'otage pour libérer le maire.

**Rapport.**
- L'option ne compte qu'**au moment du vote** du Conquistador. Une prise d'otage déjà faite reste : la garde
  et l'otage gardent leurs tags.
- Détour : **Manip → Tags**, retirer « otage » au maire. Les tags de garde (« garde ») ne se posent pas à la main ;
  « Tout retirer » sur les deux joueurs les enlève.
- **Ce qui manque**, peut-être : dire sous l'option qu'elle ne défait pas une prise d'otage en cours.

---

## Synthèse de la quatrième série

### Ce qui marche bien
- **Sortir et Ramener** couvrent les départs et les retours, même pendant une décision (parties 43, 44).
- **Les options en cours de partie** tiennent, Annuler compris (parties 40, 46).

### Ce qui manque, par priorité
1. **Le minuteur repart de zéro** dès qu'on quitte la page de jeu (parties 38, 45), avec la braise en prime.
   C'est le plus fréquent : on va lire une règle pendant un débat.
2. **Avertir dans Préparer** quand il y a trop de loups pour la table (partie 37).
3. **Vérifier la victoire après un changement d'options** (partie 41), comme après Manip.
4. **Une ligne de journal qui nomme l'option changée**, sans ligne pour les réalignements dus à Annuler
   (partie 40).
5. **Le choix de camp des hybrides décoché en pleine nuit 1** : retirer la Fée, le Prêtre et le Beau Parleur
   de la nuit en cours (partie 39).
6. **Le totem d'un joueur sorti** : à l'oracle ou perdu ? (partie 42). Question de règle.
7. **La prise d'otage décochée** ne libère pas un otage déjà pris : le dire sous l'option (partie 48).

## Suites données à la quatrième série (14/12)

- **Parties 38 et 45** ✅ : la page de jeu reste montée (cachée) sur toutes les pages tant qu'il y a une partie.
  Le minuteur du débat et le compte de la braise continuent pendant qu'on lit une règle ou qu'on passe par
  Options (vérifié : 02:54 avant, 02:51 au retour, trois secondes plus tard).
- **Partie 37** ✅ : Préparer prévient quand la partie est jouée d'avance (« les loups gagnent à la première
  aube » ou « dès leur première victime »), d'après les cartes distribuées. Rien n'est interdit.
- **Partie 41** ✅ : la victoire est vérifiée après un changement d'options, et l'écran de fin s'affiche.
- **Partie 40** ✅ : la ligne de journal nomme l'option (« prise d'otage : non », « événements retirés :
  Asile du temple »). Une étape rendue par Annuler est réalignée en silence.
- **Partie 39** ✅ : décoché pendant la nuit 1, le choix de camp retire de la nuit en cours la Fée, le Prêtre
  et le Beau Parleur qui n'ont pas encore joué, même celui qui est à l'écran.
- **Partie 42** ✅ : seul son usage détruit le totem. Si son détenteur meurt ou s'en va sans l'avoir utilisé,
  l'oracle le redonne au début de la nuit suivante. Coché en cours de partie, il est donné à la nuit suivante.
- **Partie 48** ✅ : l'aide de la prise d'otage dit qu'elle ne libère pas un otage déjà pris, et comment le
  libérer dans Manip.

---

# Cinquième série (14/12)

Douze parties sur la version qui contient les suites de la quatrième série : page de jeu toujours montée,
avertissement des loups dans Préparer, options vérifiées et nommées au journal, totem redonné. Les cas
marqués « vérifié » ont été rejoués sur le vrai moteur ou dans le navigateur ; les autres s'appuient sur la
lecture du code.

## Partie 49 — Habitués (10 joueurs) · 🟡 (lecture du code)

**Perturbateur.** Braise sacrée. En plein débat, le meneur va lire une règle dans Explications. Pendant ce
temps, la braise atteint son temps d'explosion.

**Rapport.**
- Depuis la quatrième série, le débat continue quand on change de page : c'est voulu. La braise explose donc
  **pendant que le meneur est ailleurs**, et le vote saute.
- Rien ne le signale : pas de vibration, pas de retour à la page de jeu. Le meneur revient sur un écran de
  résultat, alors que la table a continué à se passer la braise.
- **Ce qui manque** : à l'explosion, faire vibrer le téléphone et ramener sur la page de jeu.

## Partie 50 — Groupe mixte (9 joueurs) · 🟡 (lecture du code)

**Perturbateur.** Le téléphone est posé au milieu de la table, écran allumé. Le meneur répond à un joueur et ne
voit pas le minuteur arriver à 00:00. Le débat déborde de trois minutes.

**Rapport.**
- À 00:00, le minuteur change seulement de couleur. Aucun son, aucune vibration.
- **Ce qui manque** : une vibration (et, en option, un son court) quand le temps du débat est écoulé.

## Partie 51 — Habitués (9 joueurs) · 🟡 (lecture du code)

**Perturbateur.** Braise sacrée, 2 minutes de débat. La page se recharge (mise à jour du navigateur).

**Rapport.**
- La partie reprend, mais le **débat repart de sa durée complète**. Le temps écoulé vivait dans la page, pas dans
  la partie.
- La braise s'emmêle : son compte repart aussi de zéro, alors qu'elle a gardé l'heure de son dernier passage.
  Après le rechargement, « Passer la braise » reste grisé jusqu'à ce que le nouveau compte rattrape l'ancien
  (jusqu'à plusieurs minutes), et l'explosion est repoussée d'autant.
- **Ce qui manque** : garder dans la partie le temps écoulé du débat (ou son heure de début), pour que le
  minuteur et la braise reprennent là où ils en étaient.

## Partie 52 — Groupe mixte (6 joueurs) · ❌ (vérifié)

**Perturbateur.** 6 joueurs, 2 loups. Préparer ne prévient de rien. La Fée choisit de rejoindre la meute la nuit 1.

**Rapport.**
- Vérifié : 3 loups contre 3, les loups **gagnent à la première aube**, sans même tuer.
- L'avertissement ne compte que les cartes du camp des loups au départ. Les hybrides qui peuvent les rejoindre
  (Fée, Prêtre, Beau Parleur avec le choix de camp ; le Rat mordu) n'y sont pas.
- **Ce qui manque** : compter aussi les hybrides distribués, avec un avertissement au conditionnel (« si la Fée
  rejoint les loups, ils gagnent à la première aube »).

## Partie 53 — Experts (11 joueurs) · 🟡 (vérifié)

**Perturbateur.** Le meneur passe les hybrides en « Éveillés » : l'écran de fin s'affiche (la meute n'a plus de
vrai loup). Ce n'était pas voulu : il touche « Annuler ».

**Rapport.**
- Vérifié : Annuler rend la partie d'avant… mais l'option, elle, est toujours sur « Éveillés » dans Options. La
  nuit continue, l'hybride isolé meurt à l'aube, et le village gagne quand même.
- C'est cohérent : Annuler défait les gestes de la partie, pas les réglages. Mais rien ne le dit.
- Bon ordre : **remettre l'option, puis Annuler**.
- **Ce qui manque** : après une fin causée par une option, le dire sur l'écran de fin (« fin due au changement
  d'option : hybrides des loups »), pour que le meneur sache quoi défaire.

## Partie 54 — Groupe mixte (8 joueurs) · ✅ (vérifié)

**Perturbateur.** Totem d'immunité. Son détenteur est dévoré la nuit 2, sans l'avoir utilisé.

**Rapport.**
- Vérifié : au vote du jour 2, pas de question du totem. Au début de la nuit 3, l'oracle le redonne ; le mort ne
  le porte plus.

## Partie 55 — Débutants (7 joueurs) · ✅ (lecture du code)

**Perturbateur.** Nuit 1, le meneur se rend compte qu'il a oublié de choisir la relique promise aux perdants de
la partie précédente.

**Rapport.**
- La relique ne change pas en cours de partie. Mais Préparer **garde la distribution** : le meneur choisit la
  relique dans Options, relance depuis Préparer, et confirme l'abandon. Chacun garde sa carte.
- Attention à la relique « Bâton d'or », qui impose un Loup voyante : la distribution est alors à refaire.

## Partie 56 — Enfants (8 joueurs) · 🟡 (lecture du code)

**Perturbateur.** Jour 2, un enfant se plaint : son prénom est mal écrit (« Jule » au lieu de « Jules »). Le meneur
le corrige dans Options. Un autre veut sa photo : le meneur la prend.

**Rapport.**
- Le **nom** n'est jamais mis à jour dans la partie en cours : la partie a recopié les noms au lancement. La
  table, le journal et le récapitulatif gardent « Jule ».
- La **photo**, elle, apparaît… seulement après un rechargement de la page (les images sont reprises des
  réglages à la reprise). Deux règles différentes pour deux champs voisins.
- **Ce qui manque** : appliquer tout de suite à la partie en cours les noms et les photos changés dans Options,
  comme les options.

## Partie 57 — Enfants (7 joueurs) · 🟡 (lecture du code)

**Perturbateur.** Pour des enfants, le meneur renomme la carte « Voyante » en « Chamane » dans Options, en pleine
partie.

**Rapport.**
- Même cause que la partie 56 : les titres et images des cartes sont recopiés au lancement. La table garde
  « Voyante » jusqu'au prochain rechargement, où « Chamane » apparaît d'un coup.
- **Ce qui manque** : la même mise à jour en direct.

## Partie 58 — Débutants (8 joueurs) · ✅ (lecture du code)

**Perturbateur.** Nuit 1, pendant la Réunion des amoureux (minuteur d'une minute), le meneur ouvre la page Oracle
pour relire comment l'annoncer.

**Rapport.**
- Le minuteur de la nuit est le même composant que celui du débat : il continue pendant que le meneur lit.

## Partie 59 — Habitués, partie éclair (8 joueurs) · ✅ (vérifié)

**Perturbateur.** Pour finir la soirée, le meneur veut une partie très courte : 4 loups pour 8 joueurs.

**Rapport.**
- Préparer avertit (« les loups gagnent à la première aube, sans même tuer ») mais **laisse lancer**. C'est au
  meneur de choisir ; ici, mieux vaut 3 loups.

## Partie 60 — Groupe mixte (9 joueurs) · ✅ (vérifié)

**Perturbateur.** La partie s'essouffle au jour 3. Le meneur coche le totem d'immunité pour relancer l'intérêt.

**Rapport.**
- Le journal note « totem d'immunité : oui », et l'oracle le donne au début de la nuit suivante.

---

## Synthèse de la cinquième série

### Ce qui marche bien
- **Le totem** suit la règle voulue : détruit à l'usage, redonné sinon (parties 54, 60).
- **Les minuteurs** survivent aux changements de page (partie 58).
- **L'avertissement des loups** prévient sans interdire (partie 59).

### Ce qui manque, par priorité
1. **L'avertissement oublie les hybrides** (partie 52) : une petite table peut être jouée d'avance sans le savoir.
2. **Signaler la fin du débat et l'explosion de la braise** par une vibration, et ramener sur la page de jeu à
   l'explosion (parties 49, 50).
3. **Les noms, photos et titres de cartes** changés en cours de partie : les appliquer tout de suite
   (parties 56, 57).
4. **Garder le temps écoulé du débat dans la partie**, pour un rechargement (partie 51).
5. **Dire sur l'écran de fin qu'une option l'a causée** (partie 53).

## Suites données à la cinquième série (14/12)

- **Partie 52** ✅ : l'avertissement de Préparer compte aussi les hybrides distribués qui peuvent rejoindre la meute
  (Fée, Prêtre pur, Beau Parleur, Rat ; aucun si le choix de camp est décoché). Si la table ne tient que grâce à
  eux, il le dit au conditionnel : « Si Fée rejoint les loups, ils gagnent à la première aube, sans même tuer. »
- **Partie 49** ✅ : quand la braise explose, l'application revient sur la page de jeu. Pas de vibration
  (décision de l'oracle, comme pour la partie 50).
- **Parties 56 et 57** ✅ : les noms des joueurs et les titres des cartes changés dans Options s'appliquent tout de
  suite à la partie en cours, sans ligne au journal. Les photos des joueurs : laissées de côté (pas utilisées).
- **Partie 51** ✅ : le débat est enregistré à chaque seconde. Après un rechargement, le minuteur et le compte de
  la braise reprennent où ils en étaient (vérifié : 01:55 avant, 01:52 après). Les secondes du rechargement
  lui-même ne sont pas comptées.
- **Partie 53** : rien. Dire sur l'écran de fin qu'une option l'a causée ferait trop d'informations.

---

# Sixième série (14/12)

Douze parties sur la version qui contient les suites de la cinquième série : hybrides comptés dans
l'avertissement, retour au jeu quand la braise explose, noms et titres en direct, débat repris après un
rechargement. Les cas marqués « vérifié » ont été rejoués sur le vrai moteur ; les autres s'appuient sur la
lecture du code.

## Partie 61 — Habitués (8 joueurs) · ✅ (corrigé après coup : voir les suites)

**Perturbateur.** Cartes fantômes cochées. Nuit 1, le meneur trouve que les appels de la Voyante et de la
Sorcière (que personne n'a) ralentissent trop : il décoche l'option pendant la nuit.

**Rapport.**
- Vérifié : les fantômes **restent dans la nuit en cours** (Voyante et Sorcière toujours dans la file). Ils
  disparaissent seulement à la nuit suivante.
- Le meneur doit les « Passer » un par un, alors qu'il vient de dire qu'il n'en voulait plus.
- **Ce qui manque** : comme pour le choix de camp, retirer de la nuit en cours les fantômes qui n'ont pas encore
  été appelés. Dans l'autre sens (coché en pleine nuit), rien ne change avant la nuit suivante : c'est bien.

## Partie 62 — Groupe mixte (9 joueurs) · 🟡 (vérifié)

**Perturbateur.** Le tirage donne l'Asile du temple. Le meneur n'aime pas cet événement : il va le retirer dans
Options, avant de le valider.

**Rapport.**
- Vérifié : l'événement retiré **reste affiché** pour aujourd'hui. Le retrait vaut pour les tirages suivants.
- Le meneur s'en sort avec « Un autre », mais il s'attendait à ce que l'événement disparaisse.
- **Ce qui manque** : un événement retiré alors qu'il est affiché et pas encore validé est remplacé par un
  nouveau tirage.

## Partie 63 — Débutants (7 joueurs) · 🟡 (vérifié)

**Perturbateur.** Totem d'immunité. Jour 2, le meneur décide de retirer l'option : un joueur a le totem.

**Rapport.**
- Vérifié : le joueur **garde le totem** sur la table et dans sa fiche, mais on ne lui propose plus de s'en
  servir avant le vote.
- La table montre donc un totem qui ne sert plus à rien. Le joueur, lui, croit encore être protégé.
- **Ce qui manque** : décocher le totem le retire aussi à son détenteur, avec une ligne au journal.

## Partie 64 — Famille (10 joueurs) · 🟡 (vérifié)

**Perturbateur.** Deux cousines s'appellent Léa. Le meneur les inscrit toutes les deux sous « Léa ».

**Rapport.**
- Vérifié : rien n'empêche deux joueurs du même nom. La partie les distingue (par leur identifiant), mais pas
  le meneur : la table, les votes, le journal et le récapitulatif disent « Léa » pour les deux.
- **Ce qui manque** : un avertissement dans Options quand deux joueurs ont le même nom (« Léa B. », par
  exemple). Pas une interdiction.

## Partie 65 — Habitués (10 joueurs) · 🟡 (lecture du code)

**Perturbateur.** Braise sacrée. En plein débat, un joueur doit partir : le meneur ouvre Manip pour le sortir.
La braise explose pendant qu'il cherche le joueur.

**Rapport.**
- Depuis la cinquième série, l'explosion ramène sur la page de jeu. Le meneur est **arraché à Manip** au
  milieu de son geste. Le joueur choisi reste choisi : en rouvrant Manip, il retrouve son geste.
- C'est le bon choix pour une page de lecture (Explications, Oracle). Pour Manip, c'est discutable : le meneur
  est en train d'agir sur la partie.
- **À décider** : ramener aussi depuis Manip, ou seulement depuis les pages de lecture.

## Partie 66 — Groupe mixte (8 joueurs) · ✅ (lecture du code)

**Perturbateur.** Le vote est ouvert trop tôt : le meneur touche « Annuler » pour revenir au débat.

**Rapport.**
- Le débat rendu par Annuler a le même tour et le même début : le minuteur **reprend où il en était** à
  l'ouverture du vote, au lieu de repartir de sa durée complète. Mieux qu'avant.

## Partie 67 — Débutants (8 joueurs) · 🟡 (lecture du code)

**Perturbateur.** Nuit 1, pendant la Réunion des amoureux (une minute), la page se recharge.

**Rapport.**
- Le minuteur de nuit n'est pas enregistré : il repart à 01:00. Les amoureux ont un peu plus de temps.
- Sans gravité : une minute au plus.
- **Ce qui manque** (faible) : enregistrer aussi ce minuteur, comme celui du débat.

## Partie 68 — Groupe mixte (6 joueurs) · ✅ (lecture du code)

**Perturbateur.** 6 joueurs, 2 loups, une Fée activée. Le meneur regarde l'avertissement avant de distribuer.

**Rapport.**
- Avant la distribution, rien : on ne sait pas encore si la Fée sera distribuée. Dès que les cartes sont
  données, l'avertissement au conditionnel apparaît (« Si Fée rejoint les loups… »).

## Partie 69 — Habitués (9 joueurs) · ✅ (lecture du code)

**Perturbateur.** Braise sacrée. Le meneur touche « Passer la braise » ; avant qu'il touche le receveur, la page
se recharge.

**Rapport.**
- Le choix en cours est perdu, et le minuteur repart (il était en pause). La braise est toujours chez le même
  joueur, et le bouton est tout de suite actif : les 10 secondes de garde sont déjà passées. Le meneur
  recommence son geste.

## Partie 70 — Experts (11 joueurs) · ✅ (lecture du code)

**Perturbateur.** Événement Sablier (durée imposée). La page se recharge au milieu du débat.

**Rapport.**
- Le temps restant enregistré prime sur la durée de l'événement : le débat reprend où il en était.

## Partie 71 — Enfants (8 joueurs) · ✅ (lecture du code)

**Perturbateur.** Le meneur efface le titre de la carte « Voyante » pour en taper un autre, et la table se
redessine pendant qu'il tape.

**Rapport.**
- Un titre vide revient au titre d'origine, sans jamais afficher une carte sans nom.

## Partie 72 — Famille (9 joueurs) · ✅ (vérifié en cinquième série)

**Perturbateur.** Jour 3, le meneur corrige le prénom d'un joueur.

**Rapport.**
- La table et la sauvegarde suivent tout de suite. Les lignes déjà écrites au journal gardent l'ancien prénom :
  c'est l'histoire de la partie, on ne la réécrit pas.

---

## Synthèse de la sixième série

### Ce qui marche bien
- **Le débat repris** tient aussi après Annuler et avec le Sablier (parties 66, 70).
- **L'avertissement des hybrides** apparaît au bon moment (partie 68).

### Ce qui manque, par priorité
1. **Totem décoché** : le retirer à son détenteur (partie 63). Sinon, un joueur se croit protégé.
2. **Cartes fantômes décochées en pleine nuit** : les retirer de la nuit en cours (partie 61).
3. **Événement retiré pendant qu'il est affiché** : le remplacer par un nouveau tirage (partie 62).
4. **Deux joueurs du même nom** : un avertissement dans Options (partie 64).
5. **À décider** : l'explosion de la braise ramène-t-elle aussi depuis Manip (partie 65) ?
6. **Faible** : enregistrer le minuteur de la Réunion des amoureux (partie 67).

## Suites données à la sixième série (14/12)

- **Partie 61** ✅ (erreur du rapport) : en rejouant la nuit entière, les fantômes décochés ne sont **pas**
  appelés. Ils restent dans la file, mais la partie les saute dès qu'ils ne sont plus des fantômes. Le rapport
  n'avait regardé que la file. Un test le garde.
- **Partie 63** ✅ : décocher le totem le retire à son détenteur (ligne au journal : « X rend son totem ») et
  efface les questions du totem en attente.
- **Partie 62** ✅ : un événement retiré alors qu'il est affiché, et ni validé ni commencé, est remplacé par un
  nouveau tirage (ligne au journal). Validé, il reste.
- **Partie 64** ✅ : Options avertit quand plusieurs joueurs ont le même nom (casse et espaces ignorés).
- **Partie 65** ✅ : l'explosion de la braise laisse le meneur dans Manip ; elle ne ramène que depuis les pages
  de lecture.
- **Partie 67** ✅ : le minuteur de la Réunion des amoureux est enregistré comme celui du débat (même clé,
  renommée `loup-garou:minuteur:v1`, avec la carte).
- **Nouveau, demandé par l'oracle** : une braise qui explose au mauvais moment se relance avec « Annuler ». La
  copie rendue reçoit un nouveau moment d'explosion secret (1 à 3 minutes plus tard, ou un passage plus loin) ;
  sans cela, elle aurait réexplosé à la seconde suivante. Le minuteur reprend où il en était, « +1 min » reste
  possible.

---

# Septième série (14/12) : 50 parties jouées par le moteur

**Règle de la série** : s'arrêter à 20 problèmes ou à 50 parties. Arrêt à **50 parties, 0 problème trouvé**.

**Méthode.** Contrairement aux séries précédentes (scénarios écrits à la main), ces 50 parties ont été **jouées
entièrement par le vrai moteur**, avec un simulateur temporaire (retiré du projet ensuite) :
- 5 à 14 joueurs, loups et cartes tirés au hasard parmi tous les rôles, relique une fois sur deux, options au
  hasard (fantômes, totem, hybrides, choix de camp, prise d'otage, événements retirés) ;
- chaque décision de nuit : un choix et des cibles au hasard **parmi celles que l'écran proposerait** ;
  élection, événements (avec « Un autre »), débat seconde par seconde avec la braise passée au hasard, votes
  au hasard (votes blancs compris), seconds votes ;
- les **imprévus du meneur**, 3 % du temps à chaque geste : Manip (sortir, tuer, ramener, changer une carte,
  échanger deux places), options changées en cours de partie, « Annuler » (on continue sur une copie) et
  rechargement (sauvegarde, puis restauration) ;
- chaque partie est rejouable : le hasard vient d'une graine (numéro de la partie).

**Ce qui était contrôlé, à chaque geste ou en fin de partie** :
- aucune exception, aucune décision sans issue, aucun vote impossible (même blanc) ;
- la partie se termine (moins de 40 tours) ;
- aucun mort annoncé deux fois, aucun vivant annoncé mort, jamais deux maires ;
- aucune carte de nuit jouée par un mort (hors décisions de mort, comme le tir du Chasseur) ;
- le journal et les infos ne contiennent ni « undefined », ni « NaN », ni « [object » ;
- un village vainqueur n'a plus de vrai loup vivant ; des loups vainqueurs en ont encore un ;
- en fin de partie, sauvegarder → restaurer → sauvegarder redonne exactement la même chose.

**Résultats.**

| | Parties |
|---|---|
| Terminées normalement | 50 / 50 |
| Loups-garous | 21 |
| Village | 18 (+ 2 par les maisons renforcées) |
| Aberration | 4 |
| Fou | 3 |
| Skinwalker | 1 |
| Amoureux | 1 |

Imprévus joués : 16 Annuler, 14 rechargements, 12 sorties, 8 changements d'options, 5 morts par Manip,
4 retours, 4 échanges de places, 2 changements de carte. 14 parties n'en ont eu aucun.

Durée : 1 à 8 tours, 3 le plus souvent. Les votes au hasard tuent vite : ces parties sont plus courtes que de
vraies parties, et les fins de partie longues (peu de joueurs, beaucoup de pouvoirs déjà utilisés) sont donc
moins couvertes.

**Faux positifs examinés et écartés.**
- Des décisions sans aucun choix (Voyante enchantée, Conquistador sans balle, Loup succube qui a déjà un
  compagnon, Sourcier qui reçoit seulement une info, cartes fantômes) : c'est voulu, l'oracle lit le message et
  passe.
- Un Skinwalker « mort pendant sa décision » : le contrôle était fait après son geste ; refait avant, plus rien.
- Un tag « immunisé » encore présent la nuit après le vote : il expire à l'aube, c'est voulu.

**Ce que la série ne couvre pas.** Le hasard ne joue pas comme une table : pas de stratégie, pas de bluff, des
votes sans logique. Les victoires ci-dessus ne disent donc rien de l'équilibrage. L'interface (écrans, minuteurs,
pages) n'est pas jouée : seulement le moteur.

## Synthèse de la septième série
- **Aucun problème** sur 50 parties complètes, dont 36 avec des imprévus du meneur.
- Les séries à la main restent utiles pour l'interface et les situations de table ; ce simulateur couvre ce
  qu'elles ne peuvent pas : des milliers de combinaisons de rôles, d'événements et de gestes.

## Suites données à la septième série (14/12)

- **Le simulateur fait maintenant partie des tests** : `src/moteur/simulation.test.ts`, lancé par `npm test`
  (50 parties, quelques dizaines de millisecondes). Rejouer une partie : `PARTIE=17 npx tsx --test
  src/moteur/simulation.test.ts` ; en lancer plus : `NB=2000 DEBUT=100 …`.
- **Il sait échouer** : un invariant volontairement faussé (« un seul maire » changé en « aucun maire ») a fait
  échouer 1 613 contrôles.
- **Il a trouvé un vrai bug, à 2 000 parties** (partie 1702 : tuer le maire, en élire un autre, ramener
  l'ancien) : **deux maires**. Un mort garde son écharpe ; ramené, il la retrouvait. ✅ Corrigé : un revenant
  rend l'écharpe s'il y a déjà un maire vivant (ligne au journal), et la garde sinon. Un test le garde.
- Il a aussi trouvé une erreur dans le simulateur lui-même (échanger un joueur avec lui-même, ce que Manip ne
  propose pas) : corrigée.
- Après correction : 2 000 parties (100 à 2 099), puis 20 000 autres (3 000 à 22 999), sans aucun manquement.

---

## Suites données aux parties restées ouvertes (14/12)

- **Partie 31** ✅ : la partie terminée reste enregistrée jusqu'à « Nouvelle partie » (ou au lancement
  d'une autre depuis Préparer). Après un rechargement, l'écran de fin revient avec le journal, le récap PDF et « Annuler »
  (vérifié dans le navigateur : rechargée, la partie finie s'affiche ; « Nouvelle partie » efface bien la sauvegarde).
- **Partie 33** : laissée de côté tant que les photos ne servent pas (enregistrement des réglages qui échoue sans
  rien dire quand le stockage est plein).
