import type { DecisionCourante, Partie } from "./partie";

/**
 * JEUX DE LA MORT : le jeu qui REMPLACE le vote (événement « jeux-de-la-mort »).
 *
 * Règle : un compteur secret part de 50. À tour de rôle, dans l'ordre des sièges, chaque joueur vivant
 * retire 1, 2 ou 3. Le MENEUR joue aussi, en dernier de chaque tour de table. Celui qui fait tomber le
 * compteur à 0 ou moins perd : il meurt comme s'il avait été voté (Partie.conclureUnJeuDuVote).
 *
 * Déroulé : lancerLesJeux() est appelé par Partie.ouvrirVote() à la place du vote ; chaque tour est une
 * DÉCISION URGENTE (la pseudo-carte « jeux-de-la-mort ») que jouerLesJeux() résout, puis il en rouvre une
 * pour le suivant. Même mécanique que le totem d'immunité.
 *
 * POURQUOI le compteur n'est dans AUCUN affichage ni dans le journal : le meneur joue sans le connaître,
 * c'est tout l'intérêt. Le choix de chaque joueur n'est donc pas journalisé non plus (voir Partie.jouer).
 * ATTENTION : si le perdant paie avec son or, la mort est consommée : le compteur repart de 50 et le jeu
 * reprend au joueur suivant.
 * ATTENTION : si le meneur perd, il « meurt » : personne n'est éliminé, mais c'est l'APOCALYPSE (Partie.perdreLesPouvoirs :
 * plus de pouvoirs, plus d'événements que le Soleil). Quand c'est un joueur qui perd, il meurt simplement : rien d'autre ne change.
 */
export const ALIAS_JEUX = "jeux-de-la-mort";

/** Le meneur dans l'ordre de passage (ce n'est pas un joueur de la table). */
const MENEUR = "meneur";

interface EtatDesJeux {
  restant: number;
  ordre: string[]; // ids des joueurs vivants, puis MENEUR
  index: number;   // à qui le tour
}

const etatDe = (partie: Partie) => partie.etatDuJour.jeux as EtatDesJeux;

/** Rouvre la décision urgente pour celui dont c'est le tour. */
function ouvrirLeTour(partie: Partie): void {
  const jeux = etatDe(partie);
  const id = jeux.ordre[jeux.index];
  // Le meneur n'a pas de joueur : l'entrée d'attente porte un id quelconque, decisionDesJeux() relit l'état.
  partie.attente.push({ alias: ALIAS_JEUX, joueur: id === MENEUR ? partie.joueurs[0].id : id });
}

export function lancerLesJeux(partie: Partie): void {
  partie.etatDuJour.jeux = {
    restant: 50,
    ordre: [...partie.vivants().map(j => j.id), MENEUR],
    index: 0
  } satisfies EtatDesJeux;
  ouvrirLeTour(partie);
}

/** La décision à afficher : trois boutons, le siège du joueur en surbrillance, jamais le nombre restant. */
export function decisionDesJeux(partie: Partie): Omit<DecisionCourante, "urgente"> {
  const jeux = etatDe(partie);
  const id = jeux.ordre[jeux.index];
  const joueur = id === MENEUR ? undefined : partie.joueur(id);
  const message = joueur
    ? `Demandez à ${joueur.nom} : « Combien ? ». Il retire 1, 2 ou 3. Le nombre restant reste secret.`
    : "C'est à vous de jouer, meneur, sans connaître le nombre restant : combien retirez-vous ?";
  return {
    alias: ALIAS_JEUX,
    titre: "Jeux de Hun Came",
    image: "💀",
    moi: joueur,
    porteurs: joueur ? [joueur] : [], // le siège du joueur s'allume (siege-actif)
    decision: {
      message,
      choix: ["1", "2", "3"].map(n => ({ id: n, label: n, cible: "aucune" as const }))
    }
  };
}

/** Un joueur (ou le meneur) retire son nombre. */
export function jouerLesJeux(partie: Partie, choixId: string): void {
  const jeux = etatDe(partie);
  const celuiQuiJoue = jeux.ordre[jeux.index];
  jeux.restant -= Number(choixId);
  jeux.index = (jeux.index + 1) % jeux.ordre.length;

  if (jeux.restant > 0) {
    ouvrirLeTour(partie);
    return;
  }

  // Le compteur est tombé : le dernier à jouer perd.
  const perdant = celuiQuiJoue === MENEUR ? undefined : partie.joueur(celuiQuiJoue);
  const annonce = perdant
    ? `${perdant.nom} retire le dernier nombre : il perd les jeux de la mort.`
    : "Le meneur retire le dernier nombre : c'est lui qui « meurt », personne n'est éliminé.";
  const conclu = partie.conclureUnJeuDuVote(perdant, { annonce, retour: "vote" });
  if (!conclu) {
    jeux.restant = 50; // l'or a payé : le compteur repart de 50, au joueur suivant
    ouvrirLeTour(partie);
    return;
  }
  // L'apocalypse : seulement si c'est le meneur qui « meurt ».
  if (!perdant) partie.perdreLesPouvoirs();
}
