import type { Role } from "../types";

/**
 * ALUX : une Fée passée du côté des loups (tag "devient" la nuit 1), ou une carte distribuée telle quelle.
 * Dans les légendes mayas, les aluxob sont de petits esprits des champs et des forêts, farceurs et rancuniers.
 *
 * Déroulé :
 *   1. À partir de la nuit 2, appelé le premier (priorité 10, comme la Fée), il enchante un joueur :
 *      il DONNE "enchante", et le moteur bloque la carte de l'enchanté (comme pour la Fée).
 *   2. La nuit, avec la meute ou non, et sa mort sans vrai loup : option « Hybrides » (hybrides.ts).
 *
 * POURQUOI ce code ressemble à fee.ts sans le réutiliser : chaque carte reste indépendante, pour qu'on
 * puisse jouer un Alux sans Fée, ou supprimer l'un sans casser l'autre (même choix que Rat / Rat-garou).
 */
const alux: Role = {
  alias: "alux",
  titre: "Alux",
  image: "👺",
  camp: "loups",
  hybride: true,
  description: "Un petit esprit maya des champs, farceur et rancunier, au service des loups. À partir de la 2e nuit, il enchante un joueur : il ne peut rien faire de la nuit.",
  explication: [
    "Une Fée qui a choisi les loups la première nuit, ou une carte distribuée telle quelle.",
    "À partir de la nuit 2, il est appelé le tout premier (rang 10) et enchante un joueur, exactement comme la Fée : sa carte ne fait rien de la nuit, et ses réactions (tir du Chasseur, choix du Rat) n'ont pas lieu.",
    "Il compte comme un loup pour la victoire, tant qu'il reste un vrai loup en vie.",
    "Avec la meute, il suit l'option « Hybrides » de la préparation : masqué (il ne se réveille pas), éveillé (il se réveille sans voter), cannibale (il vote la victime) ou frère de meute (un vrai loup, qui survit seul). Sauf en frère de meute, il meurt à l'aube s'il ne reste plus de vrai loup.",
    "Carte hybride : à sa mort, l'oracle annonce « Fée », sans jamais révéler le camp que le joueur avait choisi."
  ],
  conseil: [
    "Enchantez ceux qui gênent la meute : la Voyante, la Sorcière, le Salvateur. Une nuit sans eux, c'est une nuit où les loups ont le champ libre.",
    "Le jour, faites-vous passer pour une Fée maladroite : « j'ai enchanté quelqu'un, mais je me suis trompée ». C'est exactement ce que dirait une vraie Fée."
  ],
  priorite: 10,
  appelNuit: true,
  tours: { de: 2 },

  decision: () => ({
    message: "L'alux choisit le joueur qu'il enchante.",
    choix: [{ id: "enchanter", label: "Enchanter", cible: "un_autre" }]
  }),

  agir: (choix) => ({
    donner: [{ tag: "enchante", a: choix.cibles[0], meta: { expire: "aube" } }]
  })
};

export default alux;
