import type { Role } from "../types";

/**
 * FAUX PARLEUR : un orateur au service des loups. Distribué directement, ou atteint par un Beau
 * Parleur qui choisit de le devenir la nuit 1 (tag "devient", sa mémoire le suit).
 *
 * Déroulé :
 *   1. Il compte comme un loup. La nuit, avec la meute ou non : option « Hybrides » (hybrides.ts).
 *   2. Deux vies face aux loups (un Loup barbare peut le mordre) : sa première mort par morsure
 *      devient "vie_perdue".
 *   3. S'il est maire : avantVote() suspend chaque vote. L'oracle lui montre en secret la carte
 *      de l'accusé, puis il laisse la mort avoir lieu, ou, UNE fois par partie, relance le vote
 *      (pour sauver un loup, cette fois).
 *
 * POURQUOI pas d'appel de nuit à lui : decision() ne sert qu'au vote suspendu, quand il est maire.
 * POURQUOI la mémoire d'un Beau Parleur devenu Faux Parleur ne gêne pas : il choisit son camp la
 * nuit 1, avant toute élection. Il n'a donc jamais relancé de vote, et relanceUtilisee vaut false.
 */
const fauxParleur: Role = {
  alias: "faux-parleur",
  titre: "Faux Parleur",
  image: "🎭",
  camp: "loups",
  hybride: true,
  description: "Un orateur à la langue de serpent, au service de la meute. Il vote avec les loups et survit à leur première attaque. Maire, il voit la carte de chaque accusé avant sa mort et peut, une fois par partie, relancer le vote.",
  explication: [
    "Un Beau Parleur au service des loups : distribué directement, ou atteint par un Beau Parleur qui a choisi la meute.",
    "Avec la meute, il suit l'option « Hybrides » de la préparation : masqué (il ne se réveille pas), éveillé (il se réveille sans voter), cannibale (il vote la victime) ou frère de meute (un vrai loup, qui survit seul). Sauf en frère de meute, il meurt à l'aube s'il ne reste plus de vrai loup.",
    "Il a deux vies face aux loups, comme le Beau Parleur.",
    "Maire, il voit en secret la carte de chaque accusé avant sa mort, et peut relancer le vote une fois par partie : de quoi sauver un loup.",
    "Son pouvoir de maire ne compte que s'il a été élu grâce à son éloquence, sans avoir révélé sa carte. S'il s'est fait élire en laissant entendre qu'il était Beau Parleur ou Faux Parleur, il n'a pas de pouvoir : c'est l'oracle qui en juge.",
    "Dans ce cas, à chaque vote, l'oracle choisit simplement « Laisser le vote », sans lui montrer la carte de l'accusé.",
    "Il peut aussi devenir maire plus tard dans la partie : il a donc intérêt à garder sa carte secrète jusqu'au bout.",
    "Carte hybride : à sa mort, l'oracle annonce « Beau Parleur », sans jamais révéler le camp que le joueur avait choisi."
  ],
  conseil: [
    "Les armes du Beau Parleur, au service de la meute. Ne révélez jamais votre rôle : sinon, l'oracle ne vous montrera pas les cartes.",
    "Maire, gardez votre unique relance pour sauver un loup du bûcher, et justifiez-la devant le village : il faut qu'il vous croie juste… alors que vous ne l'êtes pas."
  ],
  init: () => ({ relanceUtilisee: false }),

  recevoir(tag, meta, r, partie, moi) {
    // Sans pouvoir (Ancien éliminé par le village) : plus de seconde vie, il meurt comme un autre.
    if (tag === "mort" && meta.cause === "mordu" && !partie.aTag(moi, "vie_perdue") && !partie.aTag(moi, "impuissant")) {
      return r.transformer("vie_perdue");
    }
  },

  avantVote(partie, moi) {
    if (partie.aTag(moi, "maire")) partie.mettreEnAttente("faux-parleur", moi);
  },

  decision(partie, moi) {
    const accuse = partie.joueur(partie.voteEnSuspens!);
    const peutRelancer = !moi.memoire.relanceUtilisee;
    return {
      message: `Montrez en secret au maire la carte de ${accuse.nom} : ${partie.titre(accuse.role)}.`
        + (peutRelancer ? " Il peut relancer le vote, une seule fois dans la partie." : " (Il a déjà relancé un vote.)"),
      choix: [
        { id: "executer", label: "Laisser le vote", cible: "aucune" },
        ...(peutRelancer ? [{ id: "relancer", label: "Relancer le vote", cible: "aucune" as const }] : [])
      ]
    };
  },

  agir(choix, partie, moi) {
    const relancer = choix.id === "relancer";
    if (relancer) moi.memoire.relanceUtilisee = true;
    partie.trancherLeVote(relancer);
  }
};

export default fauxParleur;
