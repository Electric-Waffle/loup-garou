import type { Relique } from "../types";

/**
 * CODEX DE MANÍ [loups] : quand un joueur meurt, sa carte n'est pas révélée. Le village ne sait jamais
 * s'il a éliminé un loup ou un innocent.
 *
 * PATTERN : une relique « déclarative ». Elle n'a aucun crochet à appeler, seulement deux réglages lus
 * ailleurs :
 *   - cacheLesMorts : le rapport de l'aube et le résultat du vote (PartieVue) écrivent « carte non révélée »,
 *     et le Fêtard et le Loup barbare, qui réagissent au CAMP de l'éliminé, ne font rien ;
 *   - evenementsRetires : Partie.tirerEvenement() ne tire plus les événements qui dépendent du camp
 *     d'un éliminé (ils révéleraient ce que le codex cache).
 * POURQUOI pas de crochet recevoir() qui intercepterait la mort : la mort a bien lieu, normalement. Seule
 * l'ANNONCE change, et l'annonce est l'affaire de l'interface et des rôles qui en dépendent.
 */
const codexDeMani: Relique = {
  alias: "codex-de-mani",
  titre: "Codex de Maní",
  image: "📕",
  camp: "loups",
  description: "Les livres mayas brûlés à Maní en 1562 emportent leurs secrets : quand un joueur meurt, sa carte n'est pas révélée.",
  cacheLesMorts: true,
  evenementsRetires: ["coup-double", "esprit-de-la-justice", "ultimatum"],
  explication: [
    "Quand un joueur meurt, la nuit comme au vote, l'oracle annonce sa mort mais ne révèle pas sa carte. Le village ne sait jamais s'il a éliminé un loup.",
    "Les règles qui dépendent du camp de l'éliminé ne s'appliquent plus : le Fêtard ne fait plus la fête après la mort d'un loup, le Loup barbare ne mord plus après celle d'un innocent.",
    "La Chasse du puma, la Balance de Pachacámac et le Jugement d'Inti ne sont plus tirés : ils trahiraient le camp de l'éliminé.",
    "Les joueurs morts ne doivent pas montrer leur carte non plus : l'oracle la ramasse face cachée."
  ]
};

export default codexDeMani;
