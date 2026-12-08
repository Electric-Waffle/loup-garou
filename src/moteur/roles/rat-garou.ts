import { appliquerResultat } from "../donner";
import type { Partie } from "../partie";
import type { Joueur, Role } from "../types";

/**
 * RAT-GAROU : un Rat qui a rejoint la meute (via le tag "devient"), ou distribué directement.
 *
 * Déroulé :
 *   1. La nuit, avec la meute ou non, et sa mort sans vrai loup : c'est l'option « Hybrides » (hybrides.ts),
 *      commune à toutes les cartes hybrides des loups. Le moteur s'en charge, pas cette carte.
 *   2. S'il est éliminé par le vote, le maire attrape la peste.
 *
 * POURQUOI ce code ressemble à rat.ts sans le réutiliser : chaque carte reste indépendante,
 * pour qu'on puisse jouer avec un rat-garou sans Rat, ou supprimer l'un sans casser l'autre.
 */
const ratGarou: Role = {
  alias: "rat-garou",
  titre: "Rat-garou",
  image: "🐾",
  camp: "loups",
  hybride: true,
  description: "Un rat passé du côté de la meute. Il compte comme un loup, mais n'en est pas un vrai : sans loup en vie, il meurt. Éliminé par le village, il contamine le maire.",
  explication: [
    "Un Rat qui a rejoint la meute, ou une carte distribuée telle quelle.",
    "Il compte comme un loup pour la victoire, tant qu'il reste un vrai loup en vie.",
    "Avec la meute, il suit l'option « Hybrides » de la préparation : masqué (il ne se réveille pas), éveillé (il se réveille sans voter), cannibale (il vote la victime) ou frère de meute (un vrai loup, qui survit seul). Sauf en frère de meute, il meurt à l'aube s'il ne reste plus de vrai loup.",
    "Éliminé par le vote du village, il contamine le maire, qui attrape la peste.",
    "Carte hybride : à sa mort, l'oracle annonce « Rat », sans jamais révéler le camp que le joueur avait choisi."
  ],
  conseil: [
    "Vous avez choisi la meute. Aidez-la le jour, en détournant les votes de vos nouveaux alliés.",
    "Gardez la meute en vie : sans vrai loup, vous mourez à l'aube (sauf en frère de meute). Et si le village vous élimine, vous contaminez le maire : même le bûcher peut servir."
  ],
  reagir(tag, meta, partie, moi) {
    if (tag === "mort" && meta.cause === "vote") contaminerLeMaire(partie, moi);
  }
};

/** Le maire vivant attrape la peste (voir la même fonction dans rat.ts). */
function contaminerLeMaire(partie: Partie, moi: Joueur): void {
  // Sans pouvoir : pas de peste non plus, exactement comme le Rat (sinon on verrait son camp).
  if (partie.estEmpeche(moi, moi.role)) return;
  const maire = partie.joueursAvecTag("maire")[0];
  if (!maire) return;
  appliquerResultat(partie, { donner: [{ tag: "peste", a: maire.id }] }, moi.role);
}

export default ratGarou;
