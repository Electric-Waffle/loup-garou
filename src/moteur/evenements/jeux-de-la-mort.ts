import type { Evenement } from "../types";

/**
 * LES JEUX DE LA MORT : l'événement REMPLACE le vote. Toute la logique est dans moteur/jeux-de-la-mort.ts ;
 * ici, seulement la fiche, et `remplaceLeVote` qui dit à Partie.ouvrirVote() de lancer le jeu.
 *
 * ATTENTION : l'événement est sans effet à la validation. L'APOCALYPSE (plus d'événements autres que le Soleil, tous
 * les pouvoirs perdus, nuits réduites à la morsure) n'a lieu que si le MENEUR perd : Partie.perdreLesPouvoirs(),
 * jusqu'à la fin de la partie.
 */
const jeuxDeLaMort: Evenement = {
  alias: "jeux-de-la-mort",
  titre: "Jeux de Hun Came",
  image: "💀",
  description: "Pas de vote aujourd'hui : Hun Came, seigneur de la mort, lance un jeu. Un nombre secret de 50, chacun en retire 1, 2 ou 3, et celui qui retire le dernier meurt. Si c'est le meneur, c'est l'apocalypse.",
  explication: [
    "Après le débat, il n'y a pas de vote : le meneur lance les jeux de la mort. Un compteur secret part de 50.",
    "Le meneur passe devant chaque joueur vivant, dans l'ordre des sièges, et demande : « Combien ? ». Chacun retire 1, 2 ou 3. Le nombre restant n'est jamais affiché, et le meneur joue lui aussi, en dernier de chaque tour de table, sans le connaître.",
    "Celui qui fait tomber le compteur à 0 ou en dessous perd : il meurt comme s'il avait été voté par le village. Le Loup vampire meurt, celui qui est ignifugé résiste, et celui qui a de l'or le dépense : le compteur repart alors de 50.",
    "Si c'est le meneur qui retire le dernier nombre, c'est lui qui « meurt » : personne n'est éliminé, mais c'est l'apocalypse.",
    "L'apocalypse change la partie pour de bon, et elle n'arrive QUE si le meneur meurt. Il n'y a plus d'autre événement que le Soleil. Tous les pouvoirs sont perdus : les loups deviennent de simples Loups-Garous, tous les autres (Fou, Skinwalker, Aberration compris) de simples villageois. Les nuits se réduisent au choix de la victime des loups. Quand c'est un joueur qui perd, il meurt simplement, et la partie continue normalement."
  ],
  remplaceLeVote: { bouton: "Lancer les jeux de la mort" },
  rappelDebat: "Jeux de Hun Came : après ce débat, pas de vote. Le meneur lance les jeux de la mort."
};

export default jeuxDeLaMort;
