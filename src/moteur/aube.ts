import { appliquerResultat } from "./donner";
import type { Partie } from "./partie";
import { donnerTag } from "./recevoir";
import type { Meta, Tag } from "./types";

/**
 * Deuxième vague de réception : les tags de la nuit produisent leurs conséquences.
 * L'ORDRE DE CE TABLEAU COMPTE : les morsures sont traitées avant les poisons.
 */
const CONSEQUENCES: { tag: string; devient: string; meta?: Meta; si?: (t: Tag) => boolean }[] = [
  { tag: "mordu",      devient: "mort", meta: { cause: "mordu" } },
  // Le Rat qui a choisi de mordre : dévoré, sans sauvetage possible.
  { tag: "agonisant",  devient: "mort", meta: { cause: "mordu" } },
  // Une voyante qui a vu l'Aberration : figée la nuit (tag bloquant), morte au matin.
  { tag: "catatonique", devient: "mort", meta: { cause: "horreur" } },
  { tag: "empoisonne", devient: "mort", meta: { cause: "poison" } },
  // Seule une protection du Salvateur l'empêche de protéger la même personne la nuit suivante.
  { tag: "protege",    devient: "protege_hier", si: t => t.source === "salvateur" },

  // Peste : mort à la 2e aube qui suit la contamination, QUELLE QUE SOIT LA SOURCE (Rat, Rat-garou,
  // événement) et le moment (la nuit ou le jour). Un seul tag « peste » à la réception, un cran par aube.
  //   contaminé la nuit 2 → aube 2 : peste_mortelle → aube 3 : mort
  //   contaminé le jour 2 → aube 3 : peste_mortelle → aube 4 : mort
  // POURQUOI une règle unique : avant, la peste du Rat (posée la nuit) mettait 4 aubes, celle de
  // l'événement (posée le jour) 3, et il fallait deux tags d'entrée. Une règle sans exception se retient.
  // Pour la rallonger : ajouter un tag intermédiaire dans la chaîne (peste → peste_x → peste_mortelle).
  // ATTENTION : écrite À L'ENVERS. La boucle traite les lignes dans l'ordre, et un tag posé
  // par une ligne est vu par les lignes suivantes de la même aube. Dans l'ordre naturel
  // (peste → peste_mortelle → mort), la peste tuerait dès la première aube.
  { tag: "peste_mortelle", devient: "mort", meta: { cause: "peste" } },
  { tag: "peste",          devient: "peste_mortelle" }
];

export function aube(partie: Partie): void {
  // 1. Ménage : la contrainte "protégé hier" ne dure qu'une nuit.
  for (const j of partie.joueurs) partie.retirerTag(j, "protege_hier");

  // 2. Conséquences, dans l'ordre du tableau. On repasse par donnerTag :
  //    l'Ancien, les amoureux et le Chasseur réagissent sans code supplémentaire.
  for (const c of CONSEQUENCES) {
    for (const j of partie.joueurs.filter(j => partie.aTag(j, c.tag))) {
      const tag = j.tags.find(t => t.type === c.tag)!;
      partie.retirerTag(j, c.tag);
      if (!j.vivant) continue;
      if (c.si && !c.si(tag)) continue;
      // `consequence` : ce n'est pas une carte qui agit, c'est l'aube (la garde du Conquistador ne tire pas pour ça).
      donnerTag(partie, j, c.devient, { source: tag.source, consequence: true, ...c.meta });
    }
  }

  // 3. Crochet aube() des rôles, APRÈS les conséquences : un rôle voit les morts de cette aube.
  //    FLUX : comme agir(), le rôle renvoie ce qu'il donne, et appliquerResultat le distribue.
  for (const j of partie.vivants()) {
    // ATTENTION : vivants() est la liste du début de la boucle ; un crochet précédent a pu tuer j.
    if (!j.vivant) continue;
    appliquerResultat(partie, partie.roleDe(j).aube?.(partie, j), j.role);
  }

  // 3 bis. Les hybrides passés chez les loups ne survivent pas sans vrai loup (sauf « frères de meute ») :
  //    sans la meute, ils sont démasqués et chassés. Cause « isole », comme avant pour le seul Rat-garou.
  if (partie.modeHybrides !== "freres" && partie.vraisLoupsVivants().length === 0) {
    for (const j of partie.vivants().filter(j => partie.estHybrideDesLoups(j))) {
      donnerTag(partie, j, "mort", { cause: "isole" });
    }
  }

  // 4. Les tags restants qui expirent à l'aube disparaissent.
  //    Un tag "aube_suivante" n'y passe pas : il devient "aube" et tiendra jusqu'à l'aube suivante.
  //    Ex. : les loups blessés par le Paysan (posé pendant l'aube), le silence du Loup hypnotiseur
  //    (posé la nuit, il doit durer pendant tout le vote du jour).
  for (const j of partie.joueurs) {
    for (const t of j.tags) {
      if (t.expire === "aube") partie.retirerTag(j, t.type);
      else if (t.expire === "aube_suivante") t.expire = "aube";
    }
  }
}
