import { ROLES } from "./roles";

export type Aleatoire = () => number;

export function melanger<T>(liste: T[], aleatoire: Aleatoire = Math.random): T[] {
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(aleatoire() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}

/**
 * Une partie jouée d'avance ? Les loups gagnent dès qu'ils sont au moins aussi nombreux que les autres
 * (victoire.ts). Renvoie un avertissement pour Préparer, ou undefined si la table tient.
 * POURQUOI un avertissement et pas une interdiction : l'oracle peut vouloir une partie courte, ou compter sur
 * un Salvateur, une Sorcière. C'est lui qui décide ; l'application dit seulement ce qui va se passer.
 * @param hybrides les titres des cartes distribuées qui PEUVENT rejoindre les loups (voir hybridesQuiPeuventBasculer).
 *                 Testés seulement si la table tient sans eux : l'avertissement est alors au conditionnel.
 * POURQUOI le pire cas (tous les hybrides basculent) : c'est celui que l'oracle doit connaître. Un seul qui
 * bascule suffit souvent, mais le dire carte par carte noierait l'avertissement.
 */
export function partieJoueeDAvance(nbJoueurs: number, nbLoups: number, hybrides: string[] = []): string | undefined {
  const certain = issue(nbJoueurs, nbLoups);
  if (certain) return `Avec ${nbJoueurs} joueurs et ${nbLoups} loups, les loups gagnent ${certain}.`;
  if (!hybrides.length) return undefined;
  const possible = issue(nbJoueurs, nbLoups + hybrides.length);
  if (!possible) return undefined;
  const qui = hybrides.length === 1 ? `${hybrides[0]} rejoint` : `${hybrides.slice(0, -1).join(", ")} et ${hybrides.at(-1)} rejoignent`;
  return `Si ${qui} les loups, ils gagnent ${possible}.`;
}

/** Quand les loups gagnent-ils, à `nbLoups` contre le reste de la table ? undefined : la partie tient. */
function issue(nbJoueurs: number, nbLoups: number): string | undefined {
  const autres = nbJoueurs - nbLoups;
  if (nbLoups >= autres) return "à la première aube, sans même tuer";
  if (nbLoups >= autres - 1) return "dès leur première victime, si personne ne la sauve";
  return undefined;
}

/**
 * Parmi les cartes distribuées, celles qui peuvent passer chez les loups pendant la partie : les hybrides qui
 * choisissent leur camp la nuit 1 (Fée, Prêtre pur, Beau Parleur) et le Rat, s'il est mordu. Sans le choix de
 * camp (option), aucun ne bascule : le Rat mordu ne peut que mordre un loup.
 * RÉUTILISABLE : la liste vient du registre (Role.choisitSonCamp) ; un nouvel hybride y entre tout seul.
 */
export function hybridesQuiPeuventBasculer(cartes: string[], choixHybride: boolean): string[] {
  if (!choixHybride) return [];
  return cartes.filter(alias => ROLES[alias]?.choisitSonCamp || alias === "rat");
}

/**
 * Compose la liste des cartes pour n joueurs à partir des rôles activés :
 *  1. camp des loups : nbLoups cartes, les loups imposés par la relique (Bâton d'or : le Loup voyante),
 *     puis un mélange au hasard de loups spéciaux et de Loups-Garous ;
 *  2. un exemplaire de chaque autre rôle spécial activé (tirés au hasard s'il y en a trop) ;
 *  3. complété avec des villageois.
 */
export function composer(
  nbJoueurs: number, nbLoups: number, actifs: string[], aleatoire: Aleatoire = Math.random, loupsImposes: string[] = []
): string[] {
  if (nbJoueurs < 3) throw new Error("Il faut au moins 3 joueurs à table.");
  if (nbLoups < 1 || nbLoups >= nbJoueurs) {
    throw new Error("Il faut au moins 1 loup, et moins de loups que de joueurs.");
  }

  const cartesLoups = composerLesLoups(nbLoups, actifs, aleatoire, loupsImposes);

  const speciauxDuVillage = actifs.filter(alias => {
    const estUneCarteDeBase = alias === "loup" || alias === "villageois";
    const estDuCampDesLoups = ROLES[alias].camp === "loups";
    return !estUneCarteDeBase && !estDuCampDesLoups;
  });
  const placesRestantes = nbJoueurs - nbLoups;
  const speciauxTires = melanger(speciauxDuVillage, aleatoire).slice(0, placesRestantes);
  const cartes = [...cartesLoups, ...speciauxTires];

  if (cartes.length < nbJoueurs) {
    if (!actifs.includes("villageois")) {
      throw new Error("Pas assez de cartes activées : activez Villageois ou davantage de rôles.");
    }
    while (cartes.length < nbJoueurs) cartes.push("villageois");
  }
  return melanger(cartes, aleatoire);
}

/**
 * Les nbLoups cartes du camp des loups.
 * Un « loup spécial » est toute carte activée du camp des loups autre que le Loup-Garou
 * (un exemplaire chacun) ; le reste est complété par des Loups-Garous.
 *
 * POURQUOI tirer d'abord le NOMBRE de spéciaux, puis lesquels : chaque répartition
 * (0, 1, 2… spéciaux) a la même chance. Mélanger toutes les cartes possibles et en prendre
 * nbLoups favoriserait les Loups-Garous, qui seraient bien plus nombreux dans le tas.
 */
function composerLesLoups(nbLoups: number, actifs: string[], aleatoire: Aleatoire, loupsImposes: string[]): string[] {
  const loupGarouActif = actifs.includes("loup");
  const loupsSpeciaux = actifs.filter(alias => alias !== "loup" && ROLES[alias].camp === "loups" && !loupsImposes.includes(alias));
  // Les loups imposés prennent leur place d'abord ; le tirage ne porte que sur les places qui restent.
  const placesLibres = nbLoups - loupsImposes.length;

  // Bornes du nombre de loups spéciaux :
  //   min : 0 si les Loups-Garous peuvent compléter, sinon TOUS les loups doivent être spéciaux ;
  //   max : pas plus que de loups spéciaux activés, puisqu'il y a un exemplaire de chacun.
  const minSpeciaux = loupGarouActif ? 0 : placesLibres;
  const maxSpeciaux = Math.min(placesLibres, loupsSpeciaux.length);
  if (minSpeciaux > maxSpeciaux) {
    throw new Error("Pas assez de cartes loups : activez Loup-Garou ou davantage de loups spéciaux.");
  }

  // CONCEPT : aleatoire() est dans [0, 1[. Multiplié par le nombre de valeurs possibles
  // (max - min + 1) puis arrondi en dessous, il donne un entier de 0 à (max - min), sans biais.
  //   ex. min 0, max 3 : floor(0.62 × 4) = 2 → 2 loups spéciaux
  const nbSpeciaux = minSpeciaux + Math.floor(aleatoire() * (maxSpeciaux - minSpeciaux + 1));

  const speciauxTires = melanger(loupsSpeciaux, aleatoire).slice(0, nbSpeciaux);
  const loupsGarous = Array<string>(placesLibres - nbSpeciaux).fill("loup");
  return [...loupsImposes, ...speciauxTires, ...loupsGarous];
}

/** Associe à chaque joueur (dans l'ordre de la table) une carte. */
export function distribuer(
  idsJoueurs: string[], nbLoups: number, actifs: string[], aleatoire: Aleatoire = Math.random, loupsImposes: string[] = []
): Record<string, string> {
  const cartes = composer(idsJoueurs.length, nbLoups, actifs, aleatoire, loupsImposes);
  return Object.fromEntries(idsJoueurs.map((id, i) => [id, cartes[i]]));
}
