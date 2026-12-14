/* =====================================================================================
 *  Preparation.tsx — la page "Préparer" : qui joue, où, avec quelle carte
 * =====================================================================================
 *
 *  Ce qu'on peut faire ici, et rien d'autre :
 *    1. cocher les joueurs présents (ils s'assoient à la table, ou la quittent) ;
 *    2. échanger deux joueurs de place, en cliquant sur leurs deux sièges ;
 *    3. choisir le nombre de loups ;
 *    4. distribuer les cartes au hasard (ou redistribuer), ou donner une carte à la main (appui long) ;
 *    5. lancer la partie (fonction lancer() de App.tsx).
 *  Les réglages de la partie (débat, relique, hybrides, totem…) sont en haut de la page Options.
 *
 *  Les réglages viennent de App.tsx (`donnees`) et les changements lui sont demandés via
 *  `modifier`, exactement comme dans Options.tsx. La page n'a que deux états à elle :
 *    - selection : le premier siège cliqué, en attente du second pour l'échange ;
 *    - erreur    : le message affiché si la distribution est impossible.
 *
 *  PATTERN : état dérivé.
 *  POURQUOI : table, actifs, distributionValide... sont RECALCULÉS à chaque
 *  rendu à partir de `donnees`, au lieu d'être rangés dans des useState. Ainsi, ils ne
 *  peuvent jamais être désynchronisés des réglages. Pour quelques dizaines d'éléments, le
 *  coût de ce recalcul est négligeable (sinon, on utiliserait useMemo).
 * ===================================================================================== */

import { useState } from "react";
import { distribuer, hybridesQuiPeuventBasculer, partieJoueeDAvance } from "../moteur/distribution";
import { RELIQUES } from "../moteur/reliques";
import { ROLES } from "../moteur/roles";
import { LIBELLES_CAMPS } from "./libelles";
import { Modale } from "./Modale";
import { Reglage } from "./Reglage";
import { cartesActives, loupsManquants, type Donnees } from "./stockage";
import { Table, type Siege } from "./Table";
import { Visuel } from "./Visuel";

/** Les cartes qu'une partie peut contenir plusieurs fois : elles restent proposées dans le menu d'un joueur. */
const CARTES_EN_PLUSIEURS_EXEMPLAIRES = ["loup", "villageois"];

/**
 * @param donnees  tous les réglages actuels
 * @param modifier fonction de App.tsx qui remplace les réglages par un nouvel objet
 * @param lancer   fonction de App.tsx qui crée la partie et affiche l'écran de jeu
 */
export function Preparation({
  donnees,
  modifier,
  lancer
}: {
  donnees: Donnees;
  modifier: (d: Donnees) => void;
  lancer: () => void;
}) {
  // Premier siège cliqué (id du joueur), ou null si aucun siège n'est en attente.
  const [selection, setSelection] = useState<string | null>(null);
  // Message d'erreur de la distribution, ou null.
  const [erreur, setErreur] = useState<string | null>(null);
  // Le joueur dont on choisit la carte à la main (menu ouvert par clic droit ou appui long), ou null.
  const [idDuMenu, setIdDuMenu] = useState<string | null>(null);
  // Mode « choisir les cartes » : un simple appui ouvre le menu, au lieu de sélectionner pour échanger les places.
  const [modeCartes, setModeCartes] = useState(false);

  /* -----------------------------------------------------------------------------------
   *  Valeurs dérivées : recalculées à chaque rendu à partir de `donnees`.
   * ----------------------------------------------------------------------------------- */

  // PATTERN : index par clé.
  // POURQUOI : la table ne contient que des ids ; pour dessiner chaque siège, il faut
  // retrouver le joueur complet (nom, image). On range les joueurs dans un dictionnaire
  // id → joueur une fois, puis chaque recherche se fait avec get() ou has(), sans
  // parcourir la liste. C'est l'équivalent de array_column($joueurs, null, 'id') en PHP.
  // CONCEPT : deux étapes.
  //   donnees.joueurs.map(...) → un TABLEAU de paires : [["a1", {Alice}], ["b2", {Bob}], ...]
  //   new Map(paires)          → un DICTIONNAIRE :     Map { "a1" => {Alice}, "b2" => {Bob} }
  // .map() (méthode de tableau) et Map (structure de données) n'ont rien à voir malgré le nom.
  const joueursParId = new Map(donnees.joueurs.map(joueur => [joueur.id, joueur]));

  // Les ids assis à la table, en retirant ceux qui ne correspondent plus à aucun joueur
  // (un joueur supprimé dans Options pendant qu'il était assis).
  const table = donnees.table.filter(idJoueur => joueursParId.has(idJoueur));

  // Les loups que la relique impose (Bâton d'or : le Loup voyante), même si leur carte n'est pas activée.
  const loupsImposes = RELIQUES[donnees.relique]?.loupsImposes ?? [];
  // Les alias des cartes activées, qui servent à la distribution (détail dans stockage.ts).
  // CONCEPT : new Set(...) retire les doublons (une carte imposée ET activée), [...set] le refait en tableau.
  const actifs = [...new Set([...cartesActives(donnees), ...loupsImposes])];

  // La distribution est utilisable si au moins un joueur est assis ET que chaque joueur
  // assis a reçu une carte.
  // CONCEPT : every() renvoie true si la fonction renvoie true pour TOUS les éléments
  // (et s'arrête au premier false). Sa sœur some() renvoie true si AU MOINS UN élément convient.
  // ATTENTION : every() sur un tableau vide renvoie true ("tous les éléments d'une liste vide
  // conviennent", par convention). D'où le test table.length > 0 en plus.
  const auMoinsUnJoueur = table.length > 0;
  const chacunASaCarte = table.every(idJoueur => Boolean(donnees.distribution[idJoueur]));
  // ATTENTION : une carte donnée à la main (appui long) peut retirer le loup imposé : on le revérifie ici.
  const manquants = loupsManquants(donnees);
  const distributionValide = auMoinsUnJoueur && chacunASaCarte && manquants.length === 0;

  // Trop de loups pour la table ? Une fois les cartes distribuées, on compte les vraies cartes du camp des loups
  // (des cartes choisies à la main peuvent s'écarter du nombre demandé) ; avant, le nombre demandé.
  const loupsReels = table.filter(idJoueur => ROLES[donnees.distribution[idJoueur]]?.camp === "loups").length;
  // Les hybrides ne sont connus qu'une fois les cartes distribuées ; leur titre est celui choisi dans Options.
  const cartesAssises = chacunASaCarte ? table.map(idJoueur => donnees.distribution[idJoueur]) : [];
  const hybrides = hybridesQuiPeuventBasculer(cartesAssises, donnees.choixHybride)
    .map(alias => (donnees.cartes[alias]?.titre || ROLES[alias].titre));
  const alerteLoups = table.length >= 3
    ? partieJoueeDAvance(table.length, chacunASaCarte ? loupsReels : donnees.nbLoups, hybrides)
    : undefined;

  /* -----------------------------------------------------------------------------------
   *  Titre et image d'une carte, en tenant compte des réglages
   * ----------------------------------------------------------------------------------- */

  /** Le titre personnalisé d'une carte s'il existe, sinon celui du code. */
  function titre(alias: string): string {
    // CONCEPT : "?." (chaînage optionnel). Si donnees.cartes[alias] est undefined, l'expression
    // s'arrête et vaut undefined, au lieu de planter sur ".titre".
    const titrePersonnalise = donnees.cartes[alias]?.titre;
    // ATTENTION : "||" et pas "??" : un titre vide ("", champ effacé) doit aussi revenir au
    // titre du code. "??" ne remplace que null et undefined, il garderait la chaîne vide.
    return titrePersonnalise || ROLES[alias].titre;
  }

  /** L'image personnalisée d'une carte si elle existe, sinon celle du code. */
  function image(alias: string): string {
    const imagePersonnalisee = donnees.cartes[alias]?.image;
    return imagePersonnalisee || ROLES[alias].image;
  }

  /* -----------------------------------------------------------------------------------
   *  Actions de l'utilisateur
   * ----------------------------------------------------------------------------------- */

  /** Case "Qui joue ?" cochée ou décochée : le joueur s'assoit ou quitte la table. */
  function basculer(idJoueur: string) {
    const estAssis = table.includes(idJoueur);

    let nouvelleTable: string[];
    if (estAssis) {
      // Il quitte la table : on garde tous les autres.
      nouvelleTable = table.filter(idAssis => idAssis !== idJoueur);
    } else {
      // Il s'assoit : on l'ajoute à la dernière place.
      nouvelleTable = [...table, idJoueur];
    }

    // POURQUOI vider la distribution : le nombre de joueurs a changé, l'ancienne
    // distribution n'a plus le bon nombre de cartes.
    modifier({ ...donnees, table: nouvelleTable, distribution: {} });
  }

  /**
   * Clic sur un siège de la table.
   * Premier clic : le siège est mis en attente (surligné).
   * Second clic sur un AUTRE siège : les deux joueurs échangent leur place.
   * Second clic sur le MÊME siège : annule la sélection.
   */
  function cliquerSiege(idJoueur: string) {
    // Premier clic : on retient ce siège et on attend le second.
    if (selection === null) {
      setSelection(idJoueur);
      return;
    }

    // Second clic sur un autre siège : échange.
    if (selection !== idJoueur) {
      // On travaille sur une COPIE de la table, pour ne pas modifier celle des réglages.
      const nouvelleTable = [...table];
      const placeDuPremier = nouvelleTable.indexOf(selection);
      const placeDuSecond = nouvelleTable.indexOf(idJoueur);

      // CONCEPT : échange par déstructuration. À droite, on fabrique un tableau
      // temporaire [second, premier] ; à gauche, on range ses deux valeurs aux deux places.
      // C'est l'équivalent de : tmp = a; a = b; b = tmp; sans variable temporaire.
      [nouvelleTable[placeDuPremier], nouvelleTable[placeDuSecond]] =
        [nouvelleTable[placeDuSecond], nouvelleTable[placeDuPremier]];

      // La distribution n'est PAS vidée : chaque joueur garde sa carte en changeant de place.
      modifier({ ...donnees, table: nouvelleTable });
    }

    // Dans les deux cas (échange ou re-clic sur le même siège), la sélection est terminée.
    setSelection(null);
  }

  /**
   * Les cartes qu'on peut donner à la main : les cartes ACTIVÉES que personne n'a reçues.
   * Exception : le Loup-Garou et le Villageois, qui existent en plusieurs exemplaires dans une partie
   * (composer() complète avec eux) : ils restent proposés tant qu'ils sont activés.
   *
   *   distribuees  → Set des alias que les joueurs assis ont déjà : { "voyante", "loup", ... }
   *   actifs.filter → les cartes actives absentes de ce Set, ou qui peuvent être en double
   * CONCEPT : un Set se parcourt avec has() en un seul coup, sans reparcourir la liste à chaque carte.
   */
  const distribuees = new Set(table.map(idJoueur => donnees.distribution[idJoueur]).filter(Boolean));
  const cartesLibres = actifs.filter(alias => !distribuees.has(alias) || CARTES_EN_PLUSIEURS_EXEMPLAIRES.includes(alias));

  // Le joueur dont le menu est ouvert, et sa carte actuelle.
  const joueurDuMenu = idDuMenu ? joueursParId.get(idDuMenu) : undefined;
  const carteActuelle = idDuMenu ? donnees.distribution[idDuMenu] : undefined;

  /**
   * Donne la carte choisie au joueur du menu. Son ancienne carte retourne au tas : elle redevient
   * « activée et non distribuée », donc proposée à son tour au prochain menu.
   * POURQUOI ne pas toucher aux autres joueurs : c'est un choix volontaire de l'oracle ; les
   * proportions (nombre de loups…) ne sont plus garanties, c'est à lui de les tenir.
   */
  function donnerLaCarte(alias: string) {
    if (!idDuMenu) return;
    modifier({ ...donnees, distribution: { ...donnees.distribution, [idDuMenu]: alias } });
    setIdDuMenu(null);
  }

  /**
   * Prend la carte d'un autre joueur, qui reçoit celle du joueur du menu (ou plus aucune s'il n'en avait pas).
   * La composition de la partie ne change donc pas.
   */
  function echangerLesCartes(idAutre: string) {
    if (!idDuMenu) return;
    const distribution = { ...donnees.distribution, [idDuMenu]: donnees.distribution[idAutre] };
    if (carteActuelle) distribution[idAutre] = carteActuelle;
    else delete distribution[idAutre];
    modifier({ ...donnees, distribution });
    setIdDuMenu(null);
  }

  /** Bouton "Distribuer les cartes" / "Redistribuer". */
  function lancerDistribution() {
    // POURQUOI un try/catch : le moteur lève une Error si la distribution est impossible
    // (moins de 3 joueurs, trop de loups, pas assez de cartes loups ou de cartes...). On transforme
    // cette erreur en message affiché, au lieu de laisser l'application planter.
    try {
      setErreur(null);
      const nouvelleDistribution = distribuer(table, donnees.nbLoups, actifs, Math.random, loupsImposes);
      modifier({ ...donnees, distribution: nouvelleDistribution });
    } catch (e) {
      // En TypeScript, ce qui est attrapé est de type "unknown" (on peut lancer n'importe quoi
      // avec throw). "as Error" affirme que c'est une Error ; c'est le cas pour le moteur.
      const message = (e as Error).message;
      setErreur(message);
    }
  }

  /** Champ "Loups". */
  function changerNbLoups(texteSaisi: string) {
    // Un <input type="number"> donne quand même du TEXTE : Number("") vaut 0, Number("abc") vaut NaN,
    // et "|| 1" ramène les deux à 1. Jamais moins d'un loup.
    // Le maximum (moins de loups que de joueurs) est vérifié par le moteur à la distribution.
    const nombreSaisi = Number(texteSaisi) || 1;
    const nbLoups = Math.max(1, nombreSaisi);
    // POURQUOI vider la distribution : elle ne respecte plus le nombre de loups demandé.
    modifier({ ...donnees, nbLoups: nbLoups, distribution: {} });
  }

  /* -----------------------------------------------------------------------------------
   *  Préparation de l'affichage
   * ----------------------------------------------------------------------------------- */

  // Un siège par joueur assis, dans l'ordre de la table.
  const sieges: Siege[] = table.map(idJoueur => {
    // ATTENTION : get() renvoie "joueur | undefined" (la clé pourrait ne pas exister).
    // Le "!" est sûr ici parce que `table` a été filtrée avec has() plus haut.
    const joueur = joueursParId.get(idJoueur)!;
    const aliasDeSaCarte = donnees.distribution[idJoueur]; // undefined avant la distribution
    const estSelectionne = selection === idJoueur;

    const siege: Siege = {
      id: idJoueur,
      classe: estSelectionne ? "siege-selection" : "",
      onClick: () => (modeCartes && !donnees.verrou ? setIdDuMenu(idJoueur) : cliquerSiege(idJoueur)),
      // Clic droit ou appui de 2 secondes : choisir sa carte parmi celles qui restent.
      // Rôles verrouillés : pas de menu de cartes.
      onMenu: donnees.verrou ? undefined : () => {
        setSelection(null); // un siège en attente d'échange ne doit pas le rester derrière le menu
        setIdDuMenu(idJoueur);
      },
      // CONCEPT : <>...</> est un "fragment" : il regroupe plusieurs éléments sans ajouter
      // de balise autour (un composant ou une prop ne peut contenir qu'UN élément racine).
      contenu: (
        <>
          <Visuel src={joueur.image} nom={joueur.nom} taille={44} />
          <span className="siege-nom">{joueur.nom}</span>
          {aliasDeSaCarte && (
            <span className="siege-carte">
              <Visuel src={image(aliasDeSaCarte)} nom={titre(aliasDeSaCarte)} taille={18} />
              <span className="siege-carte-titre">{titre(aliasDeSaCarte)}</span>
            </span>
          )}
        </>
      )
    };
    return siege;
  });

  const libelleBoutonDistribution = distributionValide ? "Redistribuer" : "Distribuer les cartes";

  return (
    <div className="page preparation">
      {/* Deux sections, dans l'ordre où l'oracle s'en sert : qui est là, puis les cartes. */}
      <aside className="panneau">
        <h2>Qui joue ?</h2>
        <ul className="liste-cochable">
          {/* On parcourt TOUS les joueurs des réglages ; la case est cochée s'il est assis. */}
          {donnees.joueurs.map(joueur => (
            <li key={joueur.id}>
              <label>
                <input type="checkbox" checked={table.includes(joueur.id)} disabled={donnees.verrou} onChange={() => basculer(joueur.id)} />
                <Visuel src={joueur.image} nom={joueur.nom} taille={28} />
                {joueur.nom}
              </label>
            </li>
          ))}
        </ul>
        {/* Les gestes de la table (échanger deux places, choisir une carte à la main) sont expliqués dans la page Oracle. */}

        {/* Les cartes : le nombre de loups, puis la distribution, et juste dessous pourquoi elle a échoué.
            POURQUOI ensemble : le nombre de loups vide la distribution (changerNbLoups) ; l'oracle voit la
            cause et l'effet au même endroit. La table, au-dessus, montre déjà qui a quelle carte. */}
        <h2>Les cartes</h2>
        {/* Un avertissement, pas une interdiction : voir partieJoueeDAvance (distribution.ts). */}
        <Reglage titre="Loups" aide={alerteLoups && `⚠️ ${alerteLoups}`}>
          <input
            className="champ champ-court"
            type="number"
            min={1}
            max={Math.max(1, table.length - 1)}
            value={donnees.nbLoups}
            disabled={donnees.verrou}
            onChange={evenement => changerNbLoups(evenement.target.value)}
          />
        </Reglage>
        {/* Le moteur exige au moins 3 joueurs : le bouton est désactivé en dessous. */}
        <button className="bouton bouton-large" onClick={lancerDistribution} disabled={table.length < 3 || donnees.verrou}>
          {libelleBoutonDistribution}
        </button>
        {erreur && <p className="erreur">{erreur}</p>}
        {/* Verrou des rôles : disponible dès que chaque joueur assis a sa carte. */}
        <button
          className={donnees.verrou ? "bouton bouton-large bouton-principal" : "bouton bouton-large"}
          aria-pressed={donnees.verrou}
          disabled={!donnees.verrou && !distributionValide}
          onClick={() => {
            setModeCartes(false);
            modifier({ ...donnees, verrou: !donnees.verrou });
          }}
        >
          {donnees.verrou ? "🔒 Rôles verrouillés (déverrouiller)" : "🔓 Verrouiller les rôles"}
        </button>
        {donnees.verrou ? (
          <p className="aide">Les cartes, les joueurs assis et le nombre de loups ne changent plus. Les places s'échangent encore.</p>
        ) : (
          <button
            className={modeCartes ? "bouton bouton-large bouton-principal" : "bouton bouton-large"}
            aria-pressed={modeCartes}
            onClick={() => {
              setModeCartes(!modeCartes);
              setSelection(null);
            }}
          >
            {modeCartes ? "✓ Terminer : touche un joueur pour sa carte" : "🛠 Choisir les cartes à la main"}
          </button>
        )}

        {/* POURQUOI désactiver tant que la distribution n'est pas valide : lancer() (App.tsx)
            suppose que chaque joueur assis existe et a une carte. Ce bouton est ce qui
            garantit cette hypothèse.
            POURQUOI collé en bas de l'écran (sticky, voir styles.css) : au téléphone, la table passe
            au-dessus du panneau ; le bouton reste à portée de pouce pendant tout le défilement. */}
        <button className="bouton bouton-principal bouton-large bouton-lancer" onClick={lancer} disabled={!distributionValide}>
          {/* Désactivé, le bouton dit ce qui manque : un bouton gris sans raison laisse l'oracle chercher. */}
          {distributionValide ? "Lancer la partie"
            : !auMoinsUnJoueur ? "Cochez au moins un joueur"
              : !chacunASaCarte ? "Distribuez les cartes pour lancer"
                : `La relique demande : ${manquants.map(titre).join(", ")}`}
        </button>
      </aside>

      <Table
        centre={<span className="table-titre">{table.length} joueurs</span>}
        sieges={sieges}
      />

      {joueurDuMenu && (
        <Modale fermer={() => setIdDuMenu(null)}>
          <h2>Carte de {joueurDuMenu.nom}</h2>
          <p className="aide">
            {carteActuelle ? `Carte actuelle : ${titre(carteActuelle)}. ` : "Pas encore de carte. "}
            Cartes activées et pas encore distribuées :
          </p>
          {cartesLibres.length === 0 ? (
            <p>Aucune carte disponible : toutes les cartes activées sont déjà distribuées.</p>
          ) : (
            <div className="grille-pastilles">
              {cartesLibres.map(alias => (
                <button key={alias} className="pastille" onClick={() => donnerLaCarte(alias)}>
                  <Visuel src={image(alias)} nom={titre(alias)} taille={56} />
                  <span className="pastille-nom">{titre(alias)}</span>
                  <span className={`badge camp-${ROLES[alias].camp}`}>{LIBELLES_CAMPS[ROLES[alias].camp]}</span>
                </button>
              ))}
            </div>
          )}
          {/* Une carte déjà prise : on l'échange avec son porteur. */}
          {table.some(id => id !== idDuMenu && donnees.distribution[id]) && (
            <>
              <h3>Échanger avec un joueur</h3>
              <div className="actions">
                {table.filter(id => id !== idDuMenu && donnees.distribution[id]).map(id => (
                  <button key={id} className="bouton bouton-petit" onClick={() => echangerLesCartes(id)}>
                    {joueursParId.get(id)!.nom} · {titre(donnees.distribution[id])}
                  </button>
                ))}
              </div>
            </>
          )}
        </Modale>
      )}
    </div>
  );
}
