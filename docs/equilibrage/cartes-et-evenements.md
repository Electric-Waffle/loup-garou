# Paqari — équilibrage des cartes et des événements

*Analyse du 9 décembre 2026, faite avec le skill `analyse-equilibrage-jeux`. Version en ligne (commentable) : [Paqari — cartes et événements](https://claude.ai/artifact/ChuXahoLo5ms8YqzUaLsoe).*

Sur les 38 cartes, quatre sont nettement trop fortes (Loup-démon, Skinwalker, Aberration, Loup salamandre). Trois jouent contre leur propre camp (Ancien, Marchand, Cupidon), et deux ne pèsent presque rien (Fêtard, Conquistador). Les 32 événements sont sains en moyenne, mais cinq changent l'issue de 6 à 16 points selon le camp du maire. Comme l'oracle voit toutes les cartes, ce sont des leviers à manier en connaissance de cause plutôt que des défauts.

Ce document part du principe que **l'oracle compose lui-même la table** : il choisit les cartes et peut attribuer un rôle précis à un joueur. Il ne juge donc pas la distribution au hasard, il juge les cartes et les événements.

**Statut des chiffres** : **[Calculé]** = mesuré par simulation (code dans [`simulations/`](simulations/)) ; **[Estimé]** = raisonnement ou calcul à la main ; **[Sourcé]** = lu dans le code du moteur.

## Méthode

On mesure chaque carte par l'écart de victoires du village quand elle remplace un Villageois (ou un Loup-Garou). Cet écart est mesuré dans deux tables, car la valeur d'une carte dépend du reste de la table.

- **Table A, « sans pouvoir »** : 10 joueurs, 2 Loups-Garous, 8 Villageois. Le village gagne 45 % des parties.
- **Table B, « classique »** : 10 joueurs, 3 Loups-Garous, Voyante, Sorcière, Salvateur, Chasseur, 3 Villageois. Le village gagne 65 % des parties. C'est la table la plus proche de ce que compose un oracle.
- 20 000 parties par mesure, soit un intervalle de confiance d'environ ± 0,7 point **[Calculé]**.
- **Lire les écarts.** +10 pts signifie que la carte fait gagner le village 10 parties de plus sur 100. À 10 joueurs, un Loup-Garou de plus coûte au village 20 à 28 points.

Chaque **événement** est imposé au jour 1, puis au jour 3, dans la table B, et comparé au Soleil imposé le même jour. Le résultat est aussi séparé selon le camp du maire ce jour-là. L'oracle connaît ce camp : c'est l'information dont il a besoin pour décider.

**Limites.**

- Les bots ne débattent pas. Un paramètre résume la déduction du village, et les loups ne mentent pas.
- Les cartes qui agissent par la parole ou le vote ont été jugées par raisonnement **[Estimé]** : Arlequin, Stratège, Hurleur, Sourcier, Loup savant, Loup hypnotiseur, et le pouvoir de maire des Parleurs.
- Les 11 événements qui entravent la parole reposent sur une hypothèse : ce jour-là, l'avantage de déduction du village est divisé par deux. Ce sont les fêtes, le bâillon, le masque, le bâton, le carnaval, l'éclipse et l'urgence.
- Les niveaux absolus favorisent sans doute le village, car la Voyante y est crue 9 fois sur 10. Les écarts entre variantes sont plus solides que les niveaux.

## Cartes du village

Les rôles d'information et de protection sont justes. L'Ancien et le Marchand jouent contre leur propre camp, et le Fêtard ne pèse presque rien.

| Carte | A | B | Verdict | Mécanisme |
| --- | --- | --- | --- | --- |
| Voyante | +25,5 | +25,3 | Forte, pilier | Elle a une vision sûre par nuit, et tout s'organise autour d'elle. Elle vaut environ un loup de moins. |
| Sorcière | −3,6 | +16,7 | Juste, situationnelle | Sans Voyante, sa potion de mort n'a pas de cible sûre, et un sauvetage ne change pas la parité. Avec une Voyante, elle est très forte. |
| Chasseur | −3,0 | +12,5 | Juste, situationnel | Même logique : son tir ne vaut que s'il sait qui viser. |
| Salvateur | −2,0 | +8,4 | Juste | Il vaut ce que vaut la Voyante qu'il protège. |
| Bâtisseur | +15,0 | +12,4 | Fort | Il donne au village une seconde façon de gagner, sans bruit. À 8-10 joueurs, son chantier aboutit souvent vers le tour 3 ou 4. |
| Pleureuse | +5,6 | +3,3 | Juste | Elle pose une malédiction permanente par nuit. Maudire les loups peut empêcher la meute de manger. |
| Paysan | −3,9 | +2,3 | Juste, faible | Dévoré, il blesse le loup qui l'a mordu : utile, mais rare. Voté, il assomme deux joueurs au hasard, parfois des alliés. |
| Fêtard | −1,0 | +0,5 | **Trop faible** | Il n'agit que si un loup est éliminé après avoir voté contre lui, et pour une seule nuit. Une fête de 2 nuits n'y change presque rien (+1,9). |
| Conquistador | 0,0 | +0,7 | Faible dans le modèle | Il n'a qu'une balle, tirée seulement sur un loup démasqué. Sa prise d'otage n'est pas simulée : à confirmer en vraie partie. |
| Ancien | −4,8 | −5,6 | **Joue contre son camp** | Sa seconde vie ne change pas la parité. Si le village le vote, tous les villageois perdent leurs pouvoirs pour le reste de la partie. Sans cette catastrophe : +1,3 en table B. |
| Marchand | −8,9 | −1,9 | **Joue contre son camp** | Les loups le dévorent souvent, et ses fèves passent alors à un loup, qui peut racheter son propre vote. Si les fèves disparaissent à sa mort : +5,8 et +4,6. |
| Cupidon | −12,3 | −5,9 | **Joue contre son camp** | Le lien tue en chaîne, et les amoureux peuvent gagner à la place du village (3,6 % des parties en table B). C'est une carte de chaos plus qu'une carte du village. |
| Sourcier | — | — | Juste **[Estimé]** | Une réponse toutes les 2 nuits réduit les suspects à 2 joueurs. Voter parmi eux touche un ennemi 56 à 60 % du temps, contre 22 à 33 % à l'aveugle **[Calculé, énumération exacte]**. Il vaut environ un tiers de Voyante. |
| Hurleur | — | — | Juste, faible **[Estimé]** | Il donne une information publique quand une carte le vise. Elle sert surtout à repérer l'activité de nuit, sans nom. |
| Stratège | — | — | Faible **[Estimé]** | Savoir si un loup a voté comme lui ne désigne personne : l'information se recoupe lentement. |
| Arlequin | — | — | Situationnel, à double tranchant **[Estimé]** | Il lie deux joueurs une nuit sur deux. Un lien posé sur la Voyante ou le Salvateur gêne d'abord le village, qui a plus de cartes qui jouent seules que les loups. |

A = table sans pouvoir, B = table classique ; écarts en points de victoire du village **[Calculé sauf mention]**. Jeu comparable pour une valeur qui dépend du contexte : *Slay the Spire*, où une carte vaut ce qu'elle apporte au deck dans lequel elle entre.

## Hybrides et loups

Deux loups sont trop forts : le Loup-démon et le Loup salamandre. À l'inverse, les hybrides distribués directement comme loups sont plus faibles qu'un Loup-Garou.

**Hybrides du village.** Ils choisissent leur camp ; le modèle les envoie chez les loups une fois sur deux.

| Carte | A | B | Verdict | Mécanisme |
| --- | --- | --- | --- | --- |
| Fée | −8,1 | −14,9 | À compter comme un demi-loup | Devenue Alux, elle enchante le rôle clé du village (la Voyante, si les loups la connaissent). |
| Prêtre | −8,1 | −12,5 | Demi-loup | Une fois sur deux, c'est un loup caché de plus, que même la meute ne connaît pas. |
| Beau Parleur | −10,6 | −11,5 | Demi-loup (sans compter son pouvoir de maire) | Comme le Prêtre, avec deux vies. Maire, il voit la carte de chaque accusé : très fort pour le camp qu'il a choisi **[Estimé]**. |
| Rat | −4,0 | −3,2 | Juste | Dévoré, il choisit : la peste chez les loups, ou rejoindre la meute. Il est plus équilibré que les trois autres, car il ne choisit qu'au moment où il est mordu. |

Ces valeurs ne sont pas un défaut : un hybride est par nature un demi-allié. Mais l'oracle doit les compter comme tels (voir les équivalents-loups).

**Cartes du camp des loups** (elles remplacent un Loup-Garou)

| Carte | A | B | Verdict | Mécanisme |
| --- | --- | --- | --- | --- |
| Loup-démon | −31,9 | −32,6 | **Trop fort** | Voté, il change un villageois en loup : la meilleure décision du village ne réduit pas la meute. Il vaut environ 1,3 loup. Avec la possession seulement s'il tombe avant le tour 3 : −10,7 et −13,7. |
| Loup salamandre | −22,5 | −15,6 | **Trop fort** | Chaque nuit, il rend un loup ignifugé, lui-même compris. Quand le village vote ce loup, le jour est perdu, et un vote perdu pèse lourd à cause de la parité. Une nuit sur deux : −10,8 et −7,6. S'il ne peut pas se protéger lui-même : −12,3 et −8,0. |
| Loup barbare | −13,0 | −6,4 | Fort sans information, juste sinon | Il mord en plus après chaque élimination d'un innocent. Sans Voyante, le village se trompe souvent : il mord donc souvent. |
| Loup voyante | −0,6 | −6,1 | Juste | Il repère les rôles du village pour la meute. Le Salvateur le contre : le village passe de 54 % à 59 % de victoires (voir les distributions). |
| Loup vampire | 0,0 | −5,0 | Juste | Il neutralise poison, tir et peste. Il ne vaut que si ces cartes sont en face. |
| Loup amoureux, Loup succube | +1,1 | +0,3 à +1,6 | Un peu faibles pour les loups | Le lien peut emporter le loup par chagrin. Leur vrai effet est le risque de victoire des amoureux à petite table. |
| Alux, Rat-garou, Prêtre impur, Faux Parleur (distribués tels quels) | +14,6 à +16,3 | +2,6 à +5,5 | **Plus faibles qu'un Loup-Garou** | Sans vrai loup vivant, ils meurent à l'aube, et certains ne se réveillent pas avec la meute. Chacun vaut de 0,4 à 0,9 loup selon la table. |
| Loup savant | — | — | Faible **[Estimé]** | Il connaît 3 cartes absentes et peut bluffer. Il n'est utile que si l'oracle active des cartes qu'il ne distribue pas. |
| Loup hypnotiseur | — | — | Fort à petite table **[Estimé]** | Il contrôle deux votes dans la partie. À 8 joueurs, un vote déplace souvent le résultat. La Caravane de lamas lui rend ses médaillons. |

Jeu comparable pour le Loup-démon : *Legends of Runeterra*, qui affaiblit la condition d'une carte trop puissante plutôt que son effet. La limite « avant le tour 3 » suit la même idée.

## Solitaires

Le Skinwalker et l'Aberration sont trop forts : chacun gagne seul plus d'une partie sur quatre à 10 joueurs, alors qu'une « part » à 10 serait de 10 %. Le Fou est juste.

| Carte | A | B | Victoires seul (B) | Verdict | Correctif mesuré |
| --- | --- | --- | --- | --- | --- |
| Skinwalker | −23,3 | −33,8 | 26,4 % | **Trop fort** | Loup Blanc (une nuit sur deux, gagne seulement s'il est le dernier survivant) : −10,8 et −16,3 ; victoires 26,4 % → 6,7 % |
| Aberration | −16,9 | −29,9 | 33,4 % | **Trop forte** | Une nuit sur deux : −10,1 et −19,0 ; victoires 33,4 % → 14,0 % |
| Fou | −4,2 | −11,4 | 6,1 % | Juste | Aucun correctif nécessaire. Il coûte au village surtout parce qu'il attire des votes. |

**Mécanismes.**

- *Skinwalker.* Dès la nuit 2, il tue chaque nuit, comme un second tueur. Après son premier meurtre, la Voyante ne le voit plus. Et tant qu'il vit, la victoire du village lui revient. Le village doit donc trouver tous les loups **et** le Skinwalker. Réduire seulement ses meurtres à une nuit sur deux ne change presque rien : c'est le vol de victoire qui pèse.
- *Aberration.* Tant qu'elle vit, aucun autre camp ne peut gagner. La Voyante qui la regarde meurt. Chaque nuit, elle met un joueur hors jeu en l'horrifiant.
- *Jeu comparable.* *Cosmic Encounter* montre qu'un pouvoir « cassé » est acceptable quand la menace est lisible et que la table peut se liguer contre lui. Ici, les deux sont cachés. Le Loup Blanc de *Thiercelieux* (hors corpus) montre un tueur solitaire dont on débat, sans qu'il vole la partie.

## Événements

En moyenne, aucun événement ne casse l'équilibre. Ceux où le maire désigne quelqu'un, ou risque de mourir, déplacent l'issue de 6 à 16 points selon son camp. La Coupe de kakaw est le seul vraiment dangereux.

Valeurs : écart de victoire du village par rapport au Soleil le même jour, table classique, 20 000 parties par mesure **[Calculé]**. « J1 / J3 » = événement tiré au jour 1 ou au jour 3.

**Les leviers du maire.** L'effet dépend du camp du maire, que l'oracle connaît.

| Événement | Moyenne J1 / J3 | Maire villageois J1 / J3 | Maire loup J1 / J3 | À retenir |
| --- | --- | --- | --- | --- |
| Coupe de kakaw | −6,0 / −10,0 | −10,4 / −15,7 | +5,1 / +2,5 | **Le plus dangereux.** Les amoureux gagnent 4,2 % des parties au jour 1 et 11,7 % au jour 3, parce qu'il reste moins de vivants. Le lien emporte aussi des rôles clés en chaîne. |
| Jugement d'Inti | −1,8 / −1,6 | −6,7 / −7,7 | +10,9 / +15,9 | Il tue le maire si aucun loup n'est éliminé : un très bon levier pour aider le village quand le maire est un loup. |
| Jeu de balle Pok-ta-pok | −2,4 / −1,7 | −7,3 / −7,3 | +9,7 / +13,8 | Le maire meurt 3 fois sur 5 : même lecture que le Jugement d'Inti. |
| Vol du condor | −1,3 / −2,7 | +0,7 / +1,3 | −6,4 / −14,0 | Un maire loup donne 2 voix d'avance contre un innocent. |
| Asile du temple | −1,3 / −2,2 | −0,3 / −1,1 | −3,7 / −6,4 | Un maire loup met un loup à l'abri du vote. |
| Souffle de Supay | −0,4 / +0,4 | +1,8 / +1,4 | −6,0 / −1,9 | Le maire choisit qui meurt : un maire loup s'en sert pour tuer un rôle clé, surtout tôt. |

**Toujours favorable au village**

| Événement | Moyenne J1 / J3 | À retenir |
| --- | --- | --- |
| Caravane de lamas | +6,8 / +6,0 | Elle rend ses deux potions à la Sorcière : c'est presque une seconde Sorcière. Elle rend aussi ses médaillons au Loup hypnotiseur (non mesuré). |

**Ceux qui remplacent la déduction par le hasard** (d'autant plus lourds que la partie avance)

| Événement | Moyenne J1 / J3 | À retenir |
| --- | --- | --- |
| Pantomime | −3,6 / −6,5 | Un seul votant est tiré au hasard : si c'est un loup, il élimine un innocent. |
| Jeux de Hun Came | −2,9 / −5,4 | Un perdant est tiré au hasard, et l'oracle perd une fois sur (vivants + 1). L'apocalypse retire alors tous les pouvoirs pour le reste de la partie. |
| Khipu maudit | −2,2 / −4,2 | Une récitation ratée annule le vote. Le modèle suppose une réussite sur deux **[Estimé]**. |
| Braise de Kinich Ahau | −1,5 / −3,6 | Comme les Jeux, avec une chance que la braise n'explose pas. |
| Paix de Pachamama | −1,5 / −3,2 | Le village peut ne pas voter : chaque jour sans élimination profite aux loups, à cause de la parité. |
| Balance de Pachacámac | −3,0 / −0,3 | Tôt, le village se trompe souvent, et ses cartes s'éteignent la nuit suivante. Plus tard, l'effet s'équilibre. |

**Les 11 animations de parole** coûtent chacune −0,8 / −1,1 point. Ce sont la Colère de Supay, l'Éclipse, Inti Raymi, le Bâton de Viracocha, le Masque de jade, les cinq fêtes et le Grondement d'Illapa. La mesure suppose que la déduction est divisée par deux ce jour-là. Gêner la parole aide toujours un peu les loups, car c'est la parole qui les démasque. Deux d'entre elles deviennent des armes si le maire est un loup **[Estimé]** :

- l'Éclipse, où seul le maire voit ;
- la Colère de Supay, où le maire choisit qui se tait.

**Neutres** (moins de 2 points dans tous les cas) : Inti rayonne, Course d'Inti, Voix d'outre-tombe, Passation, Bénédiction de Pachamama, Lumière de Mama Killa, Chasse du puma, Jeu de balle de Xibalba.

**Quand les éviter (pour l'oracle).**

- **Coupe de kakaw** : éviter quand des amoureux existent déjà, quand il reste 7 vivants ou moins, ou quand le maire est la Voyante ou un autre rôle clé.
- **Vol du condor, Asile du temple, Souffle de Supay, Colère de Supay, Éclipse** : éviter quand le maire est un loup, sauf pour aider des loups en difficulté.
- **Jugement d'Inti, Pok-ta-pok** : à garder pour aider le camp qui perd. Ils aident le village quand le maire est un loup, et les loups quand le maire est villageois.
- **Pantomime, Jeux de Hun Came, Khipu, Braise** : de préférence en début de partie, ou quand le village mène. À éviter dans les deux derniers jours d'une partie serrée.
- **Caravane de lamas** : éviter quand le village mène déjà et que la Sorcière est vivante.

Jeu comparable : *Spirit Island*, où chaque cran de difficulté est documenté pour qu'on règle la partie en connaissance de cause. Ces tableaux jouent le même rôle pour l'oracle.

## Pour la page Oracle : distributions à éviter

Ces tables concrètes sortent nettement de la zone où chaque camp garde sa chance. Le tableau est repris dans la page Oracle de l'application (`src/ui/Oracle.tsx`).

| Table testée | Issues **[Calculé, 20 000 parties]** | Problème |
| --- | --- | --- |
| 8 joueurs : Cupidon + Loup amoureux, 1 Loup-Garou, Voyante, Sorcière, 3 Villageois | amoureux 29 %, village 53 %, loups 18 % | Les amoureux gagnent souvent dès la première aube. |
| 12 joueurs : Cupidon + Loup amoureux + Loup succube, 1 Loup-Garou, Voyante, Sorcière, Salvateur, 5 Villageois | amoureux 24 %, village 58 %, loups 17 % | Trois cartes de lien, c'est trop, même à 12. |
| 10 joueurs : Skinwalker + Aberration, 2 Loups-Garous, 4 rôles classiques, 2 Villageois | Skinwalker 27 %, village 27 %, Aberration 26 %, loups 20 % | Deux solitaires se partagent la partie. |
| 12 joueurs : Loup vampire + Loup-démon + Loup salamandre, 4 rôles classiques, Ancien, 4 Villageois | loups 76 % | Trois loups spéciaux lourds : trop dur pour le village. |
| 10 joueurs : Fée + Prêtre + Beau Parleur, 2 Loups-Garous, Voyante, 4 Villageois | loups 64 % | Trois hybrides valent environ un loup et demi de plus. |
| 10 joueurs : Pleureuse + Fée + Paysan, 3 Loups-Garous, Voyante, 3 Villageois | loups 68 % | La Fée passe souvent chez les loups : la table « qui bloque » bloque surtout le village. |
| 12 joueurs sans Voyante : 3 Loups-Garous, Sorcière, Salvateur, Chasseur, Ancien, Fêtard, Paysan, Marchand, 2 Villageois | loups 60 % | Sans information, les protections ne servent presque à rien. |
| 8 joueurs : Loup-démon + 1 Loup-Garou, Ancien, 4 rôles classiques, 1 Villageois | loups 59 % | Voter le Démon crée un loup ; voter l'Ancien éteint tous les pouvoirs du village. |
| 10 joueurs : Loup voyante + 2 Loups-Garous, Voyante, Sorcière, Chasseur, 4 Villageois (sans Salvateur) | village 54 % (59 % avec Salvateur) | Le Loup voyante trouve la Voyante ; le Salvateur est son contre. |
| 8 joueurs : Bâtisseur, 2 Loups-Garous, Voyante, Sorcière, 3 Villageois | village 80 % | Trop facile : ajouter un loup ou retirer le Bâtisseur. |
| 8 joueurs : 1 Loup-Garou, Voyante, Sorcière, Salvateur, 4 Villageois | village 91 % | Trop facile : un seul loup face à la Voyante. |
| Que des hybrides à la place des loups (ex. 8 joueurs : Alux + Rat-garou, Voyante, Sorcière, 4 Villageois) | village 100 % dès la première aube **[Sourcé : `victoire.ts`, `aube.ts`]** | Sans vrai loup vivant, la meute ne compte pas et les hybrides des loups meurent à l'aube (sauf en mode « frères de meute »). |

Table témoin : à 8 joueurs, le Fou avec 2 Loups-Garous, la Voyante, la Sorcière et 3 Villageois donne village 54 %, loups 38 %, Fou 8 %. C'est correct : le Fou ne déséquilibre pas.

**Règles à retenir pour composer**

> [!WARNING]
> **Attention, oracle : ces distributions posent problème**
>
> - **Cupidon avec le Loup amoureux ou le Loup succube sous 10 joueurs** : les amoureux gagnent souvent à la première aube. Une seule carte de lien sous 10 joueurs, deux au plus au-delà.
> - **Deux solitaires ensemble** (Skinwalker, Aberration, Fou) : ils se partagent la victoire. Un seul solitaire par partie, et seulement à partir de 10 joueurs pour le Skinwalker et l'Aberration.
> - **Plusieurs loups spéciaux lourds** (Loup-démon, Loup salamandre, Loup vampire) : chacun vaut plus qu'un Loup-Garou. Au plus un, ou retirer un loup.
> - **Trois hybrides ou plus** (Fée, Prêtre, Beau Parleur, Rat) : comptez chacun comme un demi-loup.
> - **Une partie sans Voyante** : retirez un loup, ou ajoutez le Sourcier.
> - **Le Loup voyante sans Salvateur** : la Voyante tombe vite.
> - **Le Loup-démon avec l'Ancien** : deux pièges pour le même vote du village.
> - **Un seul loup face à la Voyante**, ou **le Bâtisseur à 8 joueurs avec 2 loups** : trop facile pour le village.
> - **Que des hybrides du côté des loups** (Alux, Rat-garou, Prêtre impur, Faux Parleur) : sans vrai loup, le village gagne à la première aube. Gardez toujours au moins un vrai loup.

## Pour la page Oracle : nombre de loups recommandé

Partez du tableau selon le nombre de joueurs et la richesse des pouvoirs du village, puis ajustez avec les équivalents-loups des cartes spéciales.

**Étape 1 — le nombre de base.** Le tableau donne le nombre de Loups-Garous qui place le village au plus près de 50 % de victoires ; sa chance de victoire est entre parenthèses **[Calculé, 5 000 parties par case]**.

| Joueurs | Léger (Voyante, Sorcière) | Classique (+ Salvateur, Chasseur) | Classique, village méfiant | Riche (+ Bâtisseur, Pleureuse, Paysan) |
| --- | --- | --- | --- | --- |
| 6 | 2 (50 %) | 2 (73 %) | 2 (65 %) | — |
| 7 | 2 (62 %) | 3 (36 %) | 3 (31 %) | — |
| 8 | 2 (65 %) | 3 (51 %) | 3 (45 %) | 1 (98 %), table trop petite |
| 9 | 3 (41 %) | 3 (59 %) | 3 (53 %) | 2 (91 %), table trop petite |
| 10 | 3 (49 %) | 3 (65 %) | 3 (59 %) | 3 (79 %) |
| 11 | 3 (52 %) | 4 (43 %) | 3 (61 %) | 4 (60 %) |
| 12 | 3 (59 %) | 4 (49 %) | 4 (43 %) | 5 (36 %) |
| 13 | 3 (62 %) | 4 (52 %) | 4 (45 %) | 5 (45 %) |
| 14 | 4 (46 %) | 4 (58 %) | 4 (49 %) | 5 (53 %) |
| 15 | 4 (46 %) | 4 (60 %) | 4 (49 %) | 5 (57 %) |
| 16 | 4 (53 %) | 5 (44 %) | 4 (55 %) | 5 (62 %) |

Lecture :

- **Village méfiant** : un village qui ne croit la Voyante qu'une fois sur deux et déduit moins bien. Si tes joueurs se méfient beaucoup, prends cette colonne.
- **Loups et mensonge** : le modèle ne fait pas mentir les loups. En vraie partie, ils sont sans doute un peu plus forts. En cas de doute, prends la case qui donne au village entre 55 et 65 %.
- **Parité** : à nombre de loups égal, une table impaire est plus dure pour le village qu'une table paire. Sur une table sans pouvoir avec 2 loups, le village gagne 14 % à 7 joueurs contre 36 % à 8 **[Calculé]**. Le dernier vote se joue à un joueur près.
- **Colonne « Riche »** : elle est limitée par le nombre de places. Avec 7 pouvoirs à 8 ou 9 joueurs, il ne reste presque plus de place pour les loups : c'est trop de pouvoirs pour une petite table.

**Étape 2 — les équivalents-loups.** À 10 joueurs, un Loup-Garou de plus coûte au village de 20 à 28 points. On divise donc la valeur de chaque carte (table classique) par 25 **[Calculé, arrondi]**.

Additionnez les équivalents des cartes spéciales de la table. Chaque fois que le total dépasse +1, retirez un loup. Chaque fois qu'il passe sous −1, ajoutez-en un.

| Effet | Cartes (équivalent en loups) |
| --- | --- |
| Comptent comme des loups en plus | Skinwalker (+1,3), Loup-démon (+1,3), Aberration (+1,2), Loup salamandre (+0,6), Fée (+0,6), Prêtre (+0,5), Beau Parleur (+0,5), Fou (+0,5), Loup barbare (+0,3), Loup voyante (+0,25), Cupidon (+0,25), Ancien (+0,2), Loup vampire (+0,2), Rat (+0,1) |
| Neutres | Marchand, Fêtard, Conquistador, Paysan, Loup amoureux, Loup succube, Hurleur, Stratège, Loup savant |
| Comptent comme des loups en moins | Voyante (−1), Sorcière (−0,7), Chasseur (−0,5), Bâtisseur (−0,5), Salvateur (−0,35), Sourcier (−0,3 **[Estimé]**), Pleureuse (−0,15) |
| Un loup distribué sous forme d'hybride (Alux, Rat-garou, Prêtre impur, Faux Parleur) | compte pour 0,8 loup environ |

**Exemple.** 12 joueurs avec Voyante, Sorcière, Salvateur et Chasseur : la base est de 4 loups. On ajoute Loup-démon et Cupidon (+1,3 + 0,25 = +1,55), donc on passe à 3 loups, dont le Loup-démon.

Précision à connaître : additionner des valeurs ne tient pas compte des interactions. Sur 296 tables testées, la prédiction par addition se trompait de 12,5 points en médiane **[Calculé]**. C'est un guide pour ne pas composer une table absurde, pas une balance de précision. Le tableau de l'étape 1, lui, est simulé directement.

## Correctifs proposés

Tous les correctifs ci-dessous ont été mesurés, sauf mention. Chacun touche une seule règle de la carte.

| Carte | Correctif | Valeur avant → après (table A ; table B) |
| --- | --- | --- |
| Loup-démon | Possession seulement s'il est voté avant le tour 3 | −31,9 → −10,7 ; −32,6 → −13,7 |
| Loup salamandre | Une nuit sur deux | −22,5 → −10,8 ; −15,6 → −7,6 |
| Loup salamandre (variante) | Ne peut pas se rendre ignifuge lui-même | −22,5 → −12,3 ; −15,6 → −8,0 |
| Skinwalker | Loup Blanc : une nuit sur deux, gagne seulement s'il est le dernier survivant | −23,3 → −10,8 ; −33,8 → −16,3 ; victoires 26 % → 7 % |
| Aberration | Horrifie une nuit sur deux | −16,9 → −10,1 ; −29,9 → −19,0 ; victoires 33 % → 14 % |
| Ancien | Plus de catastrophe quand il est voté (ou une catastrophe limitée à une nuit, non mesurée) | −4,8 → −4,8 ; −5,6 → +1,3 |
| Marchand | Ses fèves disparaissent s'il est dévoré | −8,9 → +5,8 ; −1,9 → +4,6 |
| Cupidon (et Coupe de kakaw) | Les amoureux gagnent seulement s'ils sont les derniers survivants | −12,3 → −10,4 ; −5,9 → −3,7 ; amoureux 3,6 % → 0,8 % |
| Fêtard | Une fête de 2 nuits **ne suffit pas** (−1,0 → −2,0 ; +0,5 → +1,9). À tester : il apprend en plus si un loup a voté comme lui, comme le Stratège. | non mesuré |
| Conquistador | Rien pour l'instant : sa prise d'otage n'est pas simulée ; à observer en vraie partie | — |

## To-do list

- [x] **[Impact fort · Effort faible]** Ajouter dans la page Oracle le tableau des distributions à éviter.
  *Critère* : sur les 10 prochaines parties, aucune ne se termine à la première aube, et chaque camp gagne au moins 3 fois.
- [ ] **[Impact fort · Effort faible]** Ajouter dans la page Oracle le tableau du nombre de loups.
- [ ] **[Impact fort · Effort faible]** Loup-démon : possession seulement avant le tour 3.
  *Critère* : valeur entre −15 et −5 points dans les deux tables (mesuré : −10,7 et −13,7).
- [ ] **[Impact fort · Effort faible]** Skinwalker en Loup Blanc et Aberration une nuit sur deux.
  *Critère* : chacun gagne seul entre 5 et 15 % des parties où il est présent (mesuré : 7 % et 14 %).
- [ ] **[Impact moyen · Effort faible]** Loup salamandre : une nuit sur deux, ou pas sur lui-même.
  *Critère* : valeur entre −12 et −5 points en table classique (mesuré : −7,6 ou −8,0).
- [ ] **[Impact moyen · Effort faible]** Marchand : fèves perdues s'il est dévoré.
  *Critère* : valeur positive dans les deux tables (mesuré : +5,8 et +4,6).
- [ ] **[Impact moyen · Effort faible]** Ancien : catastrophe supprimée ou limitée à une nuit.
  *Critère* : valeur ≥ 0 en table classique (mesuré sans catastrophe : +1,3).
- [ ] **[Impact moyen · Effort faible]** Amoureux gagnants seulement s'ils sont les derniers survivants ; sinon, ne pas tirer la Coupe de kakaw s'il reste 7 vivants ou moins.
  *Critère* : la Coupe au jour 3 coûte moins de 5 points au village (mesuré aujourd'hui : −10).
- [ ] **[Impact moyen · Effort moyen]** Dans l'écran d'événement, afficher à l'oracle un rappel quand le maire est un loup et que l'événement tiré est l'un des leviers du maire.
  *Critère* : le rappel apparaît pour les 7 événements concernés (Vol du condor, Asile du temple, Souffle de Supay, Colère de Supay, Éclipse, Jugement d'Inti, Pok-ta-pok).
- [ ] **[Impact faible · Effort faible]** Fêtard : tester un gain d'information plutôt qu'une protection plus longue.
  *Critère* : valeur ≥ +3 points en table classique.
- [ ] **[Impact moyen · Effort moyen]** Noter les résultats des vraies parties (cartes, événements, vainqueur) pour recaler le tableau du nombre de loups.
  *Critère* : après 30 parties, si un camp gagne plus de 65 % des parties jouées avec les recommandations, décaler le tableau d'un loup.
