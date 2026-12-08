import type { Partie } from "../partie";
import type { Joueur, Relique } from "../types";
import { loupsVivants } from "./outils";

type Vent = "nord" | "est" | "sud" | "ouest";

/** Les quatre zones, dans le sens des aiguilles d'une montre depuis le haut de la table. */
const VENTS: Vent[] = ["nord", "est", "sud", "ouest"];
const NOMS: Record<Vent, string> = { nord: "Le vent du nord", est: "Le vent d'est", sud: "Le vent du sud", ouest: "Le vent d'ouest" };

/**
 * QUENA DE WAYRA [loups] : chaque nuit, après leur vote, les loups choisissent où souffle Wayra, le vent.
 * Au vote du jour, personne ne peut voter contre les joueurs de cette zone. Chaque vent ne souffle
 * qu'une fois : au bout de quatre nuits, la flûte se brise.
 *
 * Déroulé (même mécanique que la Larme d'Ixchel) :
 *   1. apresCarte() : juste après la carte des loups, une décision URGENTE de la relique, OBLIGATOIRE
 *      (pas d'option « non ») tant qu'il reste un vent ;
 *   2. decision() : une option par vent restant, avec les vivants de sa zone ;
 *   3. agir() : le tag « vent » aux vivants de la zone, jusqu'à la fin de l'aube suivante (donc pendant le
 *      vote du jour). Partie.voter() le refuse, l'interface rend leur siège non cliquable ;
 *   4. rappelsDuVote() : l'oracle annonce le vent au moment du vote, pas avant (le village débat sans savoir).
 *
 * GÉOMÉTRIE : la table est coupée par ses deux diagonales (axes nord-ouest/sud-est et nord-est/sud-ouest).
 * Le siège i sur n est à la fraction i / n du tour, en partant du haut (le CONTRAT de Table.tsx, voir
 * Relique.separation). Le nord va de -1/8 à +1/8 du tour, l'est de 1/8 à 3/8, etc.
 * ATTENTION : à 8 ou 16 joueurs, des sièges tombent pile sur un axe ; ils comptent dans la zone suivante
 * (sens horaire). À 8 joueurs, cela donne exactement deux joueurs par zone.
 */
function zoneDuSiege(index: number, nombre: number): Vent {
  // CONCEPT : (index / nombre + 1/8) × 4 donne le numéro du quart de tour, décalé d'un huitième pour que le
  // nord soit centré en haut. Écrit en entiers, (8 × index + nombre) / (2 × nombre), pour qu'un siège pile
  // sur un axe donne un entier EXACT, sans erreur d'arrondi des nombres à virgule.
  return VENTS[Math.floor((8 * index + nombre) / (2 * nombre)) % 4];
}

/** Les vivants assis dans la zone de ce vent (les morts gardent leur siège, mais ne sont plus votables). */
function vivantsDeLaZone(partie: Partie, vent: Vent): Joueur[] {
  const nombre = partie.joueurs.length;
  return partie.joueurs.filter((joueur, index) => joueur.vivant && zoneDuSiege(index, nombre) === vent);
}

function ventsSouffles(partie: Partie): Vent[] {
  return partie.etatRelique.ventsSouffles ?? [];
}

const noms = (joueurs: Joueur[]) => joueurs.map(joueur => joueur.nom).join(", ") || "personne";

const quenaDeWayra: Relique = {
  alias: "quena-de-wayra",
  titre: "Quena de Wayra",
  image: "🌬️",
  camp: "loups",
  description: "La flûte des Andes réveille Wayra, le vent. Chaque nuit, les loups le font souffler sur un quart de la table : au vote, personne ne peut voter contre ces joueurs. Chaque vent ne souffle qu'une fois.",
  explication: [
    "La table est coupée en quatre zones par ses deux diagonales : le nord (en haut), l'est (à droite), le sud et l'ouest.",
    "Chaque nuit, une fois leur victime choisie, les loups votent une seconde fois : vers quelle zone souffle le vent ? C'est obligatoire tant qu'il reste un vent.",
    "Au moment du vote du jour, l'oracle annonce le vent : personne ne peut voter contre les joueurs de cette zone.",
    "Chaque vent ne souffle qu'une fois. Au bout de quatre nuits, la flûte se brise.",
    "Un joueur assis pile sur une diagonale (à 8 ou 16 joueurs) compte dans la zone suivante, dans le sens des aiguilles d'une montre. L'application donne les noms de chaque zone : l'oracle n'a rien à mesurer.",
    "Si les loups ne se réveillent pas (une nuit où ils ne peuvent pas jouer), le vent ne souffle pas."
  ],

  apresCarte(partie, alias) {
    return alias === "loup" && ventsSouffles(partie).length < VENTS.length;
  },

  porteurs: loupsVivants,

  decision(partie) {
    const restants = VENTS.filter(vent => !ventsSouffles(partie).includes(vent));
    return {
      message: "Les loups votent une seconde fois : où souffle Wayra ? Au vote de demain, personne ne pourra voter contre les joueurs de cette zone. Chaque vent ne souffle qu'une fois.",
      choix: restants.map(vent => ({ id: vent, label: `${NOMS[vent]} : ${noms(vivantsDeLaZone(partie, vent))}`, cible: "aucune" }))
    };
  },

  agir(choix, partie) {
    const vent = choix.id as Vent;
    partie.etatRelique.ventsSouffles = [...ventsSouffles(partie), vent];
    partie.etatRelique.tourDuVent = partie.tour;
    // "aube_suivante" : le tag survit à l'aube qui suit cette nuit et tient pendant tout le jour (vote compris).
    return { donner: vivantsDeLaZone(partie, vent).map(joueur => ({ tag: "vent", a: joueur.id, meta: { expire: "aube_suivante" as const } })) };
  },

  rappelsDuVote(partie) {
    if (partie.etatRelique.tourDuVent !== partie.tour) return [];
    const souffles = ventsSouffles(partie);
    const vent = souffles[souffles.length - 1];
    const rappels = [`Annoncez : ${NOMS[vent].toLowerCase()} souffle. Personne ne peut voter contre ${noms(partie.joueursAvecTag("vent"))}.`];
    if (souffles.length === VENTS.length) rappels.push("C'était le dernier vent : la quena de Wayra se brise.");
    return rappels;
  }
};

export default quenaDeWayra;
