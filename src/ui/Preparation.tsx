/* =====================================================================================
 *  Preparation.tsx — la page "Préparer" : qui joue, où, avec quelle carte
 * =====================================================================================
 *
 *  Ce qu'on peut faire ici :
 *    1. cocher les joueurs présents (ils s'assoient à la table, ou la quittent) ;
 *    2. échanger deux joueurs de place, en cliquant sur leurs deux sièges ;
 *    3. distribuer les cartes au hasard (ou redistribuer) ;
 *    4. régler la partie (débat, relique, hybrides, totem…) : chaque réglage passe par <Reglage> ;
 *    5. lancer la partie (fonction lancer() de App.tsx).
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

import { useState, type ReactNode } from "react";
import { distribuer } from "../moteur/distribution";
import { MODES_HYBRIDES, type ModeHybrides } from "../moteur/hybrides";
import { LISTE_RELIQUES, RELIQUES } from "../moteur/reliques";
import { ROLES } from "../moteur/roles";
import { LIBELLES_CAMPS } from "./libelles";
import { Modale } from "./Modale";
import { cartesActives, type Donnees } from "./stockage";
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
  const manquants = loupsManquants(donnees.relique);
  const distributionValide = auMoinsUnJoueur && chacunASaCarte && manquants.length === 0;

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

  /** Les loups imposés par cette relique que personne n'a reçus dans la distribution actuelle. */
  function loupsManquants(aliasRelique: string): string[] {
    const imposes = RELIQUES[aliasRelique]?.loupsImposes ?? [];
    return imposes.filter(carte => !table.some(idJoueur => donnees.distribution[idJoueur] === carte));
  }

  /** Liste "Relique". */
  function changerRelique(aliasRelique: string) {
    // POURQUOI vider la distribution si un loup imposé y manque : comme pour le nombre de loups, elle ne
    // respecte plus la règle. « Distribuer » le mettra d'office (voir loupsImposes dans distribution.ts).
    const distribution = loupsManquants(aliasRelique).length ? {} : donnees.distribution;
    modifier({ ...donnees, relique: aliasRelique, distribution });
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

  /** Champ "Débat (minutes)". */
  function changerDureeDebat(texteSaisi: string) {
    // Un <input type="number"> donne quand même du TEXTE. Number("") vaut 0 et
    // Number("abc") vaut NaN : dans les deux cas, "|| 1" donne 1.
    const nombreSaisi = Number(texteSaisi) || 1;
    // Et jamais moins d'une minute (un nombre négatif saisi au clavier, par exemple).
    const duree = Math.max(1, nombreSaisi);
    modifier({ ...donnees, dureeDebat: duree });
  }

  /** Champ "Loups". */
  function changerNbLoups(texteSaisi: string) {
    // Même lecture que la durée du débat : jamais moins d'un loup.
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
      onClick: () => cliquerSiege(idJoueur),
      // Clic droit ou appui de 2 secondes : choisir sa carte parmi celles qui restent.
      onMenu: () => {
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
      {/* Trois sections, dans l'ordre où l'oracle s'en sert : qui est là, les cartes, les réglages de la partie. */}
      <aside className="panneau">
        <h2>Qui joue ?</h2>
        <ul className="liste-cochable">
          {/* On parcourt TOUS les joueurs des réglages ; la case est cochée s'il est assis. */}
          {donnees.joueurs.map(joueur => (
            <li key={joueur.id}>
              <label>
                <input type="checkbox" checked={table.includes(joueur.id)} onChange={() => basculer(joueur.id)} />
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
        <Reglage titre="Loups">
          <input
            className="champ champ-court"
            type="number"
            min={1}
            max={Math.max(1, table.length - 1)}
            value={donnees.nbLoups}
            onChange={evenement => changerNbLoups(evenement.target.value)}
          />
        </Reglage>
        {/* Le moteur exige au moins 3 joueurs : le bouton est désactivé en dessous. */}
        <button className="bouton bouton-large" onClick={lancerDistribution} disabled={table.length < 3}>
          {libelleBoutonDistribution}
        </button>
        {erreur && <p className="erreur">{erreur}</p>}

        <h2>Réglages</h2>
        <Reglage titre="Débat (minutes)">
          <input
            className="champ champ-court"
            type="number"
            min={1}
            max={20}
            value={donnees.dureeDebat}
            onChange={evenement => changerDureeDebat(evenement.target.value)}
          />
        </Reglage>

        {/* La relique de la partie : un modificateur qui avantage un camp. Lore : le camp qui a PERDU
            la partie précédente en reçoit une pour aider l'autre camp à la suivante. */}
        <Reglage
          titre="Relique"
          aide={`${RELIQUES[donnees.relique]?.description ?? ""} Le camp qui a perdu la partie précédente offre une relique à l'autre camp.`}
        >
          <select
            className="champ"
            value={donnees.relique}
            onChange={evenement => changerRelique(evenement.target.value)}
          >
            {/* Un optgroup par camp avantagé. LISTE_RELIQUES est déjà rangée : village d'abord. */}
            {(["village", "loups"] as const).map(camp => (
              <optgroup key={camp} label={camp === "village" ? "Aide le village" : "Aide les loups"}>
                {LISTE_RELIQUES.filter(relique => relique.camp === camp).map(relique => (
                  <option key={relique.alias} value={relique.alias}>{relique.image} {relique.titre}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </Reglage>

        {/* Option « Hybrides » : comment les cartes hybrides passées chez les loups vivent avec la meute
            (voir moteur/hybrides.ts). La description du mode choisi s'affiche dessous. */}
        <Reglage titre="Hybrides des loups" aide={MODES_HYBRIDES.find(mode => mode.mode === donnees.hybrides)?.description}>
          <select
            className="champ"
            value={donnees.hybrides}
            onChange={evenement => modifier({ ...donnees, hybrides: evenement.target.value as ModeHybrides })}
          >
            {MODES_HYBRIDES.map(mode => <option key={mode.mode} value={mode.mode}>{mode.titre}</option>)}
          </select>
        </Reglage>

        <Reglage
          titre="Cartes fantômes"
          aide="Les cartes activées mais pas distribuées sont aussi appelées la nuit (seulement « Passer ») : personne ne sait lesquelles sont vraiment en jeu."
        >
          <input
            type="checkbox"
            checked={donnees.cartesFantomes}
            onChange={evenement => modifier({ ...donnees, cartesFantomes: evenement.target.checked })}
          />
        </Reglage>

        <Reglage
          titre="Totem d'immunité 🗿"
          aide="La première nuit, l'oracle le donne à un joueur. Avant un vote, il peut s'en servir une fois pour annuler toutes les voix contre lui."
        >
          <input
            type="checkbox"
            checked={donnees.totem}
            onChange={evenement => modifier({ ...donnees, totem: evenement.target.checked })}
          />
        </Reglage>

        {/* En partie, quand il n'y a personne à désigner, un clic sur un joueur ouvre la fiche de sa carte. */}
        <Reglage titre="Fiche de la carte au clic sur un joueur">
          <input
            type="checkbox"
            checked={donnees.ficheAuClic}
            onChange={evenement => modifier({ ...donnees, ficheAuClic: evenement.target.checked })}
          />
        </Reglage>

        {/* POURQUOI désactiver tant que la distribution n'est pas valide : lancer() (App.tsx)
            suppose que chaque joueur assis existe et a une carte. Ce bouton est ce qui
            garantit cette hypothèse.
            POURQUOI à la fin, et collé en bas de l'écran (sticky, voir styles.css) : on règle, puis on lance ;
            mais le bouton reste à portée de pouce pendant tout le défilement des réglages. */}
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
        </Modale>
      )}
    </div>
  );
}


/**
 * Un réglage : son titre à gauche, son contrôle à droite, son explication dessous.
 *
 * PATTERN : composition par `children`. Le réglage ne sait pas quel contrôle il contient (une case, un
 * nombre, une liste) : il impose seulement la MISE EN PAGE. Avant, chaque réglage avait la sienne (la case
 * à gauche et le texte poussé à droite, la liste à droite, l'explication flottant entre deux) ; une seule
 * forme, écrite une fois, ne peut plus dériver.
 * POURQUOI un <label> autour du titre ET du contrôle : toucher le titre agit sur le contrôle (coche la
 * case, place le curseur dans le champ). Au téléphone, toute la ligne devient une cible pour le doigt.
 * RÉUTILISABLE : pour n'importe quelle page de réglages ; seul le CSS de .reglage est à reprendre.
 */
function Reglage({ titre, aide, children }: { titre: string; aide?: string; children: ReactNode }) {
  return (
    <div className="reglage">
      <label className="reglage-ligne">
        <span className="reglage-titre">{titre}</span>
        {children}
      </label>
      {aide && <p className="aide">{aide}</p>}
    </div>
  );
}
