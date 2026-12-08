import type { Role } from "../types";

/**
 * LOUP VAMPIRE : un loup que seul le vote du village peut tuer.
 *
 * Déroulé :
 *   1. debut() lui DONNE le tag "invulnerable" avant la nuit 1.
 *   2. Chaque nuit, il se réveille et vote avec les loups (rejoint: ["loup"]).
 *   3. Toute mort qui n'est pas un vote du village est BLOQUÉE à la réception (recevoir.ts,
 *      case "mort") : poison de la Sorcière, tir du Chasseur, chagrin d'amoureux, peste du Rat…
 *   4. Voté par le village, il meurt normalement : l'or, la chaîne des amoureux et le Chasseur
 *      s'appliquent comme pour n'importe qui.
 *
 * POURQUOI un tag plutôt qu'un recevoir() dans ce fichier : l'invulnérabilité devient une
 * propriété que n'importe quel joueur peut porter (un événement, une future potion…), comme l'or.
 * Si personne d'autre ne s'en sert, on pourra la ramener ici sous forme de recevoir().
 *
 * POURQUOI rien n'est bloqué en amont (mordu, empoisonne…) : il est loup, il n'est jamais mordu ;
 * les autres tags mortels ne sont pas visibles par un rôle qui pourrait se faire avoir.
 * Seule la conversion en "mort" compte, et c'est elle qu'on bloque.
 */
const loupVampire: Role = {
  alias: "loup-vampire",
  titre: "Loup vampire",
  image: "🦇",
  camp: "loups",
  description: "Un loup qui boit le sang, comme le dieu chauve-souris des Mayas. Il vote avec la meute. Rien ne peut le tuer, sauf le vote du village.",
  explication: [
    "Un loup qui se réveille avec la meute et assiste au choix de la victime.",
    "Il est invulnérable : poison, tir du Chasseur, chagrin d'amoureux, peste… rien ne le tue.",
    "Seul le vote du village peut l'éliminer. S'il a hérité des fèves de cacao du Marchand, il peut même racheter ce vote.",
    "Amoureux, il survit à la mort de son partenaire ; mais s'il est voté, son partenaire meurt de chagrin."
  ],
  conseil: [
    "Vous ne craignez qu'une chose : le vote du village. Si cela vous rend arrogant, c'est bien naturel : vous pouvez même voter contre les autres loups et rester seul de la meute, ce qui ne vous rendra que plus crédible aux yeux du village.",
    "Mordez en priorité les rôles qui tuent d'un coup (Chasseur, Sorcière, Conquistador) : s'ils vous visent et que vous êtes encore en vie le lendemain, ils sauront à qui ils ont affaire."
  ],
  rejoint: ["loup"],

  // POURQUOI debut() et pas init() : init() remplit la memoire, invisible des règles générales.
  // Le tag, lui, est lu par recevoir.ts et apparaît sur la table et au journal.
  debut: (_partie, moi) => ({
    donner: [{ tag: "invulnerable", a: moi.id }]
  })
};

export default loupVampire;
