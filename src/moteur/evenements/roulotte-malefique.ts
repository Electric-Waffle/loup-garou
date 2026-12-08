import type { Evenement } from "../types";
import { CHANCES, COULEURS, decisionDeLaBalle, lancerLaBalle, NOM_DE_COULEUR, type ResultatRoulotte } from "./roulotte";

/** L'état de la balle du jour, tel que roulotte.ts l'y a rangé. */
const balleDuJour = (partie: { etatDuJour: Record<string, any> }) => partie.etatDuJour.roulotte as ResultatRoulotte | undefined;

/**
 * JEU DE BALLE DE XIBALBA (roulotte maléfique) : la même roue, mais jouée par un loup DÉJÀ MORT. Il mise la
 * chance des loups, pas sa vie.
 *
 * Déroulé (trois décisions au plus, d'où Evenement.fini) :
 *   1. un loup mort (le premier dans l'ordre des sièges, porte-parole des loups morts) choisit une couleur ;
 *   1 bis. l'oracle accepte le résultat, ou relance la roue autant de fois qu'il veut (decisionDeLaBalle) ;
 *   2. balle sur sa couleur : il désigne un joueur, enchanté jusqu'à la fin de la nuit prochaine (« enchante »,
 *      comme la Fée : sa carte ne fait rien ce soir). Sinon : les loups ne feront que manger ce soir
 *      (etatEvenements.loupsBridesNuit, lu par decisionCourante : ni barbare, ni hypnotiseur, ni voyante…) ;
 *   3. vert gagné : il peut en plus faire passer un vote, comme la Larme d'Ixchel, une seule fois. On lui demande
 *      tout de suite, puis chaque matin tant qu'il ne l'a pas fait (Partie.suiteDeLAube, pseudo-carte « pouvoir-du-vote »).
 *
 * POURQUOI possible() : sans loup mort, la roulotte n'a pas de joueur ; elle n'est tout simplement pas tirée
 * (contrairement aux Voix d'outre-tombe, que l'oracle doit alors remplacer à la main).
 * ATTENTION : le vert gagné donne l'enchantement ET le pouvoir du vote : c'est un bonus, pas un remplacement.
 * ATTENTION : les loups sont bridés la nuit qui suit CE jour, soit le tour suivant : tour + 1.
 */
const roulotteMalefique: Evenement = {
  alias: "roulotte-malefique",
  titre: "Jeu de balle de Xibalba",
  image: "🎡",
  description: "Depuis le monde d'en bas, un loup mort mise la chance des loups sur une couleur. Gagné, il enchante un joueur ; perdu, les loups ne peuvent que manger ce soir. Sur le vert, il peut en plus faire passer un vote.",
  explication: [
    "Un loup mort (le premier dans l'ordre des sièges, qui parle au nom des loups morts) choisit une couleur. Même disque que le Pok-ta-pok : 2 cases rouges, 2 noires, 1 verte. Rouge et noir ont 2 chances sur 5, le vert 1 chance sur 5.",
    "Si la balle tombe sur sa couleur, il désigne un joueur : il est enchanté, comme par la Fée, et sa carte ne fait rien cette nuit. L'enchantement dure jusqu'à la fin de l'aube suivante.",
    "Si elle tombe ailleurs, les loups perdent leurs pouvoirs cette nuit : ils ne peuvent que manger. Pas de massacre du Loup barbare, ni d'hypnotisme, de vision, d'amour ou d'ignifugation : seulement le choix de la victime.",
    "S'il avait choisi le vert et qu'il tombe, le loup mort gagne en plus un pouvoir à usage unique : faire passer le vote, comme la Larme d'Ixchel (ni débat ni vote ce jour-là, on retourne à la nuit). On le lui demande tout de suite, puis chaque matin tant qu'il ne l'a pas utilisé, même un autre jour.",
    "Il faut au moins un loup mort : sans lui, cet événement n'est pas tiré."
  ],

  possible: (partie) => partie.loupsMorts().length > 0,
  acteur: (partie) => partie.loupsMorts()[0],
  fini: (partie) => balleDuJour(partie)?.etape === "fini",

  decision(partie, loupMort) {
    const balle = balleDuJour(partie);
    if (!balle) {
      return {
        message: `${loupMort.nom}, loup mort, mise la chance des loups sur une couleur : juste, il enchante un joueur ; faux, les loups ne feront que manger ce soir. ${CHANCES} Le vert gagnant fait aussi passer un vote.`,
        choix: COULEURS
      };
    }
    if (balle.etape === "accepter") {
      return decisionDeLaBalle(balle.gagne ? `${loupMort.nom} enchante` : "loups privés de pouvoirs");
    }
    if (balle.etape === "enchanter") {
      return {
        message: `La balle a donné raison à ${loupMort.nom}. Il désigne le joueur qui sera enchanté : sa carte ne fera rien cette nuit.`,
        choix: [{ id: "enchanter", label: "Enchanter", cible: "un_joueur" }]
      };
    }
    return {
      message: `Le vert est tombé : ${loupMort.nom} peut faire passer le vote, une seule fois. Le fait-il aujourd'hui ? Sinon, la question lui sera reposée chaque matin.`,
      choix: [
        { id: "oui", label: "Faire passer le vote aujourd'hui", cible: "aucune" },
        { id: "non", label: "Plus tard", cible: "aucune" }
      ]
    };
  },

  agir(choix, partie, loupMort) {
    const balle = balleDuJour(partie);

    // 1. La couleur, ou une relance : la balle roule, rien n'arrive encore.
    if (!balle || (balle.etape === "accepter" && choix.id === "relancer")) {
      lancerLaBalle(partie, balle?.demande ?? choix.id);
      return;
    }

    // 1 bis. L'oracle accepte le résultat : il s'applique.
    if (balle.etape === "accepter") {
      const nouvelle = balle;
      const infos = [{
        pour: "tous",
        texte: `Les loups morts misaient sur le ${NOM_DE_COULEUR[nouvelle.demande]} : la balle s'arrête sur le ${NOM_DE_COULEUR[nouvelle.tombee]}.`
      }];
      if (nouvelle.gagne) {
        nouvelle.etape = "enchanter";
        // Le vert gagné ajoute le pouvoir du vote ; il sera proposé après l'enchantement.
        if (nouvelle.tombee === "vert") partie.etatEvenements.pouvoirDuVote = true;
        nouvelle.notesOracle.push(`${loupMort.nom} va enchanter un joueur.`);
      } else {
        nouvelle.etape = "fini";
        partie.etatEvenements.loupsBridesNuit = partie.tour + 1;
        nouvelle.notesOracle.push("Ce soir, les loups ne pourront que manger : aucun autre pouvoir de loup.");
      }
      return { infos };
    }

    // 2. L'enchantement.
    if (balle.etape === "enchanter") {
      balle.etape = balle.tombee === "vert" ? "passer" : "fini";
      return { donner: [{ tag: "enchante", a: choix.cibles[0], meta: { expire: "aube" as const } }] };
    }

    // 3. Le vote à passer, une seule fois : « oui » consomme le pouvoir, « non » le garde pour un autre matin.
    balle.etape = "fini";
    partie.etatEvenements.pouvoirDemandeLe = partie.tour;
    if (choix.id === "oui") {
      partie.etatEvenements.pouvoirDuVote = false;
      partie.etatEvenements.jourSaute = partie.tour;
      return { infos: [{ pour: "tous", texte: `${loupMort.nom} fait passer le vote : il n'y aura ni débat ni vote aujourd'hui.` }] };
    }
    balle.notesOracle.push(`${loupMort.nom} garde son pouvoir : on lui demandera chaque matin s'il fait passer le vote.`);
  }
};

export default roulotteMalefique;
