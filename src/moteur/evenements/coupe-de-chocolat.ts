import type { Evenement } from "../types";

/**
 * COUPE DE KAKAW (coupe de chocolat) : le maire partage la boisson des rois et des mariages avec
 * une personne désignée. Ils deviennent amoureux.
 *
 * PATTERN : même contrat qu'un rôle. Le maire tient la place de « moi » ; la cible « un_autre » l'exclut.
 * FLUX : agir() DONNE « amoureux » aux deux, comme Cupidon. recevoir.ts AJOUTE le partenaire aux liens
 * existants : un maire déjà amoureux agrandit son réseau, et la mort de l'un emporte tous les autres.
 * POURQUOI une annonce publique, contrairement à Cupidon : le maire désigne devant tout le village.
 */
const coupeDeChocolat: Evenement = {
  alias: "coupe-de-chocolat",
  titre: "Coupe de kakaw",
  image: "🍫",
  description: "Le maire offre une coupe de kakaw, l'eau amère au cacao et aux épices des rois et des mariages, à la personne de son choix. Ils deviennent amoureux.",
  explication: [
    "Le maire désigne une personne, jamais lui-même, et partage avec elle la coupe de kakaw : de l'eau, de la poudre de cacao, du piment et des épices, battus jusqu'à mousser. On l'offrait aux rois et aux mariés.",
    "Le maire et cette personne deviennent amoureux, devant tout le village. Si l'un meurt, l'autre meurt de chagrin.",
    "Ils rejoignent le camp des amoureux : ils gagnent s'ils sont, avec les autres amoureux, strictement plus nombreux que les autres vivants. Chaque nuit, ils se retrouvent à la Réunion des amoureux.",
    "Un maire déjà amoureux garde ses anciens liens : le nouveau s'ajoute, et la mort de l'un peut emporter tout le réseau."
  ],

  decision: (_partie, maire) => ({
    message: `${maire.nom}, le maire, offre la coupe de kakaw à une personne : ils deviennent amoureux.`,
    choix: [{ id: "offrir", label: "Offrir la coupe", cible: "un_autre" }]
  }),

  agir(choix, partie, maire) {
    const elu = partie.joueur(choix.cibles[0]);
    return {
      donner: [
        { tag: "amoureux", a: maire.id, meta: { partenaires: [elu.id] } },
        { tag: "amoureux", a: elu.id, meta: { partenaires: [maire.id] } }
      ],
      infos: [{ pour: "tous", texte: `${maire.nom} et ${elu.nom} partagent la coupe de kakaw : ils sont désormais amoureux.` }]
    };
  }
};

export default coupeDeChocolat;
