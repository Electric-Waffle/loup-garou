import { appliquerResultat } from "../donner";
import type { Partie } from "../partie";
import type { Issue, Joueur, Meta, Reponses, Role } from "../types";

/**
 * CONQUISTADOR : un étranger avec une seule balle dans son « bâton de foudre » (son arquebuse).
 * Deux usages, au choix, une seule fois dans la partie :
 *   A. la nuit, tirer sur un joueur, qui meurt ;
 *   B. voté par le village sans avoir tiré, prendre le maire en otage (Pizarro et l'empereur inca Atahualpa).
 *
 * Déroulé de l'otage :
 *   1. recevoir("mort", vote) : au lieu de mourir, il prend le maire en otage. Le vote s'arrête là (bloqué).
 *      Les deux reçoivent "garde" ; le maire reçoit aussi "otage". Maire lui-même (ou sans maire), il se
 *      retranche seul dans son palais : "garde" pour lui seul.
 *   2. Sous la garde : RIEN ne les atteint (gardeDuConquistador, appelée par recevoir.ts avant tout le reste),
 *      et personne ne peut voter contre eux (Partie.voter).
 *   3. La première CARTE qui tente quelque chose contre l'un d'eux (morsure, poison, enchantement…) déclenche
 *      le bâton de foudre : son action échoue, la balle part, et les protégés reçoivent "tonnerre" jusqu'à
 *      l'aube : ils ne peuvent plus être choisis comme cible (Partie.ciblesDuType). Loups comme villageois
 *      n'ont jamais vu d'arme à feu : personne n'ose plus approcher.
 *   4. aube() suivante : la garde se termine. L'otage est libéré ; le Conquistador est emprisonné
 *      ("prisonnier") : il ne parle plus, ne vote plus, ne peut plus être voté, mais peut être tué la nuit.
 *
 * POURQUOI la garde passe par recevoir.ts et pas par recevoir() du rôle : le crochet recevoir() d'un rôle ne
 * voit que les tags de SON porteur. L'otage, lui, n'est pas Conquistador. La règle reste écrite ici, avec la
 * carte ; le moteur ne fait que l'appeler.
 * ATTENTION : « sa carte est révélée » veut dire que tout le monde COMPREND que c'est le Conquistador.
 * Sa carte n'est pas retournée : on ne retourne que celle des morts.
 */
const conquistador: Role = {
  alias: "conquistador",
  titre: "Conquistador",
  image: "🔫",
  camp: "village",
  description: "Un étranger venu de l'autre côté de l'océan, une seule balle dans son bâton de foudre. Il peut tuer un joueur pendant la nuit. Ou, voté sans avoir tiré, prendre le maire en otage : personne ne peut plus les toucher, jusqu'au premier qui essaie.",
  explication: [
    "Il a une seule balle pour toute la partie, et deux façons de s'en servir.",
    "La nuit (rang 122, après les loups), il peut tirer sur un joueur. Ce n'est pas une morsure : ni le Salvateur, ni la Sorcière, ni la seconde vie de l'Ancien ne le sauvent. Seul le Loup vampire, invulnérable, y survit. Si sa victime avait des fèves de cacao, elles lui reviennent, comme à n'importe quel tueur.",
    "Ou bien, voté par le village alors qu'il n'a pas encore tiré, il ne meurt pas : il brandit son bâton de foudre et prend le maire en otage, comme Pizarro avec l'empereur Atahualpa. Le vote s'arrête là. Tout le monde comprend alors qu'il est le Conquistador, mais sa carte n'est pas retournée.",
    "Tant que dure la prise d'otage, personne ne peut voter contre lui ni contre le maire, et rien ne les atteint : ni morsure, ni poison, ni chagrin, ni enchantement.",
    "La première carte qui tente quelque chose contre l'un des deux le fait tirer. Son action échoue, et l'oracle annonce le tonnerre : loups comme villageois n'ont jamais vu d'arme à feu, et plus personne n'ose les approcher jusqu'à l'aube. Aucune carte ne peut plus les choisir cette nuit-là.",
    "À l'aube qui suit le tir, il relâche le maire et se rend : il est emprisonné. Il ne parle plus, ne vote plus et ne peut plus être voté. Il attend la victoire d'un camp, à moins qu'on ne vienne le tuer dans sa cellule.",
    "S'il est lui-même le maire, il ne se prend pas en otage : il s'enferme seul dans son palais, avec la même protection. Emprisonné, il perd son écharpe, et le village élit un nouveau maire."
  ],
  conseil: [
    "Une balle, deux usages : l'arme du chasseur ou la carte de sortie. Tirez la nuit si vous êtes sûr de votre cible. Sinon, gardez-la : voté par erreur, vous survivez, et le maire avec vous.",
    "Si le village commence à vous soupçonner, ne paniquez pas. Laissez-vous voter : la prise d'otage protège aussi le maire, et le village perd son vote du jour.",
    "Pendant la prise d'otage, vous êtes un appât. Le premier qui vous attaque se dévoile : souvenez-vous de ce qui a changé au matin, la mort qui n'a pas eu lieu ou l'enchantement qui a échoué. Et parlez tant que vous le pouvez : en prison, vous ne pourrez plus rien dire."
  ],
  priorite: 122,
  appelNuit: true,
  init: () => ({ balle: true }),

  decision(_partie, moi) {
    if (moi.memoire.garde) {
      return { message: "Le conquistador garde sa balle pour défendre sa prise d'otage.", choix: [] };
    }
    if (!moi.memoire.balle) {
      return { message: "Le conquistador n'a plus de balle.", choix: [] };
    }
    return {
      message: "Le conquistador peut tirer sa balle sur un joueur, ou attendre une autre nuit.",
      choix: [{ id: "tirer", label: "Tirer", cible: "un_autre" }]
    };
  },

  agir(choix, _partie, moi) {
    // Les fèves de la victime lui reviennent par la règle générale (recevoir.ts) : il est son tueur.
    moi.memoire.balle = false;
    return { donner: [{ tag: "mort", a: choix.cibles[0], meta: { cause: "conquistador" } }] };
  },

  recevoir(tag, meta, r, partie, moi) {
    if (tag !== "mort" || meta.cause !== "vote" || !moi.memoire.balle || moi.memoire.garde) return;
    // Sans pouvoir (Ancien), enchanté ou maudit : il meurt comme un autre.
    if (partie.estEmpeche(moi, "conquistador")) return;
    prendreEnOtage(partie, moi);
    return r.bloquer("prend le maire en otage");
  },

  // L'aube qui suit le tir : fin de la garde, l'otage est libéré, le Conquistador est emprisonné.
  aube(partie, moi) {
    if (!moi.memoire.tonnerre) return;
    moi.memoire.garde = false;
    moi.memoire.tonnerre = false;
    const otage = partie.joueurs.find(j => j.id === moi.memoire.otage);
    for (const protege of partie.joueurs.filter(j => gardePar(j) === moi.id)) {
      partie.retirerTag(protege, "garde", 0);
      partie.retirerTag(protege, "otage", 0);
    }
    // Seul et maire : il perd son écharpe en prison, le village en élira un autre.
    if (!otage) partie.retirerTag(moi, "maire", 0);
    const texte = otage
      ? `À l'aube, ${moi.nom} relâche ${otage.nom} et se rend : il est emprisonné. Il ne parlera plus, ne votera plus, et personne ne peut voter contre lui.`
      : `À l'aube, ${moi.nom} sort de son palais et se rend : il est emprisonné. Il ne parlera plus, ne votera plus, et personne ne peut voter contre lui.`;
    return {
      donner: [{ tag: "prisonnier", a: moi.id }],
      infos: [{ pour: "tous", texte }]
    };
  }
};

/** L'id du Conquistador qui garde ce joueur, ou undefined. */
function gardePar(joueur: Joueur): string | undefined {
  const conquistador = joueur.tags.find(t => t.type === "garde")?.conquistador;
  return typeof conquistador === "string" ? conquistador : undefined;
}

/** Voté avec sa balle : il prend le maire en otage, ou se retranche seul s'il est le maire (ou s'il n'y en a pas). */
function prendreEnOtage(partie: Partie, moi: Joueur): void {
  const maire = partie.joueursAvecTag("maire")[0];
  const otage = maire && maire.id !== moi.id ? maire : undefined;
  moi.memoire.garde = true;
  moi.memoire.otage = otage?.id;
  const proteges = otage ? [moi, otage] : [moi];
  const texte = otage
    ? `${moi.nom} brandit un bâton de foudre et prend ${otage.nom}, le maire, en otage : le vote s'arrête là. C'est le conquistador ! Personne ne peut plus voter contre eux, et rien ne les atteint.`
    : `${moi.nom} brandit un bâton de foudre et s'enferme dans son palais : le vote s'arrête là. C'est le conquistador ! Personne ne peut plus voter contre lui, et rien ne l'atteint.`;
  appliquerResultat(partie, {
    donner: [
      ...proteges.map(j => ({ tag: "garde", a: j.id, meta: { conquistador: moi.id } })),
      ...(otage ? [{ tag: "otage", a: otage.id }] : [])
    ],
    infos: [{ pour: "tous", texte }]
  }, "conquistador");
}

/**
 * Tags qui ne font de mal à personne : la garde les laisse passer (protection du Salvateur, bénédiction,
 * fèves héritées, passation de l'écharpe…) et les tags de la garde elle-même.
 */
const INOFFENSIFS = new Set([
  "protege", "protege_hier", "sauve", "benediction", "delivre", "recharge", "or", "maire", "renforce",
  "totem", "immunise", "eclaire", "garde", "otage", "tonnerre", "prisonnier", "vent"
]);

/**
 * Appelée par recevoir.ts AVANT tout le reste, pour chaque tag donné à un joueur. Un joueur sous la garde
 * d'un Conquistador ne reçoit rien de nuisible. Si c'est une CARTE qui s'y essaie et que la balle est encore
 * là, le bâton de foudre tonne. Renvoie l'issue, ou undefined si la garde ne joue pas.
 * ATTENTION : une conséquence de l'aube (une peste attrapée avant la prise d'otage qui progresse) est bloquée
 * aussi, mais ne fait pas tirer : personne n'a rien tenté cette nuit.
 */
export function gardeDuConquistador(partie: Partie, joueur: Joueur, tag: string, meta: Meta, r: Reponses): Issue | undefined {
  const idDuGardien = gardePar(joueur);
  if (!idDuGardien || INOFFENSIFS.has(tag)) return undefined;
  const gardien = partie.joueur(idDuGardien);
  const source = meta.source;
  const parUneCarte = typeof source === "string" && source !== "conquistador" && partie.estUneCarte(source) && !meta.consequence;
  if (parUneCarte && gardien.memoire.balle) {
    tirerLeBatonDeFoudre(partie, gardien);
    return r.bloquer(`le bâton de foudre fait fuir ${partie.titre(source)}`);
  }
  return r.bloquer("sous la garde du conquistador");
}

/** Le tir défensif : la balle part, et les protégés deviennent intouchables jusqu'à l'aube. */
function tirerLeBatonDeFoudre(partie: Partie, gardien: Joueur): void {
  gardien.memoire.balle = false;
  gardien.memoire.tonnerre = true;
  const proteges = partie.joueurs.filter(j => gardePar(j) === gardien.id);
  const noms = proteges.map(j => j.nom).join(" et ");
  appliquerResultat(partie, {
    donner: proteges.map(j => ({ tag: "tonnerre", a: j.id, meta: { expire: "aube" as const } })),
    // POURQUOI une info adressée au Conquistador : elle s'affiche TOUT DE SUITE dans le panneau de l'oracle
    // (DerniersResultats), qui l'annonce sur-le-champ, même en pleine nuit.
    infos: [{
      pour: gardien.id,
      texte: `À annoncer tout de suite, yeux fermés : « Un coup de tonnerre déchire le silence : le conquistador a utilisé son bâton de foudre. Loups comme villageois n'ont jamais vu une telle arme : personne n'osera plus approcher ${noms} jusqu'à l'aube. »`
    }]
  }, "conquistador");
}

export default conquistador;
