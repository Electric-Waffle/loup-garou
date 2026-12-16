/* =====================================================================================
 *  stockage.ts — le seul fichier qui sait OÙ sont rangés les réglages
 * =====================================================================================
 *
 *  Rôle : lire et écrire les réglages de l'application (joueurs, cartes, table,
 *  distribution, durée du débat). Aucun composant ne touche au localStorage directement.
 *
 *  Déroulé :
 *    1. Au démarrage, App.tsx appelle charger() une seule fois (useState(charger)).
 *    2. À chaque modification des réglages, App.tsx appelle sauver() (dans un useEffect).
 *    3. Options.tsx appelle lireImage() quand l'utilisateur choisit une image.
 *
 *  PATTERN : Dépôt (Repository), proche du DAO que tu connais.
 *  POURQUOI : aujourd'hui les données sont dans le navigateur ; demain elles seront dans
 *  SQLite derrière une API Express. Grâce à ce fichier, ce changement ne touchera que
 *  charger() et sauver(), sans modifier une seule page.
 *  ATTENTION : un appel réseau est asynchrone (fetch renvoie une promesse). Le jour où
 *  charger() appellera l'API, il faudra adapter App.tsx pour attendre la réponse
 *  (un état "chargement en cours", puis l'appel dans un useEffect).
 * ===================================================================================== */

import type { Melange } from "../moteur/difficulte";
import { MODE_HYBRIDES_PAR_DEFAUT, type ModeHybrides } from "../moteur/hybrides";
import { RELIQUE_PAR_DEFAUT, RELIQUES } from "../moteur/reliques";
import { LISTE_ROLES, ROLES } from "../moteur/roles";

/* -------------------------------------------------------------------------------------
 *  Les formes des données enregistrées
 * ------------------------------------------------------------------------------------- */

/** Un joueur tel qu'il est enregistré dans les réglages (sans rôle : le rôle est tiré à chaque partie). */
export interface JoueurProfil {
  id: string;
  nom: string;
  image: string; // emoji, URL, data-URL, ou chaîne vide (l'initiale du nom sera affichée)
}

/**
 * Les réglages COSMÉTIQUES d'une carte. La logique de la carte, elle, est dans
 * src/moteur/roles/<alias>.ts et ne peut pas être modifiée depuis l'interface.
 * titre et image sont optionnels : absents (ou vides), on affiche les valeurs du code.
 */
export interface CarteReglage {
  titre?: string;
  image?: string;
  active: boolean;
}

/** Tout ce qui est enregistré. Un seul objet, pour pouvoir le sauver d'un bloc en JSON. */
export interface Donnees {
  joueurs: JoueurProfil[];
  cartes: Record<string, CarteReglage>;   // clé = alias du rôle, ex. cartes["sorciere"]
  table: string[];                        // ids des joueurs assis, dans l'ordre autour de la table
  distribution: Record<string, string>;   // clé = id du joueur, valeur = alias de sa carte
  dureeDebat: number;                     // en minutes
  nbLoups: number;                        // cartes du camp des loups à distribuer
  cartesFantomes: boolean;                // la nuit, appeler aussi les cartes activées non distribuées
  relique: string;                        // alias de la relique de la prochaine partie (reliques/index.ts)
  totem: boolean;                         // totem d'immunité : donné la nuit 1, utilisable avant chaque vote
  hybrides: ModeHybrides;                 // comment les hybrides passés chez les loups vivent avec la meute
  choixHybride: boolean;                  // les cartes hybrides choisissent leur camp (sinon elles restent du village)
  priseDOtage: boolean;                   // le Conquistador voté peut prendre le maire en otage
  evenementsDesactives: string[];         // événements retirés du tirage pour la soirée (alias)
  verrou: boolean;                        // rôles verrouillés : ni la distribution ni les joueurs assis ne changent
  ficheJoueur: boolean;                   // en partie, l'appui long sur un joueur ouvre sa fiche (et, par elle, la page Manip)
}

/**
 * Les alias des cartes activées ET connues du code.
 * Utilisée par Preparation.tsx (distribution) et App.tsx (cartes hors jeu de la partie).
 *
 * Transformation en chaîne, étape par étape :
 *   Object.entries(donnees.cartes) → [["loup", { active: true }], ["voyante", { active: false }], ...]
 *   .filter(...)                   → on ne garde que les paires activées ET connues du code
 *   .map(...)                      → on ne garde que l'alias : ["loup", ...]
 */
export function cartesActives(donnees: Donnees): string[] {
  const toutesLesCartes = Object.entries(donnees.cartes);
  const cartesActivees = toutesLesCartes.filter(([alias, reglage]) => {
    const existeDansLeCode = ROLES[alias] !== undefined;
    // POURQUOI vérifier l'existence : les réglages enregistrés peuvent contenir un rôle
    // supprimé du code depuis. Le distribuer ferait planter le moteur ("Rôle inconnu").
    return reglage.active && existeDansLeCode;
  });
  return cartesActivees.map(([alias]) => alias);
}

/**
 * Les loups que la relique impose (Bâton d'or : le Loup voyante) et qu'aucun joueur assis n'a reçus.
 * Options s'en sert quand on change de relique (la distribution est alors à refaire), Préparer pour
 * savoir si la partie peut être lancée.
 * @param aliasRelique la relique à tester : par défaut celle des réglages, une autre avant de la choisir
 */
export function loupsManquants(donnees: Donnees, aliasRelique = donnees.relique): string[] {
  const imposes = RELIQUES[aliasRelique]?.loupsImposes ?? [];
  return imposes.filter(carte => !donnees.table.some(idJoueur => donnees.distribution[idJoueur] === carte));
}

/**
 * Nom de l'entrée dans le localStorage.
 * POURQUOI le suffixe ":v1" : si un jour la forme de Donnees change au point que les
 * anciennes données deviennent illisibles, il suffira de passer à ":v2" pour repartir
 * de zéro sans planter sur les vieilles données.
 */
const CLE = "loup-garou:donnees:v1";

/* -------------------------------------------------------------------------------------
 *  Valeurs par défaut
 * ------------------------------------------------------------------------------------- */

/**
 * Réglages d'une toute première utilisation : 8 joueurs, toutes les cartes activées.
 * Sert aussi de base pour compléter des données enregistrées incomplètes (voir charger()).
 */
function parDefaut(): Donnees {
  const noms = ["Alice", "Bob", "Chloé", "David", "Emma", "Hugo", "Inès", "Jules"];

  // Chaque nom devient un objet joueur avec un identifiant unique.
  // CONCEPT : map() renvoie un NOUVEAU tableau de même longueur, où chaque élément est
  // le résultat de la fonction. Ici : ["Alice", ...] → [{ id, nom: "Alice", image: "" }, ...]
  const joueurs: JoueurProfil[] = noms.map(nom => {
    const joueur: JoueurProfil = { id: nouvelId(), nom: nom, image: "" };
    return joueur;
  });

  // Une entrée de réglage par rôle connu du code, toutes activées.
  // CONCEPT : Object.fromEntries() fait l'inverse de Object.entries() :
  // il transforme une liste de paires [clé, valeur] en objet.
  //   étape 1 : LISTE_ROLES.map(...) → [["loup", { active: true }], ["voyante", { active: true }], ...]
  //   étape 2 : Object.fromEntries   → { loup: { active: true }, voyante: { active: true }, ... }
  const pairesAliasReglage = LISTE_ROLES.map(role => {
    const reglage: CarteReglage = { active: true };
    return [role.alias, reglage] as const; // "as const" : TypeScript garde le type exact de la paire
  });
  const cartes: Record<string, CarteReglage> = Object.fromEntries(pairesAliasReglage);

  // Au départ, tous les joueurs sont assis, dans l'ordre de la liste.
  const table = joueurs.map(joueur => joueur.id);

  return {
    joueurs: joueurs,
    cartes: cartes,
    table: table,
    distribution: {}, // aucune carte distribuée tant qu'on n'a pas cliqué "Distribuer"
    dureeDebat: 3,
    // ATTENTION : des réglages enregistrés avant ce champ n'ont pas de nbLoups.
    // charger() le complète avec cette valeur grâce à la fusion « ...defaut, ...lu ».
    nbLoups: 2,
    cartesFantomes: false,
    // Des réglages enregistrés avant le totem n'ont pas ce champ : charger() le complète avec cette valeur.
    totem: false,
    // Des réglages enregistrés avant l'option « Hybrides » n'ont pas ce champ : charger() le complète.
    hybrides: MODE_HYBRIDES_PAR_DEFAUT,
    choixHybride: true,
    priseDOtage: true,
    evenementsDesactives: [],
    // Le Pyramide de Chichén Itzá : aucun effet. Des réglages enregistrés avant les reliques n'ont pas ce champ :
    // charger() le complète avec cette valeur.
    // Désactivée par défaut : sans elle, un clic hors des cibles ne fait rien, comme avant.
    relique: RELIQUE_PAR_DEFAUT,
    verrou: false,
    // Un nouveau nom de champ, pour que les réglages enregistrés avec l'ancien (ficheAuClic, décoché par défaut)
    // ne cachent pas la page Manip : un champ absent prend cette valeur.
    ficheJoueur: true
  };
}

/* -------------------------------------------------------------------------------------
 *  Lecture et écriture
 * ------------------------------------------------------------------------------------- */

/**
 * Lit les réglages enregistrés et les complète avec les valeurs par défaut.
 * Appelée UNE fois par App.tsx, au premier rendu.
 * Garantit de toujours renvoyer un objet Donnees complet, même si le stockage est vide,
 * corrompu ou inaccessible.
 */
export function charger(): Donnees {
  const defaut = parDefaut();

  // POURQUOI un try/catch : localStorage peut lever une erreur (navigation privée,
  // stockage bloqué) et JSON.parse lève une erreur si le texte enregistré est abîmé.
  // Dans les deux cas, on repart des valeurs par défaut plutôt que de planter la page.
  try {
    const texteEnregistre = localStorage.getItem(CLE);

    // Rien d'enregistré : première visite.
    if (!texteEnregistre) {
      return defaut;
    }

    // ATTENTION : "as Partial<Donnees>" ne vérifie RIEN à l'exécution. C'est une promesse
    // faite à TypeScript ("fais-moi confiance, ça a cette forme"). Si le JSON contient
    // n'importe quoi, TypeScript ne le saura pas. Pour une vraie validation, on utiliserait
    // une bibliothèque comme Zod.
    const lu = JSON.parse(texteEnregistre) as Partial<Donnees>;

    // FLUX : fusion en trois couches, de la moins prioritaire à la plus prioritaire.
    //   1. ...defaut : toutes les valeurs par défaut ;
    //   2. ...lu     : écrasées par ce qui a été enregistré (joueurs, table, durée...) ;
    //   3. cartes    : fusionnées À PART, une clé à la fois.
    // POURQUOI fusionner les cartes à part : avec seulement "...lu", lu.cartes remplacerait
    // ENTIÈREMENT defaut.cartes. Un rôle ajouté dans le code après le dernier enregistrement
    // n'existerait alors pas dans les réglages. En fusionnant clé par clé, il garde sa
    // valeur par défaut (activé) et apparaît tout seul dans la page Options.
    const cartesFusionnees = { ...defaut.cartes, ...lu.cartes };

    // Le cas inverse : un rôle SUPPRIMÉ du code (ex. custom.ts) peut rester dans la distribution
    // enregistrée, et ROLES[alias] vaut alors undefined → page blanche. On jette la distribution :
    // l'oracle n'a qu'à redistribuer.
    const distributionLue = lu.distribution ?? {};
    const aliasDistribues = Object.values(distributionLue);
    const distributionValide = aliasDistribues.every(alias => ROLES[alias] !== undefined);

    const donnees: Donnees = {
      ...defaut,
      ...lu,
      cartes: cartesFusionnees,
      distribution: distributionValide ? distributionLue : {},
      // Distribution jetée (rôle supprimé du code) : la garder verrouillée bloquerait toute redistribution.
      verrou: distributionValide && lu.verrou === true,
      // Une relique supprimée du code depuis l'enregistrement : retour à la Pyramide de Chichén Itzá, comme pour les cartes.
      relique: lu.relique !== undefined && RELIQUES[lu.relique] ? lu.relique : RELIQUE_PAR_DEFAUT
    };
    return donnees;
  } catch {
    return defaut;
  }
}

/**
 * Enregistre tous les réglages d'un bloc.
 * Appelée par App.tsx à chaque changement de `donnees`.
 */
export function sauver(donnees: Donnees): void {
  try {
    const texte = JSON.stringify(donnees);
    localStorage.setItem(CLE, texte);
  } catch {
    // Stockage plein (images trop lourdes) ou indisponible : on n'interrompt pas l'utilisateur.
    // Le prototype continue à fonctionner en mémoire ; seul le prochain rechargement perdra les changements.
  }
}

/**
 * Fabrique un identifiant court, du genre "k3j9x0qa".
 * Appelée pour chaque nouveau joueur (ici et dans Options.tsx).
 */
export function nouvelId(): string {
  // Décomposition de l'astuce :
  //   Math.random()       → 0.7281374029...        un nombre au hasard entre 0 et 1
  //   .toString(36)       → "0.q7x3m2kd9..."        écrit en base 36 (chiffres 0-9 + lettres a-z)
  //   .slice(2, 10)       → "q7x3m2kd"              on retire "0." et on garde 8 caractères
  // ATTENTION : ce n'est pas un identifiant garanti unique, seulement très probablement
  // unique. Pour une dizaine de joueurs, le risque de collision est négligeable.
  // Alternative plus solide disponible dans les navigateurs récents : crypto.randomUUID().
  const nombreAuHasard = Math.random();
  const enBase36 = nombreAuHasard.toString(36);
  const identifiant = enBase36.slice(2, 10);
  return identifiant;
}

/* -------------------------------------------------------------------------------------
 *  Images choisies par l'utilisateur
 * ------------------------------------------------------------------------------------- */

/**
 * Lit un fichier image choisi par l'utilisateur et le réduit à `taille` pixels maximum
 * (sur son plus grand côté), puis renvoie l'image sous forme de data-URL
 * ("data:image/png;base64,iVBOR...") : une image entière écrite en texte, qu'on peut
 * mettre directement dans un <img src> ET enregistrer en JSON.
 *
 * Appelée par ChoixImage (Visuel.tsx).
 *
 * POURQUOI réduire : une photo de téléphone fait plusieurs Mo. Le localStorage est limité
 * à environ 5 Mo pour tout le site : sans réduction, deux ou trois photos suffiraient à le
 * remplir et sauver() échouerait silencieusement.
 *
 * FLUX : trois opérations asynchrones à la suite, chacune signalée par un "événement" :
 *   1. FileReader lit le fichier         → onload : on a une data-URL de l'image d'origine
 *   2. Image décode cette data-URL       → onload : on connaît sa largeur et sa hauteur
 *   3. un <canvas> redessine l'image en plus petit, puis on la ré-exporte en data-URL
 *
 * CONCEPT : transformer des "callbacks" en promesse.
 * FileReader et Image ne renvoient pas de promesse : ils appellent une fonction (onload,
 * onerror) quand ils ont fini. En les enveloppant dans `new Promise((resolve, reject) => ...)`,
 * on obtient une fonction qu'on peut attendre avec `await` :
 *   - appeler resolve(valeur) termine la promesse avec succès ;
 *   - appeler reject(erreur) la termine en erreur (le await lèvera alors une exception).
 */
export function lireImage(fichier: File, taille = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const lecteur = new FileReader();

    // Étape 1 ratée : le fichier n'a pas pu être lu.
    lecteur.onerror = () => {
      reject(lecteur.error);
    };

    // Étape 1 réussie : le fichier est lu, on passe au décodage de l'image.
    lecteur.onload = () => {
      const img = new Image();

      // Étape 2 ratée : le fichier n'est pas une image valide.
      img.onerror = () => {
        reject(new Error("Image illisible"));
      };

      // Étape 2 réussie : on connaît les dimensions, on peut redimensionner.
      img.onload = () => {
        const plusGrandCote = Math.max(img.width, img.height);

        // Facteur de réduction. Math.min(1, ...) : on ne fait que RÉDUIRE.
        // Une petite image de 100 px donnerait 256 / 100 = 2.56 : on garde 1 (taille d'origine).
        const echelle = Math.min(1, taille / plusGrandCote);

        // Étape 3 : on redessine l'image dans un canvas aux nouvelles dimensions.
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * echelle);
        canvas.height = Math.round(img.height * echelle);

        // ATTENTION : getContext("2d") peut renvoyer null (si le navigateur refuse le canvas).
        // Le "!" dit à TypeScript "ce n'est pas null". C'est un pari raisonnable pour un
        // canvas qu'on vient de créer, mais ce serait un plantage si le pari était faux.
        const contexte2d = canvas.getContext("2d")!;
        contexte2d.drawImage(img, 0, 0, canvas.width, canvas.height);

        // On ré-exporte le contenu du canvas en texte, et la promesse se termine avec succès.
        const imageReduite = canvas.toDataURL("image/png");
        resolve(imageReduite);
      };

      // Ce qui déclenche l'étape 2 : donner la data-URL lue à l'objet Image.
      // lecteur.result est typé "string | ArrayBuffer" ; avec readAsDataURL, c'est forcément une string.
      img.src = lecteur.result as string;
    };

    // Ce qui déclenche l'étape 1. Tout le reste se passe dans les onload ci-dessus.
    // ATTENTION : cette ligne est volontairement APRÈS la définition de onload et onerror,
    // pour que les fonctions soient en place avant que la lecture ne commence.
    lecteur.readAsDataURL(fichier);
  });
}

/**
 * LE VERROU des rôles : ce que les réglages deviennent quand on veut les changer alors que `avant.verrou` est mis.
 * La distribution, le nombre de loups et les joueurs assis restent ; tout le reste (débat, relique, images,
 * noms, places autour de la table) change librement. Appelée par App.tsx sur CHAQUE modification.
 *
 * POURQUOI ici, en plus des boutons grisés : « quoi qu'il arrive ». Les boutons préviennent l'oracle ; cette
 * fonction garantit la règle, même pour un bouton ajouté demain qui oublierait le verrou.
 * PATTERN : fonction pure (mêmes entrées, même sortie, rien de modifié), donc testable sans navigateur.
 * ATTENTION : retirer le verrou (apres.verrou false) est toujours permis, sinon on ne pourrait plus en sortir.
 */
export function respecterLeVerrou(avant: Donnees, apres: Donnees): Donnees {
  if (!avant.verrou || !apres.verrou) return apres;
  // Échanger deux places garde les mêmes joueurs assis : permis. En ajouter ou en retirer un : non.
  const memesAssis = apres.table.length === avant.table.length && avant.table.every(id => apres.table.includes(id));
  // Un joueur assis supprimé des réglages est remis : sa carte lui reste attribuée.
  const disparus = avant.joueurs.filter(j => avant.table.includes(j.id) && !apres.joueurs.some(a => a.id === j.id));
  return {
    ...apres,
    joueurs: disparus.length ? [...apres.joueurs, ...disparus] : apres.joueurs,
    table: memesAssis ? apres.table : avant.table,
    distribution: avant.distribution,
    nbLoups: avant.nbLoups
  };
}

/**
 * Les réglages après « Activer » dans la modale Difficulté : le mélange remplace les cartes activées, le nombre
 * de loups, les options, la relique et les événements retirés. Le reste (joueurs, table, titres et images des
 * cartes, durée du débat, fiche du joueur) ne change pas.
 * PATTERN : fonction pure, comme respecterLeVerrou : testable sans navigateur.
 * POURQUOI vider la distribution : les cartes distribuées ne sont peut-être plus activées. Préparer redistribuera.
 * ATTENTION : la modale refuse d'activer quand les rôles sont verrouillés. Le verrou garderait l'ancienne
 * distribution et l'ancien nombre de loups, en désaccord avec les nouvelles cartes.
 */
export function appliquerMelange(donnees: Donnees, melange: Melange): Donnees {
  // CONCEPT : Object.fromEntries reconstruit l'objet des cartes à partir de paires [alias, réglage]. Chaque
  // réglage est copié (titre et image gardés) ; seule la case « active » change.
  const cartes = Object.fromEntries(LISTE_ROLES.map(role => {
    const reglage = donnees.cartes[role.alias] ?? { active: true };
    return [role.alias, { ...reglage, active: melange.cartes.includes(role.alias) }];
  }));
  return {
    ...donnees,
    ...melange.options,
    cartes,
    nbLoups: melange.nbLoups,
    relique: melange.relique,
    evenementsDesactives: melange.evenementsDesactives,
    distribution: {}
  };
}

/* -------------------------------------------------------------------------------------
 *  La partie en cours
 * ------------------------------------------------------------------------------------- */

/**
 * Une entrée à part des réglages : la partie, en cours ou terminée, pour la reprendre si la page se recharge (téléphone
 * mis en veille, onglet fermé par le navigateur…).
 * POURQUOI à part : les réglages durent d'une soirée à l'autre ; la partie, elle, est effacée par « Nouvelle partie ».
 * Et une partie abîmée (version du code plus ancienne) ne doit pas emporter les réglages avec elle.
 */
const CLE_PARTIE = "loup-garou:partie:v1";

/** Enregistre la partie (sa forme simple, Partie.sauvegarde()), ou l'efface avec null. */
export function ecrirePartie(sauvegarde: Record<string, unknown> | null): void {
  try {
    if (sauvegarde) localStorage.setItem(CLE_PARTIE, JSON.stringify(sauvegarde));
    else localStorage.removeItem(CLE_PARTIE);
  } catch {
    // Stockage plein ou bloqué : la partie continue en mémoire, seule la reprise sera impossible.
  }
}

const CLE_MINUTEUR = "loup-garou:minuteur:v1";

/**
 * Où en est le minuteur en cours (débat, ou carte de nuit comme la Réunion des amoureux) : de quoi le reprendre,
 * avec le compte de la braise, après un rechargement. Un seul minuteur tourne à la fois : une seule clé suffit.
 * @property tour, debut le moment concerné : le tour et l'index du journal où la phase a commencé (Partie.debutPhase).
 *           Un autre débat (le lendemain, une plaidoirie) n'a pas le même début : son minuteur repart à neuf.
 * @property carte    la nuit, la carte dont c'est le minuteur ; absente pour le débat
 * @property ecoule   secondes réellement écoulées, hors pauses (la braise compte en ces secondes)
 * @property restantes secondes affichées par le minuteur (« +1 min » compris)
 */
export interface MinuteurEnregistre { tour: number; debut: number; carte?: string; ecoule: number; restantes: number }

/**
 * Enregistre l'état du minuteur, ou l'efface avec null.
 * POURQUOI une clé à part, et pas un champ de la Partie : le minuteur avance chaque seconde. Réécrire toute la
 * partie (et redessiner App) à chaque seconde coûterait pour rien ; ici, quelques octets.
 */
export function ecrireMinuteur(minuteur: MinuteurEnregistre | null): void {
  try {
    if (minuteur) localStorage.setItem(CLE_MINUTEUR, JSON.stringify(minuteur));
    else localStorage.removeItem(CLE_MINUTEUR);
  } catch {
    // Stockage plein ou bloqué : après un rechargement, le minuteur repartira de sa durée complète.
  }
}

/** L'état enregistré de CE minuteur (même tour, même début, même carte), ou undefined : il repart à neuf. */
export function lireMinuteur(tour: number, debut: number, carte?: string): MinuteurEnregistre | undefined {
  try {
    const minuteur = JSON.parse(localStorage.getItem(CLE_MINUTEUR) ?? "null") as MinuteurEnregistre | null;
    const memeMoment = minuteur && minuteur.tour === tour && minuteur.debut === debut && minuteur.carte === carte;
    return memeMoment ? minuteur : undefined;
  } catch {
    return undefined;
  }
}

/** La partie enregistrée, en forme simple, ou null. Partie.restaurer() la remet en état. */
export function lirePartie(): Record<string, unknown> | null {
  try {
    const texte = localStorage.getItem(CLE_PARTIE);
    return texte ? JSON.parse(texte) : null;
  } catch {
    return null;
  }
}

/**
 * La pile « Annuler » de la partie en cours, pour qu'un rechargement ne l'efface pas.
 * POURQUOI une troisième entrée, et pas dans celle de la partie : la pile pèse jusqu'à 40 fois la partie. Si
 * elle ne tient pas dans le stockage, c'est elle qu'on raccourcit ; la partie, elle, est déjà enregistrée.
 */
const CLE_ANNULER = "loup-garou:annuler:v1";

/** Une marche de la pile, prête à enregistrer : la phrase d'annonce et la partie en JSON (déjà converti). */
export interface MarcheEnregistree {
  annonce: string;
  texte: string; // JSON.stringify(partie.sauvegarde())
}

/**
 * Enregistre la pile, de la plus ancienne marche à la plus récente.
 * ATTENTION : le stockage du navigateur est limité (environ 5 Mo pour tout le site, images comprises). Trop
 * lourde, la pile perd sa moitié la plus ANCIENNE et l'on réessaie : les dernières étapes sont celles qu'on annule.
 * POURQUOI assembler le JSON à la main : chaque marche est déjà du texte (App le garde en cache, voir App.tsx).
 * Le re-parser pour le re-sérialiser dans un grand JSON.stringify coûterait autant que tout reconvertir.
 */
export function ecrireAnnulations(marches: MarcheEnregistree[]): void {
  let gardees = marches;
  while (true) {
    try {
      if (gardees.length === 0) {
        localStorage.removeItem(CLE_ANNULER);
        return;
      }
      const texte = "[" + gardees.map(m => `{"annonce":${JSON.stringify(m.annonce)},"partie":${m.texte}}`).join(",") + "]";
      localStorage.setItem(CLE_ANNULER, texte);
      return;
    } catch {
      // Plein : on retire la moitié la plus ancienne. Avec une seule marche qui ne tient pas, on renonce (0).
      gardees = gardees.slice(Math.ceil(gardees.length / 2));
      if (gardees.length === 0) {
        try { localStorage.removeItem(CLE_ANNULER); } catch { /* stockage bloqué : rien à faire */ }
        return;
      }
    }
  }
}

/** La pile enregistrée, chaque partie en forme simple, ou [] (rien, ou illisible). */
export function lireAnnulations(): { annonce: string; partie: Record<string, unknown> }[] {
  try {
    const texte = localStorage.getItem(CLE_ANNULER);
    return texte ? JSON.parse(texte) : [];
  } catch {
    return [];
  }
}
