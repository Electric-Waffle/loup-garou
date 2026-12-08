import type { DecisionCourante, Partie } from "../partie";
import type { Evenement } from "../types";

/**
 * KHIPU MAUDIT (démon des nombres) : le village doit retenir une liste de nombres, ou perdre son vote.
 *
 * Déroulé :
 *   1. appliquer() : avant le débat, tire la liste (entre 2 et 3,5 nombres par joueur vivant, chacun
 *      de 0 à 99) et la donne en annonce publique : l'oracle la lit au village ;
 *   2. le débat a lieu normalement ;
 *   3. « Faire réciter le khipu » remplace « Passer au vote » (remplaceLeVote) : une décision urgente
 *      (pseudo-carte ALIAS_RECITATION) montre la bonne liste à l'oracle, qui dit si le village l'a
 *      récitée dans l'ordre ;
 *   4. dans l'ordre : le vote a lieu (Partie.consulterLeTotem, puis l'écran du vote). Sinon :
 *      Partie.conclureUnJeuDuVote(undefined), le jour se termine sans éliminé.
 *
 * POURQUOI la liste dans partie.etatDuJour : elle doit être la même à l'annonce et à la vérification,
 * et un nouvel événement la vide d'office.
 * CONCEPT : un khipu est un faisceau de cordelettes à nœuds où les Incas notaient les nombres.
 */
export const ALIAS_RECITATION = "khipu";

/** Entre 2 et 3,5 nombres par joueur vivant (bornes incluses), chacun entre 0 et 99. */
export function tirerLeKhipu(partie: Partie): number[] {
  const vivants = partie.vivants().length;
  const min = Math.ceil(2 * vivants);
  const max = Math.floor(3.5 * vivants);
  const combien = min + Math.floor(partie.aleatoire() * (max - min + 1));
  return Array.from({ length: combien }, () => Math.floor(partie.aleatoire() * 100));
}

const lisible = (nombres: number[]) => nombres.join(" · ");

/** La vérification, à la fin du débat : l'oracle voit la bonne liste et tranche. */
export function decisionDeLaRecitation(partie: Partie): Omit<DecisionCourante, "urgente"> {
  return {
    alias: ALIAS_RECITATION,
    titre: "Khipu maudit",
    image: "🪢",
    porteurs: [],
    decision: {
      // Pas de message : la liste et la consigne sont dessinées par l'interface (Khipu.tsx), case par case.
      choix: [
        { id: "juste", label: "✔ Tout juste : on vote", cible: "aucune" },
        { id: "faux", label: "✘ Une erreur", cible: "aucune" }
      ]
    }
  };
}

const demonDesNombres: Evenement = {
  alias: "demon-des-nombres",
  titre: "Khipu maudit",
  image: "🪢",
  description: "Un démon noue un khipu de nombres et le lit au village. Après le débat, le village doit les réciter dans l'ordre : à la moindre erreur, il n'y a pas de vote.",
  explication: [
    "Avant le débat, l'oracle lit une liste de nombres de 0 à 99. Elle en compte entre 2 et 3,5 fois le nombre de joueurs vivants : avec 8 vivants, de 16 à 28 nombres.",
    "Le débat a lieu normalement. Le village peut s'organiser pour retenir la liste, mais personne n'a le droit de l'écrire.",
    "À la fin du débat, le village récite les nombres. Dans le bon ordre, sans en oublier un : le vote a lieu.",
    "À la moindre erreur, il n'y a pas de vote aujourd'hui : personne n'est éliminé, et la nuit tombe."
  ],
  rappelDebat: "Khipu maudit : après le débat, le village devra réciter les nombres dans l'ordre. Personne ne les écrit.",

  appliquer(partie) {
    const nombres = tirerLeKhipu(partie);
    partie.etatDuJour.khipu = nombres;
    return { infos: [{ pour: "tous", texte: `Le khipu maudit, à lire lentement, une seule fois : ${lisible(nombres)}.` }] };
  },

  remplaceLeVote: {
    bouton: "Faire réciter le khipu",
    // Le joueur de l'entrée d'attente ne sert qu'à la remplir : la décision ne désigne personne.
    lancer: partie => partie.attente.push({ alias: ALIAS_RECITATION, joueur: partie.joueurs[0].id })
  }
};

export default demonDesNombres;
