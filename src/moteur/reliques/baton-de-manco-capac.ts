import type { Relique } from "../types";

/** La carte que le bâton fait entrer en jeu et dont il remplace le tour. */
const LOUP_VOYANTE = "loup-voyante";

/**
 * BÂTON D'OR DE MANCO CÁPAC [loups] : à chacun de ses tours, le Loup voyante ne sonde plus une carte,
 * il regarde l'écran de l'oracle : toute la table, toutes les cartes, tous les tags.
 *
 * Déroulé :
 *   1. loupsImposes : Préparer met d'office le Loup voyante dans la distribution (il compte parmi les loups) ;
 *   2. remplacerDecision() : à son tour, Partie.decisionCourante() prend cette décision sans option
 *      à la place de celle du rôle. L'oracle tend l'écran, puis touche « Passer » ;
 *   3. le rôle n'agit donc jamais : ni vision, ni Clair de lune, ni catatonie devant l'Aberration.
 *
 * POURQUOI un crochet générique dans decisionCourante plutôt qu'un test « bâton » dans loup-voyante.ts :
 * le rôle reste indépendant des reliques, et le crochet est appelé APRÈS les blocages (Fée, Pleureuse,
 * Balance, roulotte maléfique) : un Loup voyante enchanté ne voit rien, comme avec n'importe quelle carte.
 */
const batonDeMancoCapac: Relique = {
  alias: "baton-de-manco-capac",
  titre: "Bâton d'or de Manco Cápac",
  image: "🔱",
  camp: "loups",
  description: "Le bâton d'or que le premier Inca enfonça dans le sol de Cuzco. À chacun de ses tours, le Loup voyante voit l'écran de l'oracle : toutes les cartes et tous les tags. Le Loup voyante entre d'office en jeu.",
  explication: [
    "Choisir cette relique met d'office le Loup voyante dans la distribution : il compte parmi les loups.",
    "À chacun de ses tours, le Loup voyante ne sonde plus personne : l'oracle lui tend l'écran, panneau replié. Il voit la table entière, la carte de chacun et tous les tags (protégé, amoureux, maudit…).",
    "S'il ne peut pas jouer cette nuit (enchanté par la Fée, maudit par la Pleureuse…), il ne voit rien.",
    "Il ne regarde pas la carte de l'Aberration en particulier : il ne devient donc pas catatonique."
  ],
  loupsImposes: [LOUP_VOYANTE],

  remplacerDecision(partie, alias) {
    if (alias !== LOUP_VOYANTE) return undefined;
    return {
      message: `${partie.titre(alias)} tient le Bâton d'or : repliez le panneau (▼ Réduire) et tendez-lui l'écran. Il voit toutes les cartes et tous les tags. Puis touchez « Passer ».`,
      choix: []
    };
  }
};

export default batonDeMancoCapac;
