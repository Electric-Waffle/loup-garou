import type { Role } from "../types";

/**
 * LOUP BARBARE : un loup solitaire. Il ne se réveille PAS avec la meute (pas de rejoint), donc les
 * autres loups ignorent qu'il est des leurs. Mais quand le village se trompe, il frappe.
 *
 * Déroulé :
 *   1. apresVote() : si le village vient d'éliminer un joueur hors du camp des loups, il retient
 *      dans sa memoire que la NUIT SUIVANTE (tour + 1) est une nuit de morsure.
 *   2. Cette nuit-là (priorité 124, après le vote des loups à 120, avant la Sorcière à 130),
 *      decision() propose « Mordre » ; les autres nuits, sa carte n'offre que « Passer ».
 *   3. agir() DONNE "mordu", comme le Loup-Garou : protection du Salvateur, fête du Fêtard,
 *      vie de l'Ancien et potion de la Sorcière s'appliquent sans une ligne de plus.
 *
 * POURQUOI un numéro de nuit plutôt qu'un simple « peutMordre = true » : il n'y a rien à remettre
 * à zéro. Si l'oracle passe son tour, la nuit d'après le numéro ne correspond plus.
 * ATTENTION : il compte comme un loup pour la victoire (camp "loups"), même si la meute l'ignore.
 */
const loupBarbare: Role = {
  alias: "loup-barbare",
  titre: "Loup barbare",
  image: "🗡️",
  camp: "loups",
  description: "Un loup sauvage des hauts plateaux, qui chasse seul. Il ne se réveille pas avec la meute. Si le village élimine un joueur qui n'est pas un loup, il peut mordre quelqu'un la nuit suivante, après les loups.",
  explication: [
    "Un loup solitaire : il ne se réveille pas avec la meute, et les autres loups ignorent qu'il est des leurs.",
    "Quand le village élimine un joueur qui n'est pas un loup, il se réveille la nuit suivante (rang 124, après la meute et avant la Sorcière) et mord une victime.",
    "Les autres nuits, sa carte est appelée mais il reste caché. Si le village n'élimine personne, il ne mord pas non plus.",
    "Il compte comme un loup pour la victoire, même si la meute ne le sait pas."
  ],
  conseil: [
    "Vous êtes la cible numéro un du village. Mais contrairement à un loup ordinaire, les autres loups ne savent pas qui vous êtes, et vous ne savez pas qui ils sont.",
    "Il faut la jouer fine, sur trois fronts : communiquer discrètement, à coups de mots-clés et de clins d'œil, pour qu'ils vous reconnaissent ; détourner les votes pour éviter de brûler un loup ; et bien choisir votre propre victime, les nuits où le village s'est trompé.",
    "Ne vous rendez pas trop visible non plus : n'importe qui pourrait se faire passer pour le Loup barbare en faisant des clins d'œil à tout le monde, et vous passeriez pour un imposteur parmi d'autres."
  ],
  priorite: 124,
  appelNuit: true,

  apresVote(partie, moi, elimine) {
    // Personne d'éliminé (ou vote bloqué) : le village ne s'est pas trompé.
    // Codex de Maní : la carte de l'éliminé n'est pas révélée, la meute ne sait pas qu'un innocent est tombé.
    if (!elimine || partie.relique.cacheLesMorts || partie.roleDe(elimine).camp === "loups") return;
    moi.memoire.nuitDeMorsure = partie.tour + 1;
  },

  decision(partie, moi) {
    const titre = partie.titre(moi.role);
    if (moi.memoire.nuitDeMorsure !== partie.tour) {
      return { message: `${titre} : le village n'a pas éliminé d'innocent hier, il reste caché.`, choix: [] };
    }
    return {
      message: `${titre} : le village s'est trompé hier, il choisit une victime.`,
      choix: [{ id: "mordre", label: "Mordre", cible: "un_autre" }]
    };
  },

  agir: (choix) => ({
    donner: [{ tag: "mordu", a: choix.cibles[0] }]
  })
};

export default loupBarbare;
