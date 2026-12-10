/* =====================================================================================
 *  Oracle.tsx — la page « Oracle » : tout ce que l'oracle peut faire dans l'application
 * =====================================================================================
 *
 *  Un tutoriel en texte, dans l'ordre d'une soirée : préparer, mener la nuit, mener le jour,
 *  corriger, finir. Les autres pages ne gardent que ce qui sert à jouer ; les gestes (appui long,
 *  échange de places, annuler…) sont expliqués ici, une fois pour toutes.
 *
 *  POURQUOI du JSX écrit à la main et pas une liste de données parcourue par un map() : chaque
 *  section a sa forme (une liste, un paragraphe, un mot en gras au milieu d'une phrase). Une
 *  structure de données imposerait la même forme à tout et se lirait moins bien que le texte lui-même.
 *  Les styles sont ceux des règles (classe .regles, page Explications) : les deux pages se ressemblent.
 * ===================================================================================== */

export function Oracle() {
  return (
    <div className="page">
      <section>
        <h2>Avant la partie</h2>
        <div className="regles">
          <h3>Options</h3>
          <ul>
            <li>Tout en haut, les réglages de la partie : durée du débat, relique, hybrides des loups, cartes fantômes, totem. Traditionnellement, le camp qui a perdu la partie précédente offre une relique à l'autre camp.</li>
            <li>Ajoutez les joueurs de la soirée, avec une photo si vous voulez.</li>
            <li>Activez les cartes que vous voulez voir en jeu. Vous pouvez renommer une carte ou changer son image.</li>
          </ul>
          <h3>Préparer</h3>
          <ul>
            <li><strong>Qui joue ?</strong> Cochez les présents : ils s'assoient à la table.</li>
            <li><strong>Touchez deux sièges</strong> l'un après l'autre : les deux joueurs échangent leur place. Placez-les comme ils sont assis en vrai.</li>
            <li><strong>Distribuer</strong> tire les cartes au hasard, en respectant le nombre de loups. Changer ce nombre efface la distribution.</li>
            <li><strong>Appui long (2 secondes)</strong> sur un siège, ou clic droit à la souris : choisissez vous-même la carte de ce joueur, parmi celles qui ne sont pas encore distribuées.</li>
            <li><strong>Lancer la partie</strong> reste collé en bas de l'écran : il dit ce qui manque tant qu'il est grisé.</li>
          </ul>
        </div>
      </section>

      <section>
        <h2>Mener la nuit</h2>
        <div className="regles">
          <p>
            Le panneau de l'oracle (en bas de l'écran au téléphone) appelle les cartes une par une. Il dit qui porte la
            carte, puis quelles cartes viendront ensuite, pour que vous sachiez toujours où vous en êtes.
          </p>
          <ul>
            <li><strong>Une option sans cible</strong> (« Rester Fée », « Ne rien faire ») se joue d'un seul toucher.</li>
            <li><strong>Une option qui vise quelqu'un</strong> : touchez l'option, puis le ou les sièges sur la table. Le grand bouton dit l'action (« Protéger : Jules ») : touchez-le pour valider.</li>
            <li>Quand une carte n'a qu'une option (Salvateur, loups…), elle est déjà choisie : touchez directement le siège.</li>
            <li>Plus de trois options (les vents de la Quena…) : choisissez dans la liste, puis touchez « Valider ».</li>
            <li>Le <strong>✕</strong> sur l'option choisie fait revenir les autres options et « Passer ».</li>
            <li><strong>Passer</strong> : la carte ne fait rien cette nuit. Les décisions urgentes (le tir du Chasseur…) n'ont pas de « Passer » : elles proposent leur propre « non ».</li>
            <li>Les messages verrouillés 🔒 sont pour un seul joueur : chuchotez-les ou montrez-les-lui.</li>
          </ul>
        </div>
      </section>

      <section>
        <h2>Mener le jour</h2>
        <div className="regles">
          <ul>
            <li><strong>Le rapport de l'aube</strong> liste les morts de la nuit et ce qu'il faut annoncer.</li>
            <li><strong>Élection et vote</strong> se font en deux temps : touchez un siège pour le désigner, puis le bouton pour confirmer. Un doigt qui glisse n'élimine donc personne. « Personne n'est éliminé » existe aussi.</li>
            <li>Un siège qui ne se touche pas au vote est protégé (totem, asile du temple, garde…) : le panneau dit pourquoi.</li>
            <li><strong>Le minuteur du débat</strong> : pause, −1 min, +1 min.</li>
            <li><strong>Les événements</strong> : le titre de l'événement tiré est une liste, pour en choisir un vous-même. « Un autre » en tire un autre, « Passer » n'en joue aucun (Inti rayonne). Un événement où le maire désigne quelqu'un ne montre ses choix qu'après « Valider l'événement », et ne se change plus ensuite. Certains ont leur propre écran : à la roulotte, « Accepter » et « Relancer » apparaissent quand la roue s'arrête, et vous pouvez relancer en secret ; au khipu maudit, touchez chaque nombre que le village récite juste.</li>
          </ul>
        </div>
      </section>

      <section>
        <h2>Voir et corriger</h2>
        <div className="regles">
          <ul>
            <li><strong>La table</strong> montre le prénom, la carte et les tags de chacun (en icônes ; « +2 » s'il y en a trop). Les morts sont grisés.</li>
            <li><strong>Appui long (2 secondes)</strong> sur un siège, ou clic droit : la fiche du joueur, avec sa carte et ses tags en toutes lettres.</li>
            <li>Avec le réglage <em>Fiche de la carte au clic</em>, un simple toucher ouvre la fiche, quand il n'y a personne à désigner.</li>
            <li><strong>▼ Réduire</strong> replie le panneau pour voir toute la table ; il se rouvre de lui-même à l'étape suivante.</li>
            <li><strong>📜 Journal</strong> : tout ce qui s'est passé depuis le début, secrets compris.</li>
            <li><strong>↶ Annuler</strong> revient à l'étape d'avant, jusqu'à 40 fois. Le panneau dit où vous êtes revenu.</li>
            <li>
              <strong>Les corrections</strong>, dans la fiche d'un joueur, rattrapent ce que la règle n'a pas prévu : un joueur
              qui quitte la table (« Retirer de la partie »), un oubli (« Ramener en jeu »), un maire à nommer sans élection.
              Elles n'ont aucun effet en chaîne (pas de chagrin d'amoureux, pas de tir du Chasseur) et s'annulent comme le reste.
            </li>
          </ul>
        </div>
      </section>

      <section>
        <h2>Finir la partie</h2>
        <div className="regles">
          <ul>
            <li>La partie s'arrête dès qu'un camp gagne : le panneau annonce le vainqueur.</li>
            <li><strong>Télécharger le récap (PDF)</strong> garde une trace de la partie : la table finale et tout le journal.</li>
            <li><strong>Nouvelle partie</strong> ramène à Préparer, avec les mêmes joueurs et les mêmes places.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
