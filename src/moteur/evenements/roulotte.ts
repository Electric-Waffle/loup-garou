import { distanceDuPlusProche } from "../distance";
import type { Partie } from "../partie";
import { donnerTag } from "../recevoir";
import type { Decision, Evenement, OptionChoix } from "../types";

/**
 * POK-TA-POK (la « roulotte » : une roulette) : le maire mise sa vie sur une couleur.
 *
 * Déroulé (plusieurs décisions, d'où Evenement.fini) :
 *   1. decision() : le maire choisit rouge, noir ou vert ;
 *   2. agir() : lancerLaBalle() tire la case de la roue, et range le résultat dans partie.etatDuJour.roulotte ;
 *   2 bis. l'oracle ACCEPTE le résultat, ou relance la roue en secret, autant de fois qu'il veut (il peut tricher) ;
 *      rien ne se passe tant qu'il n'a pas accepté (decisionDeLaBalle) ;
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
  etape: "accepter" | "enchanter" | "passer" | "fini"; // la décision attendue ensuite (accepter : l'oracle peut relancer)
  lancers: number;              // combien de fois la roue a tourné aujourd'hui : chaque relance rejoue l'animation
  notesOracle: string[];        // ce que l'oracle doit savoir ou montrer, sans le dire à voix haute
}

// POURQUOI des libellés courts : au téléphone, les trois couleurs tiennent sur UNE ligne de boutons, et la
// consigne reste visible au-dessus. Les chances sont dites dans le message de la décision.
export const COULEURS: OptionChoix[] = [
  { id: "rouge", label: "🔴 Rouge", cible: "aucune" },
  { id: "noir", label: "⚫ Noir", cible: "aucune" },
  { id: "vert", label: "🟢 Vert", cible: "aucune" }
];

export const CHANCES = "Rouge ou noir : 2 chances sur 5 ; vert : 1 sur 5.";

/**
 * Lance (ou relance) la balle : tire une case, range le résultat dans l'état du jour et le renvoie.
 * Le résultat attend d'être accepté par l'oracle (étape « accepter ») : il n'a encore aucun effet.
 */
export function lancerLaBalle(partie: Partie, demande: string): ResultatRoulotte {
  const caseTombee = Math.floor(partie.aleatoire() * CASES_DE_LA_ROUE.length);
  const tombee = CASES_DE_LA_ROUE[caseTombee];
  const precedente = partie.etatDuJour.roulotte as ResultatRoulotte | undefined;
  const resultat: ResultatRoulotte = {
    demande: demande as CouleurRoulotte,
    tombee,
    caseTombee,
    gagne: tombee === demande,
    etape: "accepter",
    lancers: (precedente?.lancers ?? 0) + 1,
    notesOracle: []
  };
  partie.etatDuJour.roulotte = resultat;
  return resultat;
}

/**
 * La décision qui suit chaque lancer, pour les deux roulottes : accepter le résultat, ou relancer en secret.
 * POURQUOI : l'oracle peut tricher pour la partie (sauver un maire, punir les loups morts…). Le joueur voit
 * seulement la roue tourner.
 * POURQUOI « effet » dans le libellé : l'oracle sait ce qu'il valide avant d'appuyer (« Accepter : Bob meurt »).
 */
export function decisionDeLaBalle(effet: string): Decision {
  return {
    // Pas de message : la consigne est écrite à côté de la roue (Roulotte.tsx), là où le téléphone a de la place.
    choix: [
      { id: "accepter", label: `✔ Accepter : ${effet}`, cible: "aucune" },
      { id: "relancer", label: "🎲 Relancer", cible: "aucune" }
    ]
  };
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

  fini: (partie) => (partie.etatDuJour.roulotte as ResultatRoulotte | undefined)?.etape === "fini",

  decision(partie, maire) {
    const balle = partie.etatDuJour.roulotte as ResultatRoulotte | undefined;
    if (balle) return decisionDeLaBalle(balle.gagne ? `${maire.nom} vit` : `${maire.nom} meurt`);
    return {
      message: `${maire.nom}, le maire, mise sa vie sur une couleur : juste, il vit ; faux, il meurt. ${CHANCES} Le vert gagnant donne un indice.`,
      choix: COULEURS
    };
  },

  agir(choix, partie, maire) {
    const enCours = partie.etatDuJour.roulotte as ResultatRoulotte | undefined;
    // 1. La couleur, ou une relance : la balle roule, rien n'arrive encore.
    if (!enCours || choix.id === "relancer") {
      lancerLaBalle(partie, enCours?.demande ?? choix.id);
      return;
    }
    // 2. L'oracle accepte : le résultat s'applique.
    const balle = enCours;
    balle.etape = "fini";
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
