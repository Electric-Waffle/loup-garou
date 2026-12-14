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
 *
 *  Seule exception : le tableau des distributions à éviter. Là, chaque ligne a exactement la même
 *  forme (une table, un résultat, un pourquoi, un remède) : c'est le cas où des données + un map()
 *  se lisent mieux que douze <tr> écrits à la main.
 * ===================================================================================== */

/**
 * Une composition de table que l'oracle ferait mieux d'éviter, avec ce qu'en disent les simulations.
 * POURQUOI un type plutôt que des tableaux de chaînes : chaque champ a un nom, donc une colonne
 * ajoutée ou déplacée ne décale pas silencieusement les autres (ce que ferait un ["…", "…", "…"]).
 */
type DistributionAEviter = {
  table: string;
  resultat: string;
  pourquoi: string;
  remede: string;
};

/**
 * Les 12 distributions à éviter, tirées de docs/equilibrage/cartes-et-evenements.md
 * (section « Pour la page Oracle : distributions à éviter »).
 * Les pourcentages viennent de 20 000 parties simulées par table (docs/equilibrage/simulations),
 * sauf la dernière ligne, qui découle directement des règles (victoire.ts et aube.ts).
 * ATTENTION : si le rapport change, mettre ce tableau à jour aussi : rien ne les relie automatiquement.
 * POURQUOI hors du composant : ce sont des constantes. Déclarées dans Oracle(), elles seraient
 * recréées à chaque rendu, pour rien.
 */
const DISTRIBUTIONS_A_EVITER: readonly DistributionAEviter[] = [
  {
    table: "8 joueurs : Cupidon + Loup amoureux, 1 Loup-Garou, Voyante, Sorcière, 3 Villageois",
    resultat: "Amoureux 29 %, village 53 %, loups 18 %",
    pourquoi: "Les amoureux gagnent souvent dès la première aube.",
    remede: "Une seule carte de lien sous 10 joueurs.",
  },
  {
    table: "12 joueurs : Cupidon + Loup amoureux + Loup succube, 1 Loup-Garou, Voyante, Sorcière, Salvateur, 5 Villageois",
    resultat: "Amoureux 24 %, village 58 %, loups 17 %",
    pourquoi: "Trois cartes de lien, c'est trop, même à 12.",
    remede: "Deux cartes de lien au plus.",
  },
  {
    table: "10 joueurs : Skinwalker + Aberration, 2 Loups-Garous, 4 rôles classiques, 2 Villageois",
    resultat: "Skinwalker 27 %, village 27 %, Aberration 26 %, loups 20 %",
    pourquoi: "Deux solitaires se partagent la partie.",
    remede: "Un seul solitaire par partie, et pas sous 10 joueurs pour le Skinwalker et l'Aberration.",
  },
  {
    table: "12 joueurs : Loup vampire + Loup-démon + Loup salamandre, 4 rôles classiques, Ancien, 4 Villageois",
    resultat: "Loups 76 %",
    pourquoi: "Chacun de ces loups vaut plus qu'un Loup-Garou.",
    remede: "Un seul de ces loups, ou un loup de moins.",
  },
  {
    table: "10 joueurs : Fée + Prêtre + Beau Parleur, 2 Loups-Garous, Voyante, 4 Villageois",
    resultat: "Loups 64 %",
    pourquoi: "Chaque hybride vaut environ un demi-loup : trois, c'est un loup et demi de plus.",
    remede: "Retirer un loup, ou garder deux hybrides au plus.",
  },
  {
    table: "10 joueurs : Pleureuse + Fée + Paysan, 3 Loups-Garous, Voyante, 3 Villageois",
    resultat: "Loups 68 %",
    pourquoi: "La Fée passe souvent chez les loups : la table « qui bloque » bloque surtout le village.",
    remede: "Retirer un loup.",
  },
  {
    table: "12 joueurs sans Voyante : 3 Loups-Garous, Sorcière, Salvateur, Chasseur, Ancien, Fêtard, Paysan, Marchand, 2 Villageois",
    resultat: "Loups 60 %",
    pourquoi: "Sans information, les protections ne servent presque à rien.",
    remede: "Ajouter la Voyante ou le Sourcier, ou retirer un loup.",
  },
  {
    table: "8 joueurs : Loup-démon + 1 Loup-Garou, Ancien, 4 rôles classiques, 1 Villageois",
    resultat: "Loups 59 %",
    pourquoi: "Voter le Démon crée un loup ; voter l'Ancien éteint tous les pouvoirs du village.",
    remede: "Ne pas réunir le Loup-démon et l'Ancien.",
  },
  {
    table: "10 joueurs : Loup voyante + 2 Loups-Garous, Voyante, Sorcière, Chasseur, 4 Villageois",
    resultat: "Village 54 % (59 % avec un Salvateur)",
    pourquoi: "Le Loup voyante trouve la Voyante, qui tombe vite.",
    remede: "Ajouter le Salvateur, son contre.",
  },
  {
    table: "8 joueurs : Bâtisseur, 2 Loups-Garous, Voyante, Sorcière, 3 Villageois",
    resultat: "Village 80 %",
    pourquoi: "Trop facile : à 8 joueurs, le chantier aboutit souvent dès le tour 3 ou 4.",
    remede: "Ajouter un loup, ou retirer le Bâtisseur.",
  },
  {
    table: "8 joueurs : 1 Loup-Garou, Voyante, Sorcière, Salvateur, 4 Villageois",
    resultat: "Village 91 %",
    pourquoi: "Trop facile : un seul loup face à la Voyante.",
    remede: "Passer à 2 loups.",
  },
  {
    table: "Que des hybrides à la place des loups (ex. : Alux + Rat-garou, sans Loup-Garou)",
    resultat: "Village 100 %, à la première aube",
    pourquoi: "Sans vrai loup vivant, les hybrides des loups ne comptent pas et meurent à l'aube.",
    remede: "Toujours au moins un vrai loup (sauf en mode « frères de meute »).",
  },
];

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
            <li><strong>Appui long</strong> sur un siège, ou clic droit à la souris : choisissez vous-même la carte de ce joueur, parmi celles qui ne sont pas encore distribuées.</li>
            <li><strong>Lancer la partie</strong> reste collé en bas de l'écran : il dit ce qui manque tant qu'il est grisé.</li>
          </ul>
        </div>
      </section>

      <section>
        <h2>Distributions à éviter</h2>
        <div className="regles">
          <p>
            Vous composez la table, et ces douze compositions la déséquilibrent : un camp gagne trop souvent, les
            amoureux ou les solitaires volent trop de parties, ou une carte clé tombe trop vite. Les pourcentages sont
            les victoires de chaque camp sur 20 000 parties simulées par table.
          </p>
          {/* POURQUOI un vrai <table> : ce sont des données à deux dimensions (une ligne par table, une colonne
              par question), et les lecteurs d'écran annoncent l'en-tête de colonne devant chaque cellule.
              Au téléphone, le CSS replie chaque ligne en carte (voir .tableau-oracle dans styles.css). */}
          <table className="tableau-oracle">
            <thead>
              <tr>
                <th scope="col">Table</th>
                <th scope="col">Résultat simulé</th>
                <th scope="col">Pourquoi</th>
                <th scope="col">Que faire</th>
              </tr>
            </thead>
            <tbody>
              {/* POURQUOI la table comme clé : elle est unique et stable. L'index du map() marcherait
                  aussi tant que la liste ne change pas, mais une clé qui décrit la donnée ne ment jamais. */}
              {DISTRIBUTIONS_A_EVITER.map(d => (
                <tr key={d.table}>
                  {/* data-titre : le CSS mobile l'affiche devant la cellule (content: attr(data-titre)),
                      puisque la ligne d'en-tête y est masquée. */}
                  <td data-titre="Table">{d.table}</td>
                  <td data-titre="Résultat simulé">{d.resultat}</td>
                  <td data-titre="Pourquoi">{d.pourquoi}</td>
                  <td data-titre="Que faire">{d.remede}</td>
                </tr>
              ))}
            </tbody>
          </table>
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
            <li><strong>Appui long</strong> sur un siège, ou clic droit : la fiche du joueur, avec sa carte et ce qu'elle fait.</li>
            <li>Le réglage <em>Fiche du joueur et manipulation</em> (Options), décoché, retire la fiche et la page Manip : rien ne s'ouvre à l'appui long.</li>
            <li><strong>▼ Réduire</strong> replie le panneau pour voir toute la table ; il se rouvre de lui-même à l'étape suivante.</li>
            <li><strong>📜 Journal</strong> : tout ce qui s'est passé depuis le début, secrets compris.</li>
            <li><strong>La partie est enregistrée</strong> après chaque action : si le téléphone se met en veille ou si la page se recharge, elle reprend là où elle en était, avec ses étapes à annuler.</li>
            <li><strong>Un retardataire</strong> : dans Options, « Entrer en jeu » à côté de son nom. Il arrive en villageois ; la page Manip s'ouvre pour choisir sa carte et, avec « Changer de place », le mettre à son siège.</li>
            <li><strong>Égalité au vote</strong> : c'est le maire qui décide (rappelé à l'écran du vote).</li>
            <li><strong>↶ Annuler</strong> revient à l'étape d'avant, jusqu'à 40 fois. Le panneau dit où vous êtes revenu. Une braise sacrée qui explose au mauvais moment : « Annuler » la relance, avec un nouveau moment d'explosion secret (1 à 3 minutes plus tard).</li>
            <li>
              <strong>Les corrections</strong> : le bouton « Manipuler » de la fiche ouvre une page sur ce joueur. Vous y
              donnez ou retirez ses tags, changez sa carte, le nommez maire, le sortez de la partie, le tuez ou le
              ramenez. « ↶ Annuler » défait chaque geste. Si une correction fait gagner un camp (le dernier loup
              sort), la partie se termine aussitôt. Un joueur sorti avec la braise la rend à l'oracle.
            </li>
            <li>
              <strong>Les options</strong> (Options) changées pendant une partie valent tout de suite pour elle, sauf
              la relique, qui attend la partie suivante.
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
            <li>
              <strong>Arrêter avant la fin</strong> : « Arrêter la partie », en haut d'Options, l'efface sans vainqueur.
              Lancer une nouvelle partie depuis Préparer l'efface aussi, après confirmation.
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}
