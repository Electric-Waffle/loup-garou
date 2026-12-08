/* =====================================================================================
 *  hybrides.ts — l'option « Hybrides » de la préparation
 * =====================================================================================
 *  Une carte hybride passée chez les loups (Rat-garou, Faux Parleur, Prêtre impur, Alux) est mauvaise,
 *  mais ce n'est pas un vrai loup. L'option dit comment elle vit avec la meute.
 *
 *  FLUX : Preparation.tsx (Donnees.hybrides) → App.tsx → OptionsPartie.hybrides → Partie.modeHybrides.
 *  Le moteur le lit à trois endroits :
 *    - Partie.porteursDe("loup") : qui se réveille avec la meute ;
 *    - aube.ts : sans vrai loup vivant, ils meurent à l'aube (sauf « frères de meute ») ;
 *    - victoire.ts : sans vrai loup vivant, ils ne comptent plus comme loups (sauf « frères de meute »).
 *  « Vote ou pas » ne se lit nulle part : le moteur ne compte pas les voix. La carte Loup-Garou rappelle
 *  seulement à l'oracle qui n'a pas voix au chapitre (Partie.hybridesSansVoix).
 *
 *  POURQUOI des données et pas un switch dans l'interface : la liste de Préparer et la page Explications
 *  lisent la même description. Un seul texte à tenir à jour.
 * ===================================================================================== */

export type ModeHybrides = "masques" | "eveilles" | "cannibales" | "freres";

export const MODE_HYBRIDES_PAR_DEFAUT: ModeHybrides = "eveilles";

export const MODES_HYBRIDES: { mode: ModeHybrides; titre: string; description: string }[] = [
  {
    mode: "masques",
    titre: "Masqués",
    description: "Ils ne se réveillent pas avec la meute : ils sont mauvais, mais les loups ne le savent pas. S'il ne reste plus de vrai loup, ils meurent à l'aube."
  },
  {
    mode: "eveilles",
    titre: "Éveillés",
    description: "Ils se réveillent avec la meute, pour que les loups les connaissent, mais ne votent pas pour la victime. S'il ne reste plus de vrai loup, ils meurent à l'aube."
  },
  {
    mode: "cannibales",
    titre: "Cannibales",
    description: "Ils se réveillent avec la meute et votent pour la victime. S'il ne reste plus de vrai loup, ils meurent à l'aube."
  },
  {
    mode: "freres",
    titre: "Frères de meute",
    description: "Ils agissent comme de vrais loups, sans perdre leur pouvoir : ils se réveillent et votent avec la meute, et s'il ne reste plus de vrai loup, ils survivent et chassent seuls."
  }
];
