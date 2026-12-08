import type { Evenement } from "../types";

/**
 * BALANCE DE PACHACÁMAC (esprit de la justice) : le vote du jour punit le camp de l'éliminé.
 *   - un loup éliminé : la nuit suivante, les cartes du camp des loups ne font RIEN, pas même manger ;
 *   - un villageois éliminé : la nuit suivante, les cartes du camp du village ne font rien ;
 *   - un autre camp (Fou, Skinwalker, Aberration…) ou personne : rien.
 *
 * FLUX : apresVote() note le camp et la nuit dans partie.etatEvenements.justice ; la nuit venue,
 * Partie.decisionCourante() lit partie.campJugeCetteNuit() et remplace la décision de chaque carte
 * de ce camp par « ne fait rien ». Les étapes (Conciliabule, Réunion des amoureux) ont lieu quand même.
 * POURQUOI la règle est dans Partie et pas dans les rôles : comme l'enchantement de la Fée, elle vaut
 * pour toutes les cartes, présentes et futures, sans une ligne de leur côté.
 * ATTENTION : une carte HYBRIDE compte comme villageoise, même passée chez les loups. Sinon, punir les
 * loups après la mort d'un Rat-garou révélerait à tous le camp qu'il avait choisi.
 */
const espritDeLaJustice: Evenement = {
  alias: "esprit-de-la-justice",
  titre: "Balance de Pachacámac",
  image: "⚖️",
  description: "Pachacámac, l'esprit qui fait trembler la terre, pèse le vote du jour. Un loup éliminé : cette nuit, les loups ne font rien, pas même manger. Un villageois éliminé : cette nuit, les villageois ne font rien.",
  explication: [
    "Le débat et le vote se déroulent normalement. Puis Pachacámac pèse le joueur éliminé.",
    "Si c'est un loup, la nuit suivante, aucune carte du camp des loups n'agit : ils ne mangent personne, et les loups à pouvoir (Barbare, Hypnotiseur, Voyante…) ne font rien.",
    "Si c'est un villageois, la nuit suivante, aucune carte du camp du village n'agit : ni la Voyante, ni la Sorcière, ni le Salvateur… Les loups, eux, mangent normalement.",
    "Une carte hybride (Rat, Prêtre, Parleurs) compte comme un villageois, quel que soit le camp choisi : sa mort ne trahit rien.",
    "Si personne n'est éliminé, ou si c'est le Fou, le Skinwalker ou l'Aberration, rien ne se passe.",
    "Les rendez-vous de la nuit ont lieu quand même : le Conciliabule des loups et la Réunion des amoureux."
  ],
  rappelVote: "Balance de Pachacámac : un loup éliminé, les loups ne feront rien cette nuit (pas même manger) ; un villageois éliminé, ce sont les villageois.",

  apresVote(partie, elimine) {
    if (!elimine) return;
    const role = partie.roleDe(elimine);
    const camp = role.hybride ? "village" : role.camp;
    if (camp !== "loups" && camp !== "village") return;
    // FLUX : la nuit qui suit ce jour porte le numéro tour + 1 (nuitSuivante() incrémente le tour).
    partie.etatEvenements.justice = { nuit: partie.tour + 1, camp };
    const texte = camp === "loups"
      ? "La Balance de Pachacámac penche : un loup est tombé. Cette nuit, les loups ne feront rien, pas même manger."
      : "La Balance de Pachacámac penche : un villageois est tombé. Cette nuit, les villageois ne feront rien.";
    return { infos: [{ pour: "tous", texte }] };
  }
};

export default espritDeLaJustice;
