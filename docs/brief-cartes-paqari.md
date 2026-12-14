# Brief : les cartes illustrées de Paqari

> Message de contexte pour la conversation qui pilote ComfyUI Desktop (MCP), avec un LoRA « codex mésoaméricain »
> et un LoRA « mangaka, illustration de carte ».

## 0. Ta mission

Générer les illustrations des cartes de **Paqari**, mon jeu de Loup-Garou, en restant au plus près de la vision
décrite ici.

**Avant toute génération :**

1. **Regarde les 30 images de référence** : `C:\Users\Sylvain\Desktop\projet_claude\loup-garou\docs\pictures\`.
   Elles ont été faites avec l'IA générative de Google. Leurs métadonnées ne contiennent aucun prompt. Si tu ne
   peux pas les lire, demande-moi de les joindre.
2. **Inspecte mes deux LoRA** : noms de fichiers, modèle de base compatible, mots déclencheurs, poids conseillés
   (métadonnées, notes). N'invente aucun mot déclencheur : si tu ne le trouves pas, demande-le-moi.
3. **Fais des essais de style avant la série** (section 9) et attends ma validation.

**Le statut de ces images : des prototypes.** Ce sont des **premiers jets** faits avec Nano Banana. **Inspire-t'en
fortement**, mais ce ne sont pas des modèles à recopier : **tu as la liberté de changer des détails, tant que l'essence
de la carte reste.** Améliore ce qui est maladroit, anachronique sans raison ou peu lisible.

| L'essence : à conserver | Les détails : libres |
| --- | --- |
| la grammaire du camp (composition de face, yeux ouverts ou fermés, famille de fond) | le trait, le rendu, la lumière, les textures |
| la base commune (même visage au village, même tête chez les loups) | le dessin exact des parures : tresses, plumes, motifs, bijoux |
| l'**idée** de chaque rôle et son accessoire signature (ce qui le fait reconnaître) | la forme, la matière, la taille et le placement de cet accessoire |
| les clins d'œil voulus, qui doivent rester **compréhensibles** | la façon de les traduire dans le style mésoaméricain et andin |
| les paires en miroir et le secret des hybrides | les éléments secondaires du décor |

La règle pour trancher : **« reconnaît-on toujours la carte, son rôle et son clin d'œil au premier regard ? »** Si
oui, le changement est permis ; dis-moi simplement ce que tu as changé. Si l'idée même d'une carte change,
demande-moi d'abord.

Dans ce document, **« Prototype »** = ce que montre mon image actuelle, la source d'inspiration. **« Proposition »** =
une idée d'enrichissement que tu peux essayer ; montre-moi le résultat. **« Décision »** = tranché, à respecter.

---

## 1. L'essence du jeu

**Paqari** veut dire « l'aube » en quechua : le moment où le village découvre qui la nuit a emporté.

Au temps de l'Empire inca, un village des Andes s'endort au pied des montagnes. Quand **Inti** (le Soleil)
disparaît et que **Mama Killa** (la Lune) se lève, des loups-garous sortent de l'ombre. Ils se cachent le jour parmi
les villageois et en dévorent un chaque nuit. **Supay** règne sur le monde d'en bas.

Un jeu de déduction, de bluff et de trahison, joué autour d'une table. Un meneur, **l'oracle**, connaît toutes les
cartes et guide la partie avec une application sur son téléphone.

- **La nuit** : tout le monde ferme les yeux. L'oracle appelle les cartes une par une ; chacune ouvre les yeux, agit
  en silence, se rendort.
- **L'aube** : on annonce les morts et on révèle leur carte.
- **Le jour** : un maire, un événement, un débat, puis un vote qui élimine un joueur.

**Les camps :**

| Camp | But | Ton visuel |
| --- | --- | --- |
| **Village** | éliminer tous les loups | calme, recueilli, endormi |
| **Loups** | devenir aussi nombreux que les autres | éveillés, ils vous regardent |
| **Fou** | gagner seul si les loups gagnent | dérangé, jubilant |
| **Skinwalker** | voler la peau des morts et gagner à la place du village | vide, faux, glaçant |
| **Aberration** | terrifier tout le monde | hors du monde : casse toutes les règles visuelles |

**Deux notions à connaître avant de dessiner :**

- **Cartes partagées** : Pleureuse, Fêtard, Marchand et Bâtisseur partagent **une seule carte**. À leur mort, le
  village apprend seulement « un villageois est mort ». C'est mon image `citoyen.jpg`.
- **Cartes hybrides** : le Prêtre, le Beau Parleur et le Rat existent en version village **et** en version loups
  (Prêtre impur, Faux Parleur, Rat-garou). Le camp choisi **n'est jamais révélé** : la carte retournée doit être la
  même. **Une image ne doit donc jamais trahir le camp d'un hybride.**

**Le ton.** Mystique, ancestral, sérieux, avec des **clins d'œil assumés et anachroniques** : lunettes roses en cœur,
perruque blonde sur un loup, toque de diplômé, échiquier. Ils font partie de la vision. Un seul clin d'œil lisible par
carte, traité avec le même sérieux de rendu que le reste. Pas de gore.

---

## 2. La grammaire visuelle (le plus important)

### 2.1 Village : « le visage qui dort »

La carte de base est `villageois.jpg`. **Tous les villageois sont ce même visage, habillé différemment.**

- Portrait **strictement de face**, parfaitement **symétrique**, centré.
- Tête seule qui **flotte** (parfois avec les épaules), sans corps ni décor, beaucoup de vide autour.
- **Yeux fermés** : le village dort pendant la nuit. C'est la signature du camp. **Une exception voulue : l'Ancien,
  les yeux ouverts.** En dehors du camp du village, le **Fou** et le **Conquistador** (étranger) ont eux aussi les
  yeux ouverts (section 2.3). **Qui a les yeux ouverts : tous les loups, l'Ancien, le Fou et le Conquistador.**
- Visage andin / amérindien, peau cuivrée, traits calmes, plutôt androgyne, bouche close, expression neutre.
- **Parure commune, sur chaque villageois :**
  - un large **bandeau de cordes tressées** orné de **plaques de jade** sculptées, avec un petit **masque de jade**
    au centre ;
  - des **plumes sombres** (noires à reflets verts) qui retombent sur les côtés, parfois une plume dressée ;
  - un **labret de jade** sous la lèvre, en forme de croc recourbé ou de moustache inversée ;
  - un **ornement de nez** (septum, petit clou) ;
  - des **ornements d'oreilles** : anneau de jade d'un côté, grosse spirale d'obsidienne et de jade de l'autre ;
  - parfois deux **longues tresses** cordées, terminées par des bagues de jade et d'or.
- Fond **uni bleu canard sombre**, environ `#2C474F`. Variante presque noire (`#061012`) pour les cartes de nuit et
  de magie (Voyante, Sorcière).

### 2.2 Loups : « la tête qui veille »

La carte de base est `loup_garou.jpg`. **Tous les loups sont cette même tête, avec un attribut.**

- Tête de loup **de face**, symétrique, centrée, flottante : collerette de fourrure, **pas de corps**.
- **Yeux ouverts** qui fixent le spectateur : les loups sont éveillés la nuit. Iris ambre ou brun.
- Fourrure brun très sombre, museau plus clair, coups de pinceau visibles.
- Calme et intense plutôt que rageur : la menace vient du regard. Gueule fermée sauf attribut.
- Fond **uni gris-beige clair**, entre `#A09484` et `#B6AEA1`.

Le contraste **village sombre aux yeux fermés / loups sur fond clair aux yeux ouverts** doit se lire en un quart de
seconde.

### 2.3 Les solitaires cassent les règles, exprès

| Carte | Fond | Règle cassée |
| --- | --- | --- |
| Fou | ocre moutarde `#9C8945` | yeux **grands ouverts**, sourire dément : un villageois qui se croit loup |
| Skinwalker | noir pur `#000000` | corps blanc lisse, aucune parure, aucune identité |
| Aberration | violet fractal `#28015C` | aucune règle : psychédélique, bug visuel |
| Conquistador (camp village, mais étranger) | bleu nuit `#142D4B` | yeux ouverts, buste armé, aucune parure : il n'est pas d'ici |

### 2.4 Les paires en miroir

Un rôle du village et son équivalent loup **partagent le même accessoire**. À conserver absolument :

| Village | Loup | Accessoire commun |
| --- | --- | --- |
| Cupidon | Loup amoureux | cheveux blonds bouclés + lunettes roses en cœur |
| Voyante | Loup voyante | troisième œil + boule de cristal |
| Stratège | Loup savant | toque de diplômé + lunettes rondes |

### 2.5 Comment un rôle s'ajoute à la base

Par ordre de préférence : (1) un accessoire porté (chapeau, lunettes, capuche) ; (2) une transformation du visage
(peinture, traits animaux) ; (3) un élément symétrique **derrière** la tête (ailes, disque, bâtons croisés, halo) ;
(4) quelques objets autour (champ et bûches, colonnes de lumière). La tête reste toujours le point focal.

---

## 3. Influences culturelles

L'univers mêle **deux sources**, volontairement :

- **Andes / Inca** (le village et son récit) : Inti, Mama Killa, Supay ; **quipus** (cordelettes à nœuds) ;
  tissages géométriques ; **chakana** (croix andine à gradins, déjà dans l'interface) ; **unku** (tunique) ;
  **lliclla** (cape tissée) ; **tupu** (grande épingle) ; **chullo** (bonnet à rabats) ; **huaraca** (fronde) ;
  **tumi** (couteau rituel) ; **chicha** (bière de maïs) ; terrasses de culture, pierres ajustées sans mortier.
- **Maya et Mésoamérique** (parures, reliques, magie) : jade sculpté et masques en mosaïque ; plumes ; glyphes en
  cartouches ; Xibalba ; Itzamná, Ixchel, Kukulkan, Ah Puch, Camazotz (dieu chauve-souris), Chaac, Kinich Ahau.

**Pour le LoRA codex.** Je veux l'esprit des codex (Dresde, Borgia, Zouche-Nuttall) : contours nets, aplats de
pigments (rouge cinabre, ocre, turquoise, noir de fumée), ornements géométriques, glyphes décoratifs, grain de papier
d'écorce. **Attention :** les codex montrent des figures **de profil**, à plat, sur des pages chargées. Ma conception
est un portrait **de face**, avec un fond uni et vide. Le LoRA doit teinter les **ornements, la ligne et la palette**,
pas la composition ni le fond.

**Pour le LoRA mangaka.** Je l'imagine apportant la finition « carte de collection » : lisibilité, ligne expressive,
lumière contrôlée. Évite qu'il rajeunisse les visages, agrandisse les yeux ou transforme les loups en mascottes.

**Palette du jeu** (celle de l'application, pour l'harmonie des accents) : obsidienne `#17100B`, adobe `#36251A`,
argile `#5E3F26`, parchemin `#F2E4C9`, or inca `#E2A93B`, terre cuite `#B5532F`, jade `#3FA38F`, rouge `#D9573B`.

---

## 4. Contraintes techniques

- **Format** : portrait 2:3, comme les références (848 × 1264). Utilise la résolution native la plus proche de ton
  modèle de base.
- **Recadrage en rond.** L'application affiche les images dans un **cercle**, recadré au centre : seul le **carré
  central** (toute la largeur, à mi-hauteur), et en pratique le cercle inscrit, reste visible. Le **visage et
  l'attribut du rôle doivent tenir dans ce cercle**. Les chapeaux hauts, cornes, ailes et queues sont les premiers à
  être coupés : vérifie chaque image avec un masque circulaire.
- **Minuscule à l'écran** : de 17 à 112 px, et l'image importée est réduite à 256 px de haut. Il faut une silhouette
  forte, un accessoire reconnaissable et du contraste avec le fond. Les détails fins sont un bonus.
- **Aucun texte, aucune lettre, aucun chiffre, aucun cadre, aucune bordure, aucun filigrane, aucune signature.** Le
  nom de la carte est ajouté par l'application.
- **Fonds unis** et identiques au sein d'un camp.
- **Nommage** : un fichier par carte, nommé comme la référence (`loup_vampire`, `beau_parleur`, `salvator`…). Range
  les sorties dans un **nouveau** dossier : n'écrase jamais les références.

---

## 5. Les cartes du village

Chaque fiche : le **rôle** (son essence en jeu), le **prototype**, l'**intention**, les **propositions**, et des
**mots-clés** en anglais, à compléter par ceux de la base commune (section 8).

### Villageois (`villageois`) — LA BASE DU VILLAGE
- **Rôle** : un habitant qui cultive le maïs et la pomme de terre. Aucun pouvoir, sinon de voter.
- **Prototype** : la tête seule avec la parure commune, rien d'autre. Elle est plutôt petite, au centre d'un grand vide.
- **Intention** : sobriété, paix, vulnérabilité. C'est le gabarit de tout le village : génère-le **en premier**.
- **Mots-clés** : `plain villager, serene sleeping face, no extra accessory`

### Carte partagée « Citoyen » (`citoyen`) — Pleureuse, Fêtard, Marchand, Bâtisseur
- **Rôles** : la **Pleureuse** des funérailles maudit par ses larmes ; le **Fêtard** boit la bière de maïs et devient
  introuvable pour les loups ; le **Marchand** des routes de l'Inca rachète sa vie avec son or ; le **Bâtisseur**,
  tailleur de pierre, renforce les maisons une à une.
- **Prototype** : la tête de base devant un **grand X de pierre taillée** à quatre compartiments. Haut gauche : **pièce
  d'or** gravée d'un serpent à plumes (Marchand). Haut droite : **marteau** (Bâtisseur). Bas gauche : grosse **larme**
  de cristal (Pleureuse). Bas droite : **coupe de bois** pleine et mousseuse (Fêtard).
- **Intention** : une carte, quatre destins, aucun mis en avant. Les quatre objets ont le même poids.
- **Propositions** : un marteau de pierre à manche ligaturé plutôt qu'un marteau d'acier moderne ; la coupe en
  **kero** inca (gobelet évasé en bois peint).
- **Mots-clés** : `carved stone X frame with four compartments, gold coin with feathered serpent, mason hammer, crystal teardrop, wooden cup of maize beer, equal visual weight`
- **Question à me poser** : veux-tu aussi quatre cartes individuelles ? N'en génère pas sans mon accord.

### Ancien (`ancien`)
- **Rôle** : le doyen, gardien des **quipus** où l'on compte les récoltes. Il survit à la première attaque des loups.
  Si le village l'élimine, les villageois perdent leurs pouvoirs.
- **Prototype** : très vieux visage creusé de rides, cheveux gris, petites **lunettes rondes** cerclées avec un pont de
  jade, regard ouvert et grave.
- **Intention** : sagesse, mémoire, autorité. Le tuer est une faute.
- **Décision** : il a les yeux **ouverts**, seul du village. C'est voulu : garde-les ouverts, le regard direct et grave.
- **Propositions** : des quipus tombant de part et d'autre du bandeau (absents de mon image, présents dans son rôle).
- **Mots-clés** : `very old village elder, eyes open, deep wrinkles, grey hair, small round spectacles, knotted quipu cords, wise stern gaze` (retire `eyes closed` de la base commune)

### Arlequin (`arlequin`)
- **Rôle** : un danseur masqué des fêtes du Soleil. Il **lie deux joueurs**, qui ne peuvent plus agir que l'un sur
  l'autre.
- **Prototype** : visage peint en **losanges** d'arlequin multicolores ; **fils de couleur** (rose, vert, orange, bleu)
  qui partent de ses ornements et traversent toute la carte jusqu'aux bords, comme une toile de marionnettiste. Yeux
  fermés.
- **Intention** : joyeux en surface, manipulateur en dessous.
- **Propositions** : des losanges inspirés des motifs de textiles andins.
- **Mots-clés** : `harlequin diamond face paint, many thin colored threads tied to jewelry and stretching to the edges, puppeteer web`

### Beau Parleur / Faux Parleur (`beau_parleur`) — hybride
- **Rôle** : un orateur dont la parole porte jusqu'aux sommets. Il survit à la première attaque. Maire, il voit la
  carte de l'accusé et peut relancer le vote. Version loups : le Faux Parleur, à la langue de serpent.
- **Prototype** : jeune homme **séduisant**, cheveux noirs gominés avec une mèche, yeux fermés, paisible ; **arche de
  notes de musique dorées** sur des portées ; **aura** bleu et or qui ondule.
- **Intention** : charme envoûtant, parole qui hypnotise.
- **Attention (hybride)** : aucun indice du camp loup (pas de serpent, pas de langue fourchue).
- **Propositions** : remplacer les notes occidentales par des **volutes de parole des codex** (le glyphe mésoaméricain
  qui représente la parole et le chant). C'est l'apport idéal du LoRA codex : montre-moi les deux versions.
- **Mots-clés** : `handsome charismatic orator, eyes closed, glowing golden speech scrolls or music notes forming an arch, shimmering aura`

### Chasseur (`chasseur`)
- **Rôle** : chasseur encapuchonné des hauts plateaux. **En mourant, il emporte** un joueur avec lui.
- **Prototype** : lourde **capuche de cuir** rapiécée avec cordes et petits coquillages ; visage **tatoué** (serpent,
  motifs géométriques) barré de **griffures** rouges ; yeux fermés ; teintes brunes.
- **Intention** : un survivant, dangereux jusque dans la mort.
- **Propositions** : sa **fronde (huaraca)**, citée dans le jeu mais absente de l'image : tressée, enroulée autour du
  col, avec une pierre.
- **Mots-clés** : `hooded highland hunter, patched leather hood, tribal tattoos, claw scars across the face, braided sling around the collar`

### Conquistador (`conquistador`) — l'étranger
- **Rôle** : venu de l'autre côté de l'océan, **une seule balle** dans son arquebuse. S'il tue un porteur d'or, il
  récupère sa balle.
- **Prototype** : seule carte « réaliste européenne ». Buste en **armure** d'acier, **casque morion** à **plume rouge et
  jaune**, moustache, barbe, **arquebuse** tenue verticalement à droite, foulard **tissé andin** autour du cou, yeux
  ouverts et durs, fond **bleu nuit**.
- **Intention** : un intrus. Allié du village, mais il n'en fait pas partie.
- **Consigne** : n'ajoute **pas** la parure du village. Avec le LoRA codex, il peut évoquer la façon dont les codex
  d'après la conquête représentaient les Espagnols.
- **Mots-clés** : `spanish conquistador, steel breastplate, morion helmet with red and yellow feather, arquebus held upright, woven andean scarf, hard stare, navy blue background`

### Cupidon (`cupidon`) — miroir du Loup amoureux
- **Rôle** : messager de **Mama Killa**. Il lie deux amoureux : si l'un meurt, l'autre meurt de chagrin.
- **Prototype** : un **enfant** angélique, boucles châtain-blond piquées de **fleurs blanches** et d'étoiles dorées,
  **lunettes roses en cœur**, joues roses, yeux fermés, petites **ailes** de plumes dorées, drapé crème brodé d'un
  soleil. Garde le bandeau de jade.
- **Intention** : douceur et innocence, avec un clin d'œil kitsch. Rendu enfantin et sage.
- **Propositions** : une broderie de lune, pour Mama Killa.
- **Mots-clés** : `cherubic child, curly golden hair with white flowers, pink heart-shaped glasses, tiny golden feather wings, cream drape with sun embroidery`

### Fée (`fee`)
- **Rôle** : un **esprit des sources sacrées**. Elle enchante un joueur, qui ne peut rien faire de la nuit.
- **Prototype** : tête flottante à la peau dorée et lumineuse, grandes **ailes translucides irisées** (libellule et
  papillon) de part et d'autre, **paillettes** de lumière, yeux fermés.
- **Intention** : magie légère, sommeil, eau et lumière.
- **Mots-clés** : `water spirit, large translucent iridescent dragonfly wings behind the head, soft glow, floating sparkles`

### Hurleur (`hurleur`) — ⚠️ AUCUNE RÉFÉRENCE, À CRÉER
- **Rôle** : un **veilleur au cri perçant comme celui du condor**. Si une carte s'en prend à lui la nuit, il hurle, et
  tout le village l'apprend à l'aube.
- **Intention** : l'alarme du village. C'est la **seule carte du village à la bouche grande ouverte**.
- **Propositions** (à décliner en 2 ou 3 versions que je choisirai) :
  - A : visage de base, yeux fermés, **bouche grande ouverte** en plein cri, **ondes sonores** concentriques en
    glyphes ou volutes de parole ;
  - B : la même avec une **coiffe de condor** (collerette blanche, plumes noires, ailes ouvertes derrière la tête) ;
  - C : la même avec un **pututu** (conque andine) tenu sous le menton.
- **À éviter** : toute expression de souffrance ou d'horreur. C'est un guetteur, pas une victime.
- **Mots-clés** : `village night watchman shouting, mouth wide open, eyes closed, condor feather collar, concentric sound waves as codex speech scrolls`

### Paysan (`paysan`)
- **Rôle** : un cultivateur des terrasses, **solide comme la montagne**. Voté, il assomme deux joueurs ; dévoré, il
  blesse les loups.
- **Prototype** : tête de base au-dessus d'un **champ labouré** avec une **houe** plantée à gauche ; **tas de bûches** et
  **hache** à droite ; yeux fermés.
- **Intention** : terre, labeur, rudesse tranquille, qui se défend.
- **Propositions** : une **chaquitaclla** (bêche à pied andine) à la place de la houe ; épis de maïs ; terrasses.
- **Mots-clés** : `farmer, ploughed field furrows, hoe planted on the left, split firewood pile with axe on the right`

### Prêtre pur / Prêtre impur (`pretre`) — hybride
- **Rôle** : prêtre du temple du Soleil qui **choisit en secret** de rester pur ou de trahir Inti pour les loups.
  Mort, il peut chuchoter au maire, pour l'aider ou le tromper.
- **Prototype** : coiffe cérémonielle **or et plumes**, peinture faciale or, turquoise et rouge, yeux fermés. **À gauche,
  une colonne de lumière céleste** avec cristaux et reliques d'or qui descendent ; **à droite, des flammes rouge sang**
  avec braises noires et fragments serpentins qui montent.
- **Intention** : la dualité, à **parts égales**. C'est ce qui protège le secret de l'hybride : aucun des deux côtés
  ne doit dominer, et le visage reste neutre.
- **Mots-clés** : `sun temple priest, gold and feather headdress, sacred face paint, heavenly light beam with gold relics on the left, blood red infernal fire with dark embers on the right, perfectly balanced duality`

### Rat / Rat-garou (`rat`) — hybride
- **Rôle** : un rat des greniers à maïs. Dévoré, il mord un loup qui mourra de la **peste**, ou rejoint la meute.
- **Prototype** : visage de base **mi-humain mi-rat** (pelage, museau, **incisives**, moustaches), **longue queue de rat**
  qui s'enroule en arc au-dessus de la tête ; bandeau de jade ; yeux fermés.
- **Intention** : discret et ambigu. Étrange, pas répugnant.
- **Attention (hybride)** : il suit la grammaire du **village** et ne doit rien avoir d'un loup.
- **Mots-clés** : `half human half rat face, fine fur, protruding incisors, whiskers, long rat tail curling above the head`

### Salvateur (`salvator`)
- **Rôle** : un **guerrier gardien**, **bouclier de plumes au bras**. Chaque nuit, il protège un joueur.
- **Prototype** : tête aux deux tresses, yeux fermés, pectoral de jade, devant un **immense disque solaire de pierre et de
  bronze** gravé de glyphes, d'un aigle et d'un jaguar, qui forme une auréole-bouclier.
- **Intention** : protection absolue, rempart, solennité.
- **Décision, le clin d'œil : le bouclier de Captain America.** Le Salvateur est celui qui a le bouclier : c'est ça, la
  référence. Dans le prototype, elle est **incompréhensible** : l'étoile, cachée derrière la tête et noyée dans les
  gravures, passe pour un pentagramme. Il faut qu'on **reconnaisse le bouclier au premier regard**, tout en restant
  **entièrement mésoaméricain** dans les matières et la facture.
- **Ce qui rend la référence lisible** (la structure est à respecter) :
  - un bouclier **parfaitement rond** ;
  - des **anneaux concentriques larges et nets**, du bord vers le centre : **rouge, blanc, rouge** ;
  - un **disque central bleu** ;
  - au milieu, **une grande étoile blanche à cinq branches, pleine**, une pointe vers le haut ;
  - l'étoile **entièrement visible**, jamais coupée ni masquée par la tête, des tresses ou le cadrage. Une étoile
    **pleine**, jamais un tracé de lignes entrecroisées (c'est ce qui donne l'effet pentagramme).
- **La traduction mésoaméricaine** : un **chimalli**, bouclier rond à **frange de plumes**. Rouge en **cinabre** ou
  mosaïque de coquillage rouge, blanc en **nacre** ou os poli, bleu en **mosaïque de turquoise**, étoile en nacre ou
  en jade blanc, fins liserés d'or. Les glyphes, l'aigle et le jaguar peuvent orner le cerclage extérieur ou les
  jointures, **sans casser les anneaux** : les grandes surfaces de couleur restent franches.
- **Composition à essayer** : le bouclier **devant le buste**, sous le visage, grand et de face, comme présenté pour
  protéger (le « bouclier de plumes au bras » du rôle ; la main et le bras ne sont pas obligatoires). **Variante** : le
  bouclier derrière la tête, mais alors l'étoile ne se lit plus ; ne la garde que si tu trouves un moyen de la montrer
  en entier. Visage et bouclier doivent tenir dans le cercle de recadrage.
- **La lettre « A »** du prototype fait sans doute partie du même clin d'œil. **Demande-moi** avant de la garder. Par
  défaut, pas de lettre (règle « aucun texte ») : le bouclier doit suffire. Variante possible à me montrer : un « A »
  très stylisé, fondu dans une plaque de jade du bandeau comme s'il s'agissait d'un glyphe.
- **Test de réussite** : réduite à 64 px, la carte fait-elle penser tout de suite au bouclier ?
- **Mots-clés** : `guardian warrior holding up a large perfectly round mesoamerican feather shield in front of the chest, wide concentric rings red white red, blue turquoise mosaic center disc, one large solid white five pointed star in the middle fully visible, mother of pearl and cinnabar mosaic, feather fringe, jade pectoral`

### Sorcière (`sorciere`)
- **Rôle** : une guérisseuse qui connaît toutes les plantes. Une **potion de vie** et une **potion de mort**.
- **Prototype** : grand **chapeau pointu tissé** de motifs andins (clin d'œil à la sorcière), tresses, colliers, **deux
  fioles** au cou : une **rouge**, une **verte** ; fond presque noir.
- **Intention** : savoir ancien, ambivalence entre vie et mort.
- **Attention** : le chapeau haut dépasse du cercle de recadrage ; fais-le tenir. Les deux fioles sont essentielles.
- **Propositions** : feuilles de plantes médicinales discrètes.
- **Mots-clés** : `healer witch, tall pointed hat woven with andean geometric patterns, two small potion vials on necklaces one red one green, dark background`

### Sourcier (`sourcier`)
- **Rôle** : un chercheur de sources guidé par sa **baguette**. Il teste un joueur et apprend à quelle distance se
  trouve le non-villageois le plus proche.
- **Prototype** : deux grands **bâtons de bois croisés** en X derrière la tête, cerclés de métal, avec des **pierres
  gravées** suspendues ; robe prune brodée d'or à haut col ; **cicatrice en éclair** au front (clin d'œil au sorcier
  à la cicatrice).
- **Intention** : la baguette qui cherche, le flair, le pari.
- **Décision, les runes** : le prototype porte des **runes nordiques** sur les pierres suspendues et sur la robe.
  Elles sont hors univers : remplace-les **toutes** par des signes de notre monde. Au choix : **glyphes mayas en
  cartouches**, **tocapu** incas (les petits carrés géométriques des tissages nobles) pour la robe, et **signes de
  l'eau** (gouttes, volutes, ondes) gravés sur les pierres de jade, qui disent « chercheur de sources ».
- **Décision, la cicatrice** : la **cicatrice en éclair au front est gardée**. C'est un clin d'œil voulu : elle doit
  rester nette et lisible. N'ajoute aucune autre référence à l'œuvre d'origine (pas de lunettes, pas de baguette
  de sorcier).
- **Propositions** : de l'eau ou des ondulations turquoise, pour les sources.
- **Mots-clés** : `water diviner, two large carved wooden dowsing staffs crossed behind the head, hanging jade stones carved with water glyphs, plum robe woven with inca tocapu patterns and maya glyphs, small lightning shaped scar on forehead`

### Stratège (`stratege`) — miroir du Loup savant
- **Rôle** : un chef de guerre qui **lit les intentions** de chacun.
- **Prototype** : **toque de diplômé** noire à gland doré, **lunettes rondes**, tresses, yeux fermés, devant un
  **échiquier** en bois et ses pièces.
- **Intention** : calcul, patience, coup d'avance.
- **Propositions** : le clin d'œil moderne est voulu ; les pièces peuvent être resculptées en figurines
  mésoaméricaines, tant que l'échiquier reste évident.
- **Mots-clés** : `war strategist, black graduation cap with golden tassel, round glasses, wooden chessboard with carved pieces behind the head`

### Voyante (`voyante`) — miroir du Loup voyante
- **Rôle** : une devineresse qui **lit l'avenir dans les étoiles**. Chaque nuit, elle découvre la carte d'un joueur.
- **Prototype** : très haute **coiffe tressée** à rangs de perles, **troisième œil ouvert** sur le front (les deux autres
  fermés), **boule de cristal** contenant un **ciel étoilé** devant la poitrine, fond presque noir.
- **Intention** : le seul regard du village est intérieur.
- **Attention** : la boule est basse et la coiffe haute : resserre pour que le troisième œil et la boule tiennent dans
  le cercle.
- **Mots-clés** : `seer, tall braided and beaded headdress, open third eye on forehead, other eyes closed, crystal orb filled with a starry night sky`

---

## 6. Les cartes des loups

Toutes partent de la **même tête** (section 2.2). Garde la même anatomie, le même cadrage et le même pelage : **seul
l'attribut change**.

### Loup-Garou (`loup_garou`) — LA BASE DES LOUPS
- **Rôle** : les bêtes des Andes qui désignent ensemble une victime chaque nuit.
- **Prototype** : tête seule, aucun attribut, yeux ambre, regard calme et fixe.
- **Intention** : la menace tranquille. Génère-la **en premier** avec le Villageois.
- **Mots-clés** : `dark brown wolf head, front view, calm piercing amber eyes, no accessory`

### Loup amoureux (`loup_amoureux`) — miroir de Cupidon
- **Rôle** : épris d'un mortel, il se lie à un joueur : si l'un meurt, l'autre aussi.
- **Prototype** : **perruque blonde bouclée**, **lunettes roses en cœur** opaques.
- **Intention** : comique, tendre et inquiétant.
- **Mots-clés** : `wolf with curly blond wig and pink heart-shaped sunglasses`

### Loup barbare (`loup_barbare`)
- **Rôle** : un loup sauvage qui **chasse seul**, sans la meute, et frappe après elle.
- **Prototype** : **couteau** à manche ligaturé tenu en travers de la gueule ; un œil **vert luisant** traversé d'une
  **cicatrice**, l'autre normal. L'asymétrie de l'œil est voulue.
- **Intention** : brutalité de solitaire.
- **Propositions** : une lame d'**obsidienne**.
- **Mots-clés** : `wolf holding a rugged knife crosswise in its jaws, one scarred glowing green eye`

### Loup-démon (`loup_demon`)
- **Rôle** : possédé par **Supay**. Brûlé par le village, il **possède un villageois**, qui devient loup.
- **Prototype** : grandes **cornes noires** torsadées, **fumée** bleu-violet spectrale qui l'enveloppe, gueule
  entrouverte éclairée de bleu.
- **Intention** : une entité qui quitte son corps.
- **Propositions** : des cornes inspirées des masques andins de Supay et de la diablada.
- **Mots-clés** : `demon possessed wolf, long curved black horns, swirling blue violet spirit smoke, faint blue glow in the mouth`

### Loup hypnotiseur (`loup_hypnotiseur`)
- **Rôle** : **deux médaillons d'obsidienne** à usage unique : le **Silence** (annule un vote) et la **Suggestion**
  (la cible vote comme lui).
- **Prototype** : **yeux en spirale**, **spirale** sur le front, **bandeau jaune**, anneaux aux oreilles, deux
  **médaillons** sur cordons : un doré (lune et soleil), un argenté (loup hurlant).
- **Intention** : envoûtement. Les spirales doivent se lire même en tout petit.
- **Propositions** : deux **disques d'obsidienne** noirs et polis, comme le dit le rôle ; spirales de style codex.
- **Mots-clés** : `hypnotist wolf, spiral eyes, spiral mark on forehead, yellow headband, ear rings, two hanging medallions`

### Loup salamandre (`loup_salamandre`)
- **Rôle** : un loup **qui marche dans le feu sacré**. Il rend un joueur **ignifuge** face au vote.
- **Prototype** : **flammes** orange qui jaillissent de la collerette, **écailles** autour des yeux, **yeux de reptile**
  vert-jaune à pupille fendue.
- **Intention** : le feu ne le touche pas, il l'habite.
- **Propositions** : des flammes en volutes de codex.
- **Mots-clés** : `fire walking wolf wrapped in orange flames, reptile scales around the eyes, slit pupil yellow green eyes`

### Loup savant (`loup_savant`) — miroir du Stratège
- **Rôle** : il **lit les quipus des archivistes** et découvre trois cartes hors jeu.
- **Prototype** : **toque de diplômé** à gland doré, **lunettes rondes** fines, **écharpe** bleu et or à motifs.
- **Intention** : érudition sournoise.
- **Propositions** : un **quipu** autour du cou.
- **Mots-clés** : `scholar wolf, graduation cap with golden tassel, thin round glasses, patterned blue and gold scarf, knotted cords`

### Loup succube (`loup_succube`)
- **Rôle** : il **envoûte un compagnon** ; s'il meurt, le compagnon meurt.
- **Prototype** : pelage clair, **maquillage de scène** très marqué (visage blanc, grands sourcils, longs cils, fard
  orange, lèvres bordeaux), **chignon** à perles, **cornes** rouge et noir en croissant.
- **Intention** : séduction théâtrale et piège. Élégance de cabaret.
- **Consigne** : reste sur une tête d'animal maquillée, sans érotisation.
- **Mots-clés** : `theatrical wolf with dramatic stage makeup, long lashes, dark red lips, brown bun with pearls, curved dark red horns`

### Loup vampire (`loup_vampire`)
- **Rôle** : il boit le sang **comme le dieu chauve-souris des Mayas**. **Rien ne peut le tuer, sauf le vote.**
- **Prototype** : **crocs** longs qui dépassent, grand **col relevé** bordeaux brodé, à fermoir d'argent (clin d'œil au
  vampire classique), pelage pâle autour des yeux.
- **Intention** : noblesse immortelle.
- **Propositions** : des rappels de **Camazotz** (motifs d'ailes de chauve-souris brodés dans le col, ornement en
  feuille nasale). Garde la silhouette du col.
- **Mots-clés** : `vampire wolf, long protruding fangs, high standing crimson collar with silver clasp, bat motifs`

### Loup voyante (`loup_voyante`) — miroir de la Voyante
- **Rôle** : il lit « l'avenir des royaumes » dans le **verre de foudre** et découvre chaque nuit la carte d'un joueur.
- **Prototype** : **troisième œil bleu** rayonnant au front, **boule de cristal** luisante sous le museau, contenant une
  cité sous deux lunes, sur un trépied de métal.
- **Décision, les runes** : le trépied du prototype porte des **runes nordiques**. Remplace-les par des **glyphes
  mayas en cartouches** ou des signes de la nuit (lunes, étoiles à la manière des codex). Le trépied peut aussi
  devenir un support de pierre sculptée ou un anneau de jade.
- **Propositions** : dans la boule, une cité mésoaméricaine ou andine à pyramides.
- **Mots-clés** : `seer wolf, glowing blue third eye on forehead, luminous crystal orb below the muzzle showing an ancient city under moons`

---

## 7. Les solitaires

### Fou (`fou`)
- **Rôle** : un illuminé **qui se croit enfant de la Lune**. Il vote avec les loups, mais son vote ne compte pas. Si
  les loups gagnent et qu'il vit, il gagne seul.
- **Prototype** : villageois vêtu d'une **peau de loup** (la tête du loup en capuche, crocs au-dessus du bandeau), cape
  de fourrure fermée par des crocs, **yeux exorbités**, **sourire à pleines dents**, buste, fond **ocre**.
- **Intention** : un humain qui joue au loup. Malaisant et un peu risible. La peau de loup est clairement **portée**.
- **Décision** : il a les yeux **grands ouverts**. C'est essentiel à la carte : il se croit loup, il veille avec eux.
- **Mots-clés** (si tu pars de la base du village, retire `eyes closed`) : `deranged villager wearing a wolf pelt hood with the wolf head on top, eyes wide open, wide bulging eyes, huge manic grin, fur cloak with fang clasp, mustard ochre background`

### Skinwalker (`skinwalker`)
- **Rôle** : un esprit qui **vole la peau des morts**. Chaque nuit, il tue et prend la carte de sa victime.
- **Prototype** : buste **blanc, lisse, sans identité**, comme un mannequin : chauve, **yeux clos**, **large sourire**,
  mains pendantes détachées, fond **noir pur**. Aucune parure.
- **Intention** : une page blanche qui sourit. La terreur vient du vide. Rupture de style totale et voulue.
- **Consignes** : **pas de gore**, pas d'écorché. N'utilise **aucune imagerie navajo** : le mot vient de croyances
  sacrées et sensibles ; ici c'est une créature propre au jeu.
- **Essais** : les LoRA risquent de le « décorer ». Essaie aussi **sans** eux, et montre-moi les deux.
- **Mots-clés** : `featureless smooth white mannequin figure, bald, closed eyes, wide unsettling smile, no ornament, pure black background`

### Aberration (`aberration`)
- **Rôle** : une chose qui **terrifie un joueur par nuit**. La regarder tue. Son texte en jeu est écrit en lettres et
  chiffres mélangés, comme une transmission corrompue, et finit par « Mais cela n'arrivera pas, n'est-ce pas ? ».
- **Prototype** : une **silhouette humaine** translucide, sans visage, debout **en pied**, dans un chaos de **fractales en
  spirale** violet, magenta, orange et cyan, avec des fragments de **faux texte** et de bugs numériques qui la
  traversent.
- **Intention** : elle n'appartient ni à ce monde ni à ce jeu. Elle doit **jurer** avec les autres cartes.
- **Seule exception à « aucun texte »** : des pseudo-caractères **illisibles** sont permis, jamais de vrais mots.
- **Essais** : sans les LoRA, ou à faible poids ; ou avec des glyphes codex corrompus. Montre-moi les deux.
- **Mots-clés** : `faceless translucent humanoid silhouette, psychedelic fractal spirals, violet magenta cyan orange, digital glitch fragments, unreadable symbols`

---

## 8. Squelettes de prompt (à adapter à la syntaxe du modèle et des LoRA)

**Village** : `[triggers] front view symmetrical portrait, floating head, centered, andean native villager, calm face,
eyes closed (Ancien : eyes open), woven rope headband with carved jade plaques and small central jade mask, dark feathers, jade labret,
nose ornament, jade ring and obsidian spiral ear ornaments, {attribut du rôle}, plain flat dark teal background
#2C474F, card illustration, large negative space`

**Loups** : `[triggers] front view symmetrical wolf head, floating, centered, dark brown fur, fur ruff, no body, eyes
open staring at viewer, amber irises, {attribut du rôle}, plain flat warm light grey beige background #A09484, card
illustration`

**Négatif commun** : `text, letters, numbers, watermark, signature, frame, border, card template, profile view, three
quarter view, off center, detailed background, scenery, multiple characters, full body, gore, blood splatter,
occult symbols, norse runes, 3d render, photo`

(Ne mets pas « pentagram » ni « star » dans le négatif : le Salvateur a besoin de son étoile.
Retire aussi du négatif ce qu'une carte demande exprès : le corps en pied de l'Aberration, le rendu lisse du Skinwalker.
Si ton modèle ignore les prompts négatifs, intègre les interdits autrement.)

---

## 9. Méthode de travail

1. **Inventaire** : modèles, LoRA, nœuds disponibles (ControlNet, IP-Adapter ou référence d'image, inpainting,
   img2img). Dis-moi ce qui est possible avec ce que j'ai.
2. **Essais de style** sur **trois pilotes** : `villageois`, `loup_garou`, `pretre` (le plus complexe). Compare
   plusieurs dosages : codex dominant, mangaka dominant, équilibre. Même graine entre les variantes. **Arrête-toi et
   montre-moi.**
3. **Gabarits** : une fois le dosage validé, fixe les deux cartes de base.
4. **Cohérence** : dérive chaque carte de sa base (img2img à force modérée, inpainting de l'attribut, ControlNet ou
   référence d'image selon ce qui existe). Le visage du village et la tête du loup doivent rester **reconnaissables
   d'une carte à l'autre** : mêmes proportions, même position, même taille. Une simple suite de prompts
   indépendants ne suffira probablement pas.
5. **Séries par camp**, par lots de 4 à 6, avec ma validation entre les lots. Les paires en miroir dans le même lot.
6. **Contrôle de chaque image** : recadrage en cercle ; lisibilité à 64 px ; fond du bon camp ; yeux dans le bon
   état (ouverts : les loups, l'Ancien, le Fou, le Conquistador ; fermés : le reste du village et le Skinwalker) ; parure du village reconnaissable ; clin d'œil compréhensible ; aucune rune ni
   texte parasite ; pas d'anatomie ratée ; hybride sans indice de camp.
7. **Traçabilité** : pour chaque image validée, note prompt, négatif, graine, modèle, poids des LoRA, réglages et
   workflow, pour pouvoir refaire une carte plus tard.

## 10. Liste de production

| Priorité | Cartes |
| --- | --- |
| Pilotes | villageois, loup_garou, pretre |
| Village | citoyen, ancien, arlequin, beau_parleur, chasseur, cupidon, fee, paysan, rat, salvator, sorciere, sourcier, stratege, voyante |
| Loups | loup_amoureux, loup_barbare, loup_demon, loup_hypnotiseur, loup_salamandre, loup_savant, loup_succube, loup_vampire, loup_voyante |
| Cartes qui cassent les règles | conquistador, fou, skinwalker, aberration |
| **À créer, sans référence** | **hurleur** |

Soit **31 images** : les 30 références plus le Hurleur.

**Pas d'image à faire sans mon accord :**
- Faux Parleur, Prêtre impur, Rat-garou : ils utilisent la carte de leur hybride.
- Pleureuse, Fêtard, Marchand, Bâtisseur : ils sont couverts par `citoyen`.
- « Réunion des amoureux » et « Conciliabule des maudits » : ce sont des étapes de la nuit, pas des cartes.

## 11. Ce que je veux que tu fasses maintenant

1. Confirme en quelques lignes ce que tu as compris de l'essence du jeu et de la grammaire visuelle.
2. Regarde les prototypes et dis-moi où ton analyse diffère de ce document, et quels détails tu proposes de
   changer pour mieux servir l'essence des cartes.
3. Fais l'inventaire de ComfyUI et de mes LoRA.
4. Pose-moi tes questions, en particulier sur les points marqués dans les fiches.
5. Propose le plan des essais de style. **Ne lance pas la série complète avant ma validation.**
