import { distanceDuPlusProche } from "../distance";
import type { Partie } from "../partie";
import { donnerTag } from "../recevoir";
import type { Evenement, OptionChoix } from "../types";

/**
 * POK-TA-POK (la « roulotte » : une roulette) : le maire mise sa vie sur une couleur.
 *
 * Déroulé :
 *   1. decision() : le maire choisit rouge, noir ou vert ;
 *   2. agir() : lancerLaBalle() tire la case de la roue, et range le résultat dans partie.etatDuJour.roulotte ;
 *   3. balle sur la couleur choisie : le maire vit. Sinon, il meurt (par donnerTag, comme tous les autres morts) ;
 *   4. vert gagné : en plus, il apprend à combien de places il est du non-villageois le plus proche, comme
 *      le Sourcier (distanceDuPlusProche).
 * L'interface lit le résultat dans etatDuJour pour animer la roue ; le moteur, lui, ne dessine rien.
 *
 * CONCEPT : la roue a 5 cases, 2 rouges, 2 noires, 1 verte. On tire une case au hasard, et les chances
 * 2/5, 2/5, 1/5 en découlent d'elles-mêmes : pas de table de probabilités à tenir à jour, et la roue dessinée
 * est exactement celle qu'on tire.
 * POURQUOI un tirage unique ici et pas dans l'interface : le résultat doit être le même quel que soit le nombre
 * de rendus de l'écran, et testable (partie.aleatoire est injectable).
 */
export type CouleurRoulotte = "rouge" | "noir" | "vert";

/** Les 5 cases de la roue, dans l'ordre où elles sont dessinées (sens des aiguilles d'une montre, depuis le haut). */
export const CASES_DE_LA_ROUE: CouleurRoulotte[] = ["rouge", "noir", "rouge", "noir", "vert"];

export const NOM_DE_COULEUR: Record<CouleurRoulotte, string> = { rouge: "rouge", noir: "noir", vert: "vert" };

/** Ce que l'événement retient de la balle, pour les décisions suivantes et pour l'animation. */
export interface ResultatRoulotte {
  demande: CouleurRoulotte;
  tombee: CouleurRoulotte;
  caseTombee: number;           // index dans CASES_DE_LA_ROUE
  gagne: boolean;
  etape: "enchanter" | "passer" | "fini"; // roulotte maléfique : la décision attendue ensuite
  notesOracle: string[];        // ce que l'oracle doit savoir ou montrer, sans le dire à voix haute
}

export const COULEURS: OptionChoix[] = [
  { id: "rouge", label: "🔴 Rouge (2 chances sur 5)", cible: "aucune" },
  { id: "noir", label: "⚫ Noir (2 chances sur 5)", cible: "aucune" },
  { id: "vert", label: "🟢 Vert (1 chance sur 5)", cible: "aucune" }
];

/** Lance la balle : tire une case, range le résultat dans l'état du jour et le renvoie. */
export function lancerLaBalle(partie: Partie, demande: string): ResultatRoulotte {
  const caseTombee = Math.floor(partie.aleatoire() * CASES_DE_LA_ROUE.length);
  const tombee = CASES_DE_LA_ROUE[caseTombee];
  const resultat: ResultatRoulotte = {
    demande: demande as CouleurRoulotte,
    tombee,
    caseTombee,
    gagne: tombee === demande,
    etape: "fini",
    notesOracle: []
  };
  partie.etatDuJour.roulotte = resultat;
  return resultat;
}

const roulotte: Evenement = {
  alias: "roulotte",
  titre: "Jeu de balle Pok-ta-pok",
  image: "🎡",
  description: "Le maire mise sa vie sur une couleur du disque sacré. Si la balle tombe dessus, il vit ; sinon, il meurt. Sur le vert, s'il gagne, il apprend à quelle distance se trouve le non-villageois le plus proche.",
  explication: [
    "Le maire choisit une couleur : rouge, noir ou vert. Le disque a 5 cases : 2 rouges, 2 noires et 1 verte. Rouge et noir ont donc 2 chances sur 5 de tomber, et le vert 1 chance sur 5.",
    "On lance la balle. Si elle s'arrête sur la couleur choisie, le maire reste en vie. Sinon, il meurt, comme n'importe quelle mort : chagrin des amoureux, tir du Chasseur, invulnérabilité du Loup vampire…",
    "S'il a choisi le vert et que la balle y tombe, il gagne en plus une information : l'oracle lui montre à combien de places il se trouve du non-villageois vivant le plus proche (même calcul que le Sourcier, voisin = 1 place, 0 = aucun autre).",
    "Le vert est donc le pari le plus risqué, mais le seul qui rapporte quelque chose. Le maire mort, le village en élira un autre à l'aube."
  ],

  decision: (_partie, maire) => ({
    message: `${maire.nom}, le maire, mise sa vie sur une couleur. Si la balle tombe dessus, il reste en vie ; sinon, il meurt. S'il gagne sur le vert (1 chance sur 5), il apprend à combien de places il est du non-villageois le plus proche.`,
    choix: COULEURS
  }),

  agir(choix, partie, maire) {
    const balle = lancerLaBalle(partie, choix.id);
    const couleur = NOM_DE_COULEUR[balle.tombee];
    if (balle.gagne) {
      const infos = [{ pour: "tous", texte: `La balle s'arrête sur le ${couleur} : ${maire.nom} a vu juste, il reste en vie.` }];
      if (balle.tombee === "vert") {
        const distance = distanceDuPlusProche(partie, maire);
        balle.notesOracle.push(distance === 0
          ? `Montrez au maire ${maire.nom} : il n'y a aucun autre non-villageois en vie.`
          : `Montrez au maire ${maire.nom}, sans un mot : le non-villageois le plus proche est à ${distance} place${distance > 1 ? "s" : ""} de lui.`);
        infos.push({ pour: maire.id, texte: `Distance au non-villageois le plus proche : ${distance}.` });
      }
      return { infos };
    }
    // ATTENTION : donnerTag directement, pas { donner } : le texte public dépend de l'issue réelle. Un maire
    // protégé (Ancien, Loup vampire invulnérable…) survit, et l'annonce ne doit pas dire le contraire.
    donnerTag(partie, maire, "mort", { source: "roulotte", cause: "roulotte" });
    const sort = maire.vivant ? "mais il en réchappe de justesse" : "il est éliminé";
    return { infos: [{ pour: "tous", texte: `La balle s'arrête sur le ${couleur}, pas sur le ${NOM_DE_COULEUR[balle.demande]} : ${maire.nom} — ${sort}.` }] };
  }
};

export default roulotte;
