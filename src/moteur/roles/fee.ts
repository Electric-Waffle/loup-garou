import type { Role } from "../types";

/**
 * FÉE : carte hybride. La nuit 1, elle choisit en secret de rester Fée (village) ou de devenir Alux (loups).
 * À partir de la nuit 2, elle enchante un joueur, qui ne fait rien de la nuit.
 *
 * Déroulé :
 *   1. Nuit 1 : decision() propose « rester » ou « devenir » ; « devenir » DONNE "devient" (carte Alux),
 *      comme le Prêtre ou le Beau Parleur. « Passer » : elle reste Fée.
 *   2. Nuits suivantes : elle est appelée la première (priorité 10), avant toute carte qu'elle pourrait bloquer,
 *      et DONNE "enchante", qui expire à la toute fin de l'aube.
 *   3. Le MOTEUR fait le reste, pour tous les rôles :
 *      - decisionCourante() : une carte dont tous les porteurs sont enchantés n'offre que « Passer » ;
 *      - mettreEnAttente() : aucune décision urgente (Chasseur, Rat) pour un joueur enchanté.
 *
 * POURQUOI l'expiration à la FIN de l'aube : un Chasseur enchanté tué cette nuit-là meurt à l'aube ;
 * il doit encore être enchanté à ce moment pour ne pas pouvoir tirer.
 */
const NUIT_DU_CHOIX = 1;

const fee: Role = {
  alias: "fee",
  titre: "Fée",
  image: "🧚",
  camp: "village",
  hybride: true,
  choisitSonCamp: true,
  description: "Un esprit des sources sacrées. La première nuit, elle choisit en secret de rester Fée ou de devenir Alux, un esprit farceur au service des loups. À partir de la 2e nuit, elle enchante un joueur : il ne peut rien faire de la nuit.",
  explication: [
    "La première nuit, elle choisit en secret son camp : rester Fée, avec le village, ou devenir Alux, avec les loups. L'Alux a exactement le même pouvoir.",
    "À partir de la nuit 2, elle est appelée la toute première (rang 10) et enchante un joueur.",
    "L'enchanté ne fait rien de la nuit : sa carte n'offre que « Passer », et ses réactions (tir du Chasseur, choix du Rat) n'ont pas lieu.",
    "L'enchantement dure jusqu'à la fin de l'aube : un Chasseur enchanté tué cette nuit-là meurt sans tirer.",
    "Si elle enchante un loup, la meute chasse quand même tant qu'un autre loup peut jouer.",
    "Carte hybride : à sa mort, l'oracle annonce « Fée », sans jamais révéler le camp que le joueur avait choisi."
  ],
  conseil: [
    "Restée Fée, vous êtes du camp du village, mais votre rôle le gêne plus qu'autre chose : un villageois enchanté perd sa nuit. Visez toujours ceux que vous pensez être des loups.",
    "Même quand vous vous trompez, tendez l'oreille au matin : si un rôle connu n'a rien fait cette nuit, c'est peut-être vous qui l'en avez empêché. Vous devinez ainsi la carte de votre cible, et apportez votre pierre à l'édifice."
  ],
  priorite: 10,
  appelNuit: true,
  tours: { de: 1 },

  decision(partie, moi) {
    if (partie.tour === NUIT_DU_CHOIX) {
      return {
        message: `${partie.titre(moi.role)} choisit en secret son camp. Alux, elle servira les loups, avec le même pouvoir.`,
        choix: [
          { id: "rester", label: "Rester Fée", cible: "aucune" },
          { id: "devenir", label: `Devenir ${partie.titre("alux")}`, cible: "aucune" }
        ]
      };
    }
    return {
      message: "La fée choisit le joueur qu'elle enchante.",
      choix: [{ id: "enchanter", label: "Enchanter", cible: "un_autre" }]
    };
  },

  agir(choix, partie, moi) {
    if (choix.id === "devenir") return { donner: [{ tag: "devient", a: moi.id, meta: { role: "alux" } }] };
    if (choix.id === "enchanter") {
      return { donner: [{ tag: "enchante", a: choix.cibles[0], meta: { expire: "aube" as const } }] };
    }
  }
};

export default fee;
