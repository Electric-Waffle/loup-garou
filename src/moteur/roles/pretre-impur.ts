import type { Role } from "../types";

/**
 * PRÊTRE IMPUR : un prêtre au service des loups. Distribué directement, ou atteint par un Prêtre pur
 * qui choisit de le devenir la nuit 1 (tag "devient").
 *
 * Déroulé :
 *   1. Vivant : aucun pouvoir. Avec la meute ou non : option « Hybrides » (hybrides.ts).
 *   2. Mort : comme le Prêtre pur, il peut chuchoter au maire pendant le débat (rappel de PartieVue),
 *      mais pour le tromper.
 *   3. Il est du camp des loups : il compte comme un loup et gagne avec eux.
 *
 * ATTENTION : compter comme un loup change l'équilibre (victoire.ts). Tant qu'il est vivant, le
 * village n'a pas gagné, même si tous les vrais loups sont morts ; et il compte dans « autant de
 * loups que de villageois », ce qui rapproche la meute de la victoire.
 */
const pretreImpur: Role = {
  alias: "pretre-impur",
  titre: "Prêtre impur",
  image: "🩸",
  camp: "loups",
  hybride: true,
  description: "Un prêtre qui a trahi Inti pour servir les loups. Aucun pouvoir de son vivant ; mort, il peut chuchoter au maire pour le tromper. Il gagne avec les loups.",
  explication: [
    "Un prêtre au service des loups : distribué directement, ou atteint par un Prêtre pur qui a choisi l'impureté.",
    "Avec la meute, il suit l'option « Hybrides » de la préparation : masqué (il ne se réveille pas), éveillé (il se réveille sans voter), cannibale (il vote la victime) ou frère de meute (un vrai loup, qui survit seul). Sauf en frère de meute, il meurt à l'aube s'il ne reste plus de vrai loup.",
    "Il compte comme un loup : tant qu'il vit, le village n'a pas gagné, et il rapproche la meute de la victoire.",
    "Mort, comme le Prêtre pur, il garde les yeux ouverts le jour et les ferme la nuit. Il ne vote plus, mais pendant le débat il peut chuchoter au maire… pour le tromper.",
    "Carte hybride : à sa mort, l'oracle annonce « Prêtre », sans jamais révéler le camp que le joueur avait choisi."
  ],
  conseil: [
    "Comme le Prêtre pur, gagnez de votre vivant la confiance du village et du maire : une fois mort, vous lui chuchoterez à l'oreille… pour le tromper.",
    "Masqué, les loups ne savent pas que vous êtes des leurs : à vous de les protéger des votes sans vous trahir. Et vous avez le droit de mentir : prétendre être pur reste le meilleur moyen d'être écouté."
  ]
};

export default pretreImpur;
