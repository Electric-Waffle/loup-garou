import type { Role } from "../types";

/**
 * MARCHAND : un villageois qui commence la partie avec des fèves de cacao, la monnaie des Mayas.
 *
 * Déroulé :
 *   1. debut() lui DONNE le tag "or" avant la nuit 1.
 *   2. Toute la règle des fèves vit dans recevoir.ts (case "mort"), car elles changent de main :
 *      - voté par le village : il dépense ses fèves, la mort est consommée, nouveau débat où il parle seul ;
 *      - tué autrement : les fèves vont à un de ses tueurs vivants (tiré au hasard s'ils sont plusieurs) ;
 *      - aucun tueur vivant (Chasseur, peste, chagrin…) : le mourant choisit → décision ci-dessous.
 *
 * POURQUOI le tag s'appelle encore "or" : un alias ne change jamais (les réglages et les cas particuliers
 * le citent). Seuls les textes parlent de fèves de cacao : chez les Mayas et les Aztèques, on payait en
 * fèves ; l'or, « sueur du Soleil », servait aux temples et aux parures.
 * ATTENTION : cette décision n'est pas réservée au Marchand. Tout porteur de fèves qui meurt sans tueur
 * vivant la reçoit (un loup qui en a hérité et meurt de chagrin) : le titre affiché sera
 * « Marchand », mais `moi` est bien le mourant.
 */
const marchand: Role = {
  alias: "marchand",
  titre: "Marchand",
  image: "💰",
  camp: "village",
  partagee: true,
  description: "Un marchand des routes du Mayab, la besace pleine de fèves de cacao, la monnaie des Mayas. Voté, il les dépense pour un second vote où lui seul a la parole. Tué, ses fèves passent à son tueur.",
  explication: [
    "Il commence la partie avec des fèves de cacao : chez les Mayas, c'était la monnaie. L'or, lui, ne servait qu'aux temples et aux parures.",
    "Voté par le village, il dépense ses fèves : le vote est annulé, il a seul la parole pour se défendre, puis le village revote.",
    "Tué autrement, ses fèves passent à un de ses tueurs vivants : un loup s'il a été dévoré, la Sorcière s'il a été empoisonné, le Conquistador s'il l'a abattu…",
    "Sans tueur vivant (peste, chagrin…), il choisit lui-même à qui donner ses fèves.",
    "Les fèves appartiennent à celui qui les porte : un loup qui en hérite peut racheter son propre vote.",
    "La Pleureuse, le Fêtard, le Marchand et le Bâtisseur partagent la même carte : à sa mort, le village apprend seulement qu'un villageois est mort. Seuls le joueur et l'oracle savent lequel des quatre rôles c'était."
  ],
  conseil: [
    "Votre plus grande richesse, ce sont vos fèves. Pas parce qu'elles vous gardent en vie un peu plus longtemps, mais parce qu'elles vous offrent un pouvoir redoutable : parler pendant tout un débat, sans que personne ne puisse vous couper.",
    "Jouez l'espion : restez dans l'ombre, observez tout le monde, déduisez. Puis, vers le troisième tour, laissez-vous désigner au vote et déballez toutes vos déductions : elles peuvent retourner l'esprit de toute la table, et vous faire gagner la partie.",
    "Et surtout, cachez vos fèves : si un loup vous tue, elles passent à votre tueur, et cette tribune tomberait entre de mauvaises mains."
  ],

  debut: (_partie, moi) => ({
    donner: [{ tag: "or", a: moi.id }]
  }),

  // Pas d'appelNuit : cette décision n'existe qu'en urgence, quand un porteur d'or meurt.
  decision: (_partie, moi) => ({
    message: `${moi.nom} meurt avec des fèves de cacao : à qui les donne-t-il ? (« Passer » : elles sont perdues)`,
    choix: [{ id: "donner", label: "Donner les fèves", cible: "un_joueur" }]
  }),

  agir(choix, partie, moi) {
    // Le mort lâche ses fèves. Sur « Passer », agir n'est pas appelé : elles restent sur le mort, donc perdues.
    partie.retirerTag(moi, "or", 0);
    return {
      donner: [{ tag: "or", a: choix.cibles[0], meta: { source: moi.id, cause: "heritage" } }]
    };
  }
};

export default marchand;
