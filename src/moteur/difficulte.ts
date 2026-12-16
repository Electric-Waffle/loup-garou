/* =====================================================================================
 *  difficulte.ts — la note de difficulté de chaque élément réglable, et le générateur de mélanges
 * =====================================================================================
 *
 *  Rôle : fournir au bouton « Difficulté » de la page Options un mélange tout prêt (cartes activées,
 *  options, relique, événements) pour un niveau et un nombre de joueurs. Les notes et leurs raisons sont
 *  expliquées dans docs/difficulte-cartes.md ; ce fichier en est la version exécutable.
 *
 *  Déroulé de genererMelange() :
 *    1. les OPTIONS : une valeur au hasard parmi celles sous le seuil du niveau. Elles passent d'abord, car
 *       elles changent la note des cartes (choix de camp, mode des hybrides, prise d'otage) ;
 *    2. la RELIQUE : une au hasard sous le seuil. Elle peut imposer une carte (Bâton d'or) ou en rendre
 *       d'autres inutiles (Codex de Maní) ;
 *    3. les CARTES : on note chaque carte avec les options tirées, on garde celles sous le seuil, puis on en
 *       tire autant que le niveau le demande, par camp. Le tirage est refait plusieurs fois, et l'on garde le
 *       plus proche de la note moyenne visée, sans partie jouée d'avance ;
 *    4. les ÉVÉNEMENTS : on retire ceux au-dessus du seuil, et ceux dont les cartes nécessaires manquent.
 *
 *  PATTERN : table de données + fonctions pures. Les notes sont des données (des objets), le générateur
 *  une fonction pure qui reçoit son hasard en paramètre : même graine, même mélange. C'est ce qui rend
 *  « Régénérer » trivial (on rappelle la fonction) et les tests reproductibles (hasard à graine).
 *  POURQUOI dans le moteur et pas dans l'interface : rien ici ne dépend de React ni du stockage du
 *  navigateur. Les tests le font tourner sur des milliers de tirages sans page.
 * ===================================================================================== */

import { hybridesQuiPeuventBasculer, melanger, partieJoueeDAvance, type Aleatoire } from "./distribution";
import { LISTE_EVENEMENTS } from "./evenements";
import type { ModeHybrides } from "./hybrides";
import { LISTE_RELIQUES, RELIQUES } from "./reliques";
import { LISTE_ROLES, ROLES } from "./roles";

/* -------------------------------------------------------------------------------------
 *  Les niveaux
 * ------------------------------------------------------------------------------------- */

export type Niveau = "facile" | "moyen" | "difficile" | "complete";

export interface DefinitionNiveau {
  niveau: Niveau;
  titre: string;
  /** Note maximale d'un élément (carte, valeur d'option, relique, événement). */
  seuil: number;
  /** Note moyenne visée des cartes spéciales activées : le tirage le plus proche est gardé. undefined : aucune. */
  moyenneVisee?: number;
  /** Part des places du village occupées par des cartes spéciales (le reste : Villageois). */
  partDuVillage: number;
  /** Combien de cartes spéciales des loups activer, selon le nombre de loups. */
  loupsSpeciaux: (nbLoups: number) => number;
  /** Un solitaire (Fou, Skinwalker, Aberration) peut-il être tiré ? */
  solitaire: boolean;
  /** Cartes activées EN PLUS des places : hors jeu, pour le Loup savant et les cartes fantômes. */
  enPlus: number;
}

/**
 * POURQUOI une liste ordonnée : la modale affiche les niveaux dans cet ordre, et « chaque niveau contient le
 * précédent » se lit directement (seuils croissants).
 * ATTENTION : `enPlus` n'a d'effet que si les cartes spéciales dépassent les places. Préparer (composer)
 * distribue TOUTES les cartes spéciales activées tant qu'il y a de la place : en Facile, une carte en plus
 * serait distribuée, pas mise hors jeu. D'où 0 jusqu'au niveau Moyen.
 */
export const NIVEAUX: DefinitionNiveau[] = [
  { niveau: "facile", titre: "Facile", seuil: 3, moyenneVisee: 2.5, partDuVillage: 1 / 3, loupsSpeciaux: () => 1, solitaire: false, enPlus: 0 },
  { niveau: "moyen", titre: "Moyen", seuil: 5, moyenneVisee: 3.5, partDuVillage: 1 / 2, loupsSpeciaux: n => Math.max(1, Math.ceil(n / 2)), solitaire: true, enPlus: 0 },
  { niveau: "difficile", titre: "Difficile", seuil: 7, moyenneVisee: 4.5, partDuVillage: 2 / 3, loupsSpeciaux: n => n + 1, solitaire: true, enPlus: 1 },
  { niveau: "complete", titre: "Complète", seuil: 10, moyenneVisee: 5.5, partDuVillage: 1, loupsSpeciaux: n => n + 2, solitaire: true, enPlus: 3 }
];

export function definitionDuNiveau(niveau: Niveau): DefinitionNiveau {
  return NIVEAUX.find(d => d.niveau === niveau) ?? NIVEAUX[1];
}

/* -------------------------------------------------------------------------------------
 *  Les notes
 * ------------------------------------------------------------------------------------- */

/** Les options qui se tirent, sous la forme où Options les enregistre. */
export interface OptionsTirees {
  choixHybride: boolean;
  hybrides: ModeHybrides;
  priseDOtage: boolean;
  totem: boolean;
  cartesFantomes: boolean;
}

/**
 * La note propre de chaque valeur d'option : ce que la table doit comprendre EN PLUS quand elle est mise.
 * POURQUOI des notes de mode plus hautes que dans la doc d'origine (cannibales 4, éveillés 6) : elles
 * servent ici de FILTRE de niveau. Facile n'autorise que « frères de meute », Moyen ajoute cannibales et
 * masqués, Difficile ajoute éveillés (voir docs/difficulte-cartes.md, section 3).
 */
export const NOTES_OPTIONS = {
  choixHybride: { false: 0, true: 6 },
  hybrides: { freres: 1, cannibales: 4, masques: 4, eveilles: 6 } as Record<ModeHybrides, number>,
  priseDOtage: { false: 0, true: 9 },
  totem: { false: 0, true: 3 },
  cartesFantomes: { false: 0, true: 0 }
};

/** Ce que le mode des hybrides ajoute aux cartes du camp des loups qui ne sont pas de vrais loups. */
export const AJOUT_DU_MODE: Record<ModeHybrides, number> = { freres: 0, cannibales: 1, masques: 1, eveilles: 2 };

/**
 * Une note fixe, ou calculée d'après les options tirées.
 * CONCEPT : type union. TypeScript oblige à distinguer les deux cas avant usage (voir noteDeLaCarte) :
 * `typeof note === "number"` RÉTRÉCIT le type dans chaque branche.
 */
type Note = number | ((options: OptionsTirees) => number);

export const NOTES_CARTES: Record<string, Note> = {
  // Village
  villageois: 0,
  chasseur: 2,
  voyante: 2,
  hurleur: 2,
  salvateur: 3,
  paysan: 3,
  fetard: 3,
  sorciere: 4,
  ancien: 4,
  batisseur: 4,
  stratege: 4,
  cupidon: 5,
  marchand: 5,
  sourcier: 6,
  pleureuse: 6,
  arlequin: 6,
  fee: o => (o.choixHybride ? 5 : 3),
  pretre: o => (o.choixHybride ? 5 : 3),
  rat: o => (o.choixHybride ? 6 : 5),
  "beau-parleur": o => (o.choixHybride ? 8 : 7),
  conquistador: o => (o.priseDOtage ? 9 : 3),
  // Loups
  loup: 1,
  "loup-vampire": 2,
  "loup-voyante": 3,
  "loup-savant": 3,
  "loup-demon": 3,
  "loup-amoureux": 4,
  "loup-barbare": 5,
  "loup-salamandre": 5,
  "loup-succube": 6,
  "loup-hypnotiseur": 6,
  "pretre-impur": o => 3 + AJOUT_DU_MODE[o.hybrides],
  "rat-garou": o => 4 + AJOUT_DU_MODE[o.hybrides],
  alux: o => 4 + AJOUT_DU_MODE[o.hybrides],
  "faux-parleur": o => 7 + AJOUT_DU_MODE[o.hybrides],
  // Solitaires
  fou: 4,
  skinwalker: 8,
  aberration: 9
};

export const NOTES_RELIQUES: Record<string, number> = {
  "temple-divin": 0,
  "hache-de-guerre": 2,
  "oeil-de-l-oracle": 2,
  "masque-de-rumeurs": 2,
  "fontaine-de-fee": 3,
  "encens-de-verite": 3,
  "sifflet-de-la-mort": 3,
  "toison-d-or": 3,
  "larme-de-lune": 3,
  "ecaille-de-quetzalcoatl": 4,
  "graal-de-sang": 4,
  "baton-de-manco-capac": 4,
  "codex-de-mani": 5,
  "boussole-des-morts": 6,
  "quena-de-wayra": 6,
  "domaine-des-ombres": 7
};

export const NOTES_EVENEMENTS: Record<string, number> = {
  soleil: 0,
  baillon: 1, tenebres: 1, carnaval: 1, "baton-de-parole": 1, murmures: 1, "bouche-cousue": 1, "fete-automne": 1,
  urgence: 1, passation: 1,
  "fete-hiver": 2, "fete-ete": 2, "fete-printemps": 2, treve: 2, "sauf-conduit": 2, soupcon: 2, "coup-double": 2,
  "marche-noir": 2,
  "demon-des-nombres": 3, sablier: 3, benediction: 3, contagion: 3, "clair-de-lune": 3, ultimatum: 3,
  pantomime: 4, "fete-quatre-saisons": 4, roulotte: 4, "esprit-de-la-justice": 4,
  "coupe-de-chocolat": 5,
  "roulotte-malefique": 6, "jeux-de-la-mort": 6, "patate-chaude": 6
};

/**
 * Les événements qui ne servent qu'avec une de ces cartes. Sans elles, le générateur les retire.
 * RÉUTILISABLE : un nouvel événement lié à une carte s'ajoute ici, sans toucher au générateur.
 */
export const EVENEMENTS_DEPENDANTS: Record<string, string[]> = {
  "marche-noir": ["sorciere", "loup-hypnotiseur"],
  "clair-de-lune": ["voyante", "loup-voyante"]
};

/** Les cartes qu'une relique rend inutiles : le générateur ne les tire pas avec elle. */
const CARTES_INUTILES_AVEC: Record<string, string[]> = {
  // Les cartes des morts ne sont plus révélées : le Fêtard ne sait plus qu'un loup est mort, le Barbare
  // ne sait plus qu'un innocent l'est.
  "codex-de-mani": ["fetard", "loup-barbare"]
};

/** La note d'une carte avec ces options. Une carte inconnue vaut 10 : elle ne sort qu'en partie complète. */
export function noteDeLaCarte(alias: string, options: OptionsTirees): number {
  const note = NOTES_CARTES[alias];
  if (note === undefined) return 10;
  return typeof note === "number" ? note : note(options);
}

/* -------------------------------------------------------------------------------------
 *  Le mélange
 * ------------------------------------------------------------------------------------- */

export interface Melange {
  niveau: Niveau;
  nbJoueurs: number;
  nbLoups: number;
  /** Les alias des cartes à activer, Loup-Garou et Villageois compris. */
  cartes: string[];
  options: OptionsTirees;
  relique: string;
  /** Les événements à retirer du tirage (jamais le Soleil). */
  evenementsDesactives: string[];
  /** Note moyenne des cartes spéciales activées, pour l'affichage. */
  noteMoyenne: number;
}

/** Combien de tirages de cartes on essaie avant de garder le meilleur. */
const ESSAIS = 60;

/** Un loup pour quatre joueurs environ : 1 jusqu'à 7, 2 jusqu'à 11, 3 jusqu'à 15, 4 au-delà. */
export function loupsPour(nbJoueurs: number): number {
  if (nbJoueurs <= 7) return 1;
  if (nbJoueurs <= 11) return 2;
  if (nbJoueurs <= 15) return 3;
  return 4;
}

/**
 * Tire un mélange pour ce niveau et ce nombre de joueurs.
 * @param aleatoire le hasard, Math.random par défaut ; les tests passent un hasard à graine.
 * FLUX : appelée par la modale Difficulte.tsx à l'ouverture, à chaque changement de niveau ou de nombre de
 * joueurs, et par « Régénérer ». Le résultat n'est appliqué aux réglages que par « Activer » (stockage.ts).
 */
export function genererMelange(niveau: Niveau, nbJoueurs: number, aleatoire: Aleatoire = Math.random): Melange {
  const definition = definitionDuNiveau(niveau);
  const options = tirerLesOptions(definition.seuil, aleatoire);
  const relique = unParmi(LISTE_RELIQUES.map(r => r.alias).filter(alias => (NOTES_RELIQUES[alias] ?? 10) <= definition.seuil), aleatoire);
  const nbLoups = loupsPour(nbJoueurs);
  const cartes = tirerLesCartes(definition, nbJoueurs, nbLoups, options, relique, aleatoire);
  return {
    niveau,
    nbJoueurs,
    nbLoups,
    cartes,
    options,
    relique,
    evenementsDesactives: evenementsARetirer(definition.seuil, cartes),
    noteMoyenne: moyenneDesSpeciales(cartes, options)
  };
}

/** Une valeur au hasard par option, parmi celles dont la note ne dépasse pas le seuil. */
function tirerLesOptions(seuil: number, aleatoire: Aleatoire): OptionsTirees {
  // CONCEPT : Object.entries sur un Record donne des paires [clé, note] ; on garde les clés permises.
  const permises = (notes: Record<string, number>) => Object.entries(notes).filter(([, note]) => note <= seuil).map(([valeur]) => valeur);
  const booleen = (notes: Record<string, number>) => unParmi(permises(notes), aleatoire) === "true";
  return {
    choixHybride: booleen(NOTES_OPTIONS.choixHybride),
    hybrides: unParmi(permises(NOTES_OPTIONS.hybrides), aleatoire) as ModeHybrides,
    priseDOtage: booleen(NOTES_OPTIONS.priseDOtage),
    totem: booleen(NOTES_OPTIONS.totem),
    // Ne demande rien aux joueurs et cache les cartes absentes : toujours mis (voir la doc).
    cartesFantomes: true
  };
}

/**
 * Les cartes à activer. Tire ESSAIS fois et garde le meilleur tirage : sans partie jouée d'avance, et le plus
 * proche de la note moyenne visée.
 * POURQUOI « tirer puis choisir » plutôt qu'un tirage pondéré : la contrainte porte sur la MOYENNE de tout le
 * tirage, pas sur chaque carte. Un tirage pondéré carte par carte ne la garantit pas ; comparer quelques
 * dizaines de tirages entiers, si (ils coûtent quelques microsecondes chacun).
 */
function tirerLesCartes(
  definition: DefinitionNiveau, nbJoueurs: number, nbLoups: number, options: OptionsTirees, relique: string, aleatoire: Aleatoire
): string[] {
  const imposees = RELIQUES[relique]?.loupsImposes ?? [];
  const inutiles = CARTES_INUTILES_AVEC[relique] ?? [];
  const possible = (alias: string) => !inutiles.includes(alias) && noteDeLaCarte(alias, options) <= definition.seuil;

  // FLUX : LISTE_ROLES (et non ROLES) : les étapes de la nuit (Réunion, Conciliabule) ne sont pas des cartes.
  const speciales = LISTE_ROLES.map(r => r.alias).filter(alias => alias !== "loup" && alias !== "villageois" && possible(alias));
  const loups = speciales.filter(alias => ROLES[alias].camp === "loups" && !imposees.includes(alias));
  const village = speciales.filter(alias => ROLES[alias].camp === "village");
  const solitaires = speciales.filter(alias => ROLES[alias].camp !== "village" && ROLES[alias].camp !== "loups");

  const placesDuVillage = nbJoueurs - nbLoups;
  const nbLoupsSpeciaux = Math.max(0, definition.loupsSpeciaux(nbLoups) - imposees.length);
  const nbVillage = Math.min(village.length, Math.round(placesDuVillage * definition.partDuVillage) + definition.enPlus);

  let meilleur: { cartes: string[]; ecart: number } | undefined;
  for (let essai = 0; essai < ESSAIS; essai++) {
    // Un solitaire prend une place du village : composer() le range avec les spéciales du village.
    const solitaire = definition.solitaire && solitaires.length && aleatoire() < 0.5 ? [unParmi(solitaires, aleatoire)] : [];
    const tirees = [
      ...imposees,
      ...melanger(loups, aleatoire).slice(0, nbLoupsSpeciaux),
      ...solitaire,
      ...melanger(village, aleatoire).slice(0, Math.max(0, nbVillage - solitaire.length))
    ];
    const cartes = ["loup", "villageois", ...tirees];
    if (estJoueeDAvance(cartes, nbJoueurs, nbLoups, options)) continue;
    const moyenne = moyenneDesSpeciales(cartes, options);
    const ecart = definition.moyenneVisee === undefined ? 0 : Math.abs(moyenne - definition.moyenneVisee);
    if (!meilleur || ecart < meilleur.ecart) meilleur = { cartes, ecart };
    if (ecart === 0) break;
  }
  // Aucun tirage valable (très petite table avec beaucoup d'hybrides) : le Loup-Garou et les Villageois seuls.
  return meilleur?.cartes ?? ["loup", "villageois", ...imposees];
}

/**
 * Le pire cas de Préparer : tous les hybrides activés qui peuvent basculer sont distribués et basculent.
 * ATTENTION : on compte au plus les places du village, puisqu'ils ne peuvent pas être plus nombreux.
 */
function estJoueeDAvance(cartes: string[], nbJoueurs: number, nbLoups: number, options: OptionsTirees): boolean {
  const basculeurs = hybridesQuiPeuventBasculer(cartes, options.choixHybride).slice(0, nbJoueurs - nbLoups);
  return partieJoueeDAvance(nbJoueurs, nbLoups, basculeurs) !== undefined;
}

function moyenneDesSpeciales(cartes: string[], options: OptionsTirees): number {
  const notes = cartes.filter(alias => alias !== "loup" && alias !== "villageois").map(alias => noteDeLaCarte(alias, options));
  // CONCEPT : reduce additionne les notes en partant de 0 ; une liste vide donne donc 0, sans division par zéro.
  return notes.length ? notes.reduce((somme, note) => somme + note, 0) / notes.length : 0;
}

/** Les événements au-dessus du seuil, et ceux dont aucune carte nécessaire n'est activée. Jamais le Soleil. */
function evenementsARetirer(seuil: number, cartes: string[]): string[] {
  return LISTE_EVENEMENTS.map(e => e.alias).filter(alias => {
    if (alias === "soleil") return false;
    const tropDur = (NOTES_EVENEMENTS[alias] ?? 10) > seuil;
    const necessaires = EVENEMENTS_DEPENDANTS[alias];
    const sansSesCartes = necessaires !== undefined && !necessaires.some(carte => cartes.includes(carte));
    return tropDur || sansSesCartes;
  });
}

function unParmi<T>(liste: T[], aleatoire: Aleatoire): T {
  return liste[Math.floor(aleatoire() * liste.length)];
}
