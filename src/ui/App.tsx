/* =====================================================================================
 *  App.tsx — le composant racine : garde l'état global et choisit la page à afficher
 * =====================================================================================
 *
 *  Ce que App garde en mémoire (son état) :
 *    - donnees : les réglages (joueurs, cartes, table, distribution), lus et sauvés via stockage.ts ;
 *    - page    : l'onglet affiché ("options", "preparation", "partie", "oracle" ou "explications") ;
 *    - partie  : l'objet Partie du moteur pendant une partie, null sinon.
 *
 *  Déroulé :
 *    1. Premier rendu : les réglages sont chargés depuis le navigateur (useState(charger)).
 *    2. Les pages Options et Préparer modifient les réglages via la fonction `modifier`
 *       qu'on leur passe en props (c'est setDonnees).
 *    3. Chaque changement de réglages est sauvegardé automatiquement (useEffect).
 *    4. "Lancer la partie" (dans Préparer) appelle lancer() : création de l'objet Partie.
 *    5. PartieVue pilote la partie et appelle rafraichir() après chaque action.
 *    6. "Nouvelle partie" appelle quitter() : retour à la préparation.
 *
 *  PATTERN : état remonté ("lifting state up").
 *  POURQUOI : les réglages sont modifiés par Options, lus par Préparer, et utilisés ici au
 *  lancement. Le seul endroit qui voit les trois est leur parent commun : App. Les pages ne
 *  gardent donc pas leur propre copie des réglages, elles reçoivent `donnees` (pour lire) et
 *  `modifier` (pour demander un changement). Ce sont des composants "contrôlés".
 *  Alternative écartée : un Context React. Il évite de passer des props à travers de nombreux
 *  niveaux, mais ici il n'y a qu'un niveau (App → page) : les props restent plus lisibles.
 * ===================================================================================== */

import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Partie, type Apparence, type JoueurInitial } from "../moteur/partie";
import { Explications } from "./Explications";
import { Oracle } from "./Oracle";
import { Manipulation } from "./Manipulation";
import { Intro } from "./Intro";
import { FINS_CADRAN, type FinCadran } from "./Cadran";
import { Options } from "./Options";
import { PartieVue, type EtapeAnnulable } from "./PartieVue";
import { Preparation } from "./Preparation";
import { cartesActives, charger, ecrireAnnulations, ecrireMinuteur, ecrirePartie, lireAnnulations, lirePartie, respecterLeVerrou, sauver, type CarteReglage, type Donnees, type JoueurProfil } from "./stockage";

/** Les onglets possibles. Une union de chaînes : TypeScript refuse toute autre valeur. */
type Page = "options" | "preparation" | "partie" | "manip" | "oracle" | "explications";

/* -------------------------------------------------------------------------------------
 *  Fonctions de préparation du lancement (en dehors du composant)
 *  POURQUOI en dehors : elles n'utilisent aucun état React, seulement leurs paramètres.
 *  Les sortir du composant les rend plus courtes à lire, testables seules, et évite de les
 *  recréer à chaque rendu.
 * ------------------------------------------------------------------------------------- */

/**
 * Extrait des réglages des cartes ce dont le moteur a besoin pour l'affichage :
 * le titre et l'image personnalisés de chaque carte (sans le champ "active").
 *
 * CONCEPT : transformation en chaîne objet → tableau → tableau → objet.
 *   cartes                 { loup: { titre: "Garou", image: "", active: true }, ... }
 *   Object.entries(...)    [ ["loup", { titre: "Garou", image: "", active: true }], ... ]
 *   .map(...)              [ ["loup", { titre: "Garou", image: "" }], ... ]
 *   Object.fromEntries(..) { loup: { titre: "Garou", image: "" }, ... }
 * Chaque étape crée un NOUVEL objet ou tableau : `cartes` n'est jamais modifié.
 */
function construireApparence(cartes: Record<string, CarteReglage>): Apparence {
  const pairesAliasReglage = Object.entries(cartes);

  // CONCEPT : ([alias, reglage]) est une déstructuration de la paire [clé, valeur]
  // directement dans les paramètres de la fonction.
  const pairesAliasApparence = pairesAliasReglage.map(([alias, reglage]) => {
    const apparenceDeLaCarte = { titre: reglage.titre, image: reglage.image };
    return [alias, apparenceDeLaCarte] as const;
  });

  const apparence: Apparence = Object.fromEntries(pairesAliasApparence);
  return apparence;
}

/**
 * Construit la liste des joueurs de la partie, dans l'ordre de la table, chacun avec
 * l'alias de la carte qu'il a reçue.
 *
 * FLUX : la table ne contient que des ids ; on va chercher le profil complet de chaque joueur
 * (nom, image) dans donnees.joueurs, et sa carte dans donnees.distribution.
 */
function construireJoueursDeLaPartie(donnees: Donnees): JoueurInitial[] {
  const joueursDeLaPartie = donnees.table.map(idJoueur => {
    const profil = donnees.joueurs.find(joueur => joueur.id === idJoueur)!;
    const aliasDeSaCarte = donnees.distribution[idJoueur];

    const joueurInitial: JoueurInitial = {
      id: idJoueur,
      nom: profil.nom,
      image: profil.image,
      role: aliasDeSaCarte
    };
    return joueurInitial;
  });
  return joueursDeLaPartie;
}

/** Classe CSS d'un onglet : "onglet", plus "onglet-actif" si c'est la page affichée. */
function classeOnglet(pageDeLOnglet: Page, pageAffichee: Page): string {
  if (pageDeLOnglet === pageAffichee) {
    return "onglet onglet-actif";
  }
  return "onglet";
}

/* -------------------------------------------------------------------------------------
 *  Le composant
 * ------------------------------------------------------------------------------------- */

/**
 * La partie enregistrée, remise en état, ou null. Les images (joueurs, cartes) viennent des réglages : la
 * sauvegarde ne les contient pas (voir Partie.sauvegarde).
 * POURQUOI le try : une sauvegarde d'une version plus ancienne du code peut ne plus correspondre. Mieux vaut ne
 * rien reprendre que planter au démarrage.
 */
function reprendrePartie(donnees: Donnees): Partie | null {
  const sauvegarde = lirePartie();
  if (!sauvegarde) return null;
  try {
    return Partie.restaurer(sauvegarde, imagesDesReglages(donnees));
  } catch {
    return null;
  }
}

/**
 * Les options de la page Options qui règlent le déroulé d'une partie : au lancement (new Partie), puis à chaque
 * changement en cours de partie (Partie.reglerOptions). Une seule liste pour les deux chemins.
 */
function optionsDeLaPartie(donnees: Donnees) {
  return {
    cartesFantomes: donnees.cartesFantomes,
    totem: donnees.totem,
    hybrides: donnees.hybrides,
    choixHybride: donnees.choixHybride,
    priseDOtage: donnees.priseDOtage,
    evenementsDesactives: donnees.evenementsDesactives
  };
}

/** Ce que Partie.restaurer() remet dans une partie enregistrée : les images des joueurs et des cartes. */
function imagesDesReglages(donnees: Donnees) {
  const joueurs = Object.fromEntries(donnees.joueurs.map(joueur => [joueur.id, joueur.image]));
  return { joueurs, apparence: construireApparence(donnees.cartes) };
}

/**
 * La pile « Annuler » enregistrée, remise en état. Sans partie reprise, elle n'a pas de sens : vide.
 * POURQUOI tout ou rien : une seule marche illisible ferait sauter Annuler au mauvais endroit. Mieux vaut une
 * pile vide (comme avant la mise en cache) qu'une pile trouée.
 */
function reprendreAnnulations(donnees: Donnees, partie: Partie | null): EtapeAnnulable[] {
  if (!partie) return [];
  try {
    const images = imagesDesReglages(donnees);
    return lireAnnulations().map(marche => ({ annonce: marche.annonce, partie: Partie.restaurer(marche.partie, images) }));
  } catch {
    return [];
  }
}

/**
 * Le JSON d'une marche de la pile, calculé une seule fois.
 * PATTERN : mémoïsation par objet, avec une WeakMap (clé = l'objet Partie, valeur = son texte).
 * POURQUOI : la pile est réécrite après CHAQUE action ; reconvertir ses 40 parties à chaque fois coûterait
 * 40 conversions par clic. Or une marche ne change jamais une fois empilée (c'est une copie figée) : son texte
 * peut être gardé. Seule la nouvelle marche est convertie.
 * CONCEPT : une WeakMap ne retient pas ses clés. Une marche sortie de la pile (annulée, ou poussée dehors par la
 * 41e) n'est plus référencée ailleurs : le ramasse-miettes l'efface, et son texte avec. Une Map normale, elle,
 * garderait toutes les parties de la soirée en mémoire.
 * ATTENTION : la marche reprise par « Annuler » devient la partie en cours et sera modifiée ; son texte en cache
 * est alors périmé. Sans danger : elle a quitté la pile, et la pile n'empile que des copies neuves.
 */
const textesDesMarches = new WeakMap<Partie, string>();
function enTexte(partie: Partie): string {
  let texte = textesDesMarches.get(partie);
  if (texte === undefined) {
    texte = JSON.stringify(partie.sauvegarde());
    textesDesMarches.set(partie, texte);
  }
  return texte;
}

export function App() {
  // CONCEPT : initialisation paresseuse. On passe la FONCTION charger, sans parenthèses.
  // React ne l'appelle qu'au tout premier rendu. Avec useState(charger()), la lecture du
  // localStorage serait refaite à CHAQUE rendu (puis ignorée), pour rien.
  const [donnees, setDonnees] = useState<Donnees>(charger);
  // Une partie, en cours ou terminée, reprend après un rechargement de la page là où elle en était, et l'on y
  // retourne (terminée : sur son écran de fin, jusqu'à « Nouvelle partie »).
  const [partie, setPartie] = useState<Partie | null>(() => reprendrePartie(donnees));
  const [page, setPage] = useState<Page>(partie ? "partie" : "preparation");
  // La pile des copies de la partie, pour « Annuler » (voir PartieVue, agir et annuler).
  // POURQUOI ici et pas dans PartieVue : PartieVue disparaît quand l'oracle va lire une règle dans
  // Explications. La pile doit survivre à ce détour, comme la partie elle-même.
  // POURQUOI une ref : la modifier ne doit pas redessiner ; le rendu suit déjà chaque action (rafraichir).
  // Après un rechargement, la pile enregistrée revient avec la partie.
  // CONCEPT : useRef(valeur) n'utilise sa valeur qu'au premier rendu, mais l'expression est CALCULÉE à chaque
  // rendu. Passer par un useState paresseux fait la lecture (et les 40 restaurations) une seule fois.
  const [pileReprise] = useState(() => reprendreAnnulations(donnees, partie));
  const historique = useRef<EtapeAnnulable[]>(pileReprise);
  // Le joueur choisi sur la page Manip ("" = aucun). Ici, pour qu'une fiche en jeu puisse l'ouvrir directement.
  const [joueurManip, setJoueurManip] = useState("");
  // Cinématique à l'ouverture, sauf si le système demande de limiter les animations (accessibilité).
  const [intro, setIntro] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  // Boutons de test des fins du cadran : ouverts d'un clic sur le soleil du titre, en partie.
  // `n` augmente à chaque clic : rejouer la même fin relance son animation.
  const [testsOuverts, setTestsOuverts] = useState(false);
  const [finTest, setFinTest] = useState<{ fin: FinCadran; n: number } | null>(null);

  // PATTERN : rendu forcé.
  // POURQUOI : l'objet `partie` se modifie LUI-MÊME (this.file.shift(), joueur.tags.push()...).
  // Pour React, c'est toujours le même objet : il ne peut pas savoir qu'il a changé à
  // l'intérieur, donc il ne redessine pas. Ce compteur sert uniquement à prévenir React :
  // chaque appel à rafraichir() fait +1, l'état de App change, React redessine App et tous
  // ses enfants, et PartieVue relit les valeurs à jour de `partie`.
  // On ignore la valeur du compteur (la virgule au début de [, rafraichir]) : seule la
  // fonction nous intéresse.
  // ATTENTION : c'est un compromis. La règle à respecter : appeler rafraichir() après CHAQUE
  // méthode de `partie` qui change quelque chose (PartieVue le fait dans sa fonction agir()).
  // Les alternatives (moteur immuable, useSyncExternalStore) sont comparées dans la note
  // design-patterns, partie 17.
  const [compteur, rafraichir] = useReducer((compteur: number) => compteur + 1, 0);

  // Enregistre la partie après CHAQUE action (le compteur change à chaque rafraichir) et à chaque remplacement
  // (Annuler, nouvelle partie). Seuls « Nouvelle partie » et « Arrêter la partie » l'effacent (partie = null).
  // POURQUOI garder aussi la partie TERMINÉE (simulations, partie 31) : on débriefe longtemps, le téléphone se
  // verrouille, la page se recharge. Sans elle, l'écran de fin, le récapitulatif et le journal disparaîtraient,
  // et « Annuler » après la fin aussi (la pile est gardée avec elle).
  // POURQUOI ici, et pas dans PartieVue.agir : la page Manip modifie aussi la partie ; App voit passer les deux.
  // FLUX : la pile suit le même chemin. Empiler (agir, corriger) précède toujours rafraichir() ; dépiler (Annuler)
  // précède toujours setPartie(). Quand l'effet passe, la pile est donc déjà à jour.
  useEffect(() => {
    ecrirePartie(partie ? partie.sauvegarde() : null);
    // Plus de minuteur à reprendre une fois la partie finie : un « Annuler » d'après la fin repart sur un débat neuf.
    if (!partie || partie.phase === "fin") ecrireMinuteur(null);
    ecrireAnnulations(partie ? historique.current.map(marche => ({ annonce: marche.annonce, texte: enTexte(marche.partie) })) : []);
  }, [partie, compteur]);

  // FLUX : chaque fois que `donnees` est remplacé par un nouvel objet (via setDonnees), React
  // redessine App, puis exécute cet effet, qui sauvegarde les réglages.
  // POURQUOI dans un useEffect et pas directement dans le corps du composant : le corps d'un
  // composant doit seulement CALCULER l'affichage. Les actions qui touchent le monde extérieur
  // (le stockage du navigateur, le réseau, un minuteur) vont dans un effet, exécuté APRÈS le rendu.
  // ATTENTION : les accolades autour de sauver(donnees) sont voulues. La version courte
  // `useEffect(() => sauver(donnees), ...)` RENVOIE le résultat de sauver(). React considère
  // ce qu'un effet renvoie comme sa fonction de nettoyage : si sauver() renvoyait un jour
  // quelque chose, React essaierait de l'appeler.
  useEffect(() => {
    sauver(donnees);
  }, [donnees]);

  // Les options de la page Options valent aussi pour la partie EN COURS (sauf la relique, voir reglerOptions).
  // FLUX : on les repasse à chaque changement des réglages, MAIS AUSSI à chaque changement d'objet partie. Une
  // copie rendue par « Annuler », ou la partie reprise après un rechargement, a les options de son époque : sans
  // `partie` dans les dépendances, elle les garderait.
  // POURQUOI rafraichir() seulement si quelque chose a changé : rafraichir change le compteur, qui ne fait pas
  // relancer CET effet (il n'en dépend pas). Mais un appel inutile réécrirait la sauvegarde pour rien.
  // POURQUOI la ref `optionsAppliquees` : savoir QUI a déclenché l'effet. Les réglages ont changé → l'oracle vient
  // de toucher une option : une ligne au journal, et la victoire est vérifiée (passer les hybrides en « Éveillés »
  // peut faire perdre une meute sans vrai loup). Seule la partie a changé → simple réalignement, en silence.
  // ATTENTION : vérifier la victoire sur un réalignement ferait boucler « Annuler » : l'étape rendue, réalignée,
  // regagnerait aussitôt. Elle sera vérifiée à la transition suivante, comme d'habitude.
  // CONCEPT : useMemo garde le même objet tant que donnees.cartes ne change pas. Partie.reglerAffichage compare
  // l'apparence par référence : sans useMemo, chaque rendu en fabriquerait une nouvelle, « différente ».
  const apparence = useMemo(() => construireApparence(donnees.cartes), [donnees.cartes]);
  const optionsAppliquees = useRef(donnees);
  useEffect(() => {
    const parLOracle = optionsAppliquees.current !== donnees;
    optionsAppliquees.current = donnees;
    if (!partie || partie.phase === "fin") return;
    const options = partie.reglerOptions(optionsDeLaPartie(donnees), parLOracle);
    // Les noms et les titres de cartes suivent aussi, en silence (affichage seulement). Les photos des joueurs, non :
    // elles ne servent pas pour l'instant (elles reviennent des réglages au rechargement, voir reprendrePartie).
    const noms = Object.fromEntries(donnees.joueurs.map(joueur => [joueur.id, joueur.nom]));
    const affichage = partie.reglerAffichage(noms, apparence);
    if (options && parLOracle && partie.verifierApresCorrection()) setPage("partie");
    if (options || affichage) rafraichir();
  }, [partie, donnees, apparence]);

  /** Le seul chemin des pages pour changer les réglages : le verrou des rôles y est appliqué (stockage.ts). */
  function modifier(suivantes: Donnees) {
    setDonnees(avant => respecterLeVerrou(avant, suivantes));
  }

  /**
   * Une correction faite depuis la page Manip. Même principe que PartieVue.agir : une copie AVANT l'action, pour
   * que « Annuler » fonctionne aussi sur ces corrections. Lève l'erreur du moteur : la page l'affiche.
   */
  function corriger(action: () => void, annonce: string) {
    if (!partie) return;
    const photo: EtapeAnnulable = { partie: partie.copie(), annonce };
    action();
    historique.current.push(photo);
    if (historique.current.length > 40) historique.current.shift();
    // Une correction peut faire gagner un camp (le dernier loup sort) : on le dit tout de suite, sur l'écran de
    // fin. « Annuler » y reste possible, et revient avant la correction.
    if (partie.verifierApresCorrection()) setPage("partie");
    rafraichir();
  }

  /**
   * Un joueur arrive en cours de partie (page Options). Il entre en simple villageois, en dernière place ; la page
   * Manip s'ouvre sur lui pour choisir sa carte et sa place.
   */
  function faireEntrer(profil: JoueurProfil) {
    if (!partie) return;
    try {
      corriger(() => partie.ajouterJoueur({ id: profil.id, nom: profil.nom, image: profil.image, role: "villageois" }), `Arrivée de ${profil.nom} annulée`);
      setJoueurManip(profil.id);
      setPage("manip");
    } catch (e) {
      window.alert((e as Error).message);
    }
  }

  /** Appelée par Preparation.tsx quand on clique sur "Lancer la partie". */
  function lancer() {
    // Une partie en cours serait perdue, sans retour possible (même « Annuler » repart de zéro) : on demande.
    if (partie && partie.phase !== "fin" && !window.confirm("Une partie est en cours. L'abandonner pour en lancer une nouvelle ?")) return;
    const joueurs = construireJoueursDeLaPartie(donnees);

    // Le moteur prend le relais : le constructeur prépare les joueurs et commence la nuit 1.
    // POURQUOI passer toutes les cartes actives : le moteur en déduit les cartes hors jeu
    // (Loup savant, Voyante, cartes fantômes) en retirant celles qui ont été distribuées.
    const nouvellePartie = new Partie(joueurs, {
      apparence: apparence,
      cartesActives: cartesActives(donnees),
      ...optionsDeLaPartie(donnees),
      relique: donnees.relique
    });

    historique.current = [];
    setPartie(nouvellePartie);
    setPage("partie");
  }

  /**
   * « Arrêter la partie » (page Options) : la partie en cours est oubliée, sans vainqueur, et l'on revient à Préparer.
   * POURQUOI pas d'écran de fin : il annonce un vainqueur, qu'une partie arrêtée n'a pas. Et lancer une nouvelle
   * partie fait déjà la même chose (après confirmation) : ce bouton sert à ranger, pas à rejouer.
   */
  function arreter() {
    if (!window.confirm("Arrêter la partie en cours ? Elle sera effacée, sans retour possible.")) return;
    quitter();
  }

  /** Appelée par PartieVue.tsx quand on clique sur "Nouvelle partie". */
  function quitter() {
    setPartie(null);       // la partie terminée est oubliée
    historique.current = [];
    setFinTest(null);
    setPage("preparation");
  }

  // CONCEPT : rendu conditionnel avec &&. En JSX, `condition && <Composant />` affiche le
  // composant si la condition est vraie, et rien sinon (false n'est pas affiché par React).
  // ATTENTION : avec un NOMBRE, ça ne marche pas pareil : `0 && <X />` affiche "0".
  // Ici, les conditions sont des booléens ou un objet (partie), donc pas de souci.
  if (intro) return <Intro fin={() => setIntro(false)} />;

  // POURQUOI une classe selon la page : au téléphone, la page de partie tient exactement dans
  // l'écran (table en haut, panneau en bas, aucun défilement de la page). Les autres pages
  // défilent normalement. Voir « Téléphone » dans styles.css.
  const classeApp = page === "partie" ? "app app-partie" : "app";
  // La page de jeu reste en place (cachée) sur TOUTES les autres pages tant qu'il y a une partie : la retirer
  // remettrait à zéro le minuteur du débat, et avec lui le compte de la braise. On va souvent lire une règle
  // (Explications) ou faire entrer un retardataire (Options) en plein débat.
  // CONCEPT : un composant démonté perd son état (useState, useRef) ; un composant caché par le CSS le garde,
  // et ses effets (l'intervalle du minuteur) continuent de tourner.
  // ATTENTION : le prix, c'est que PartieVue se redessine aussi quand on est ailleurs. Négligeable ici.
  const jeuMonte = partie !== null;

  return (
    <div className={classeApp}>
      <header className="barre">
        <h1>
          {page === "partie" ? (
            <button className="logo logo-bouton" onClick={() => setTestsOuverts(!testsOuverts)}
              aria-label="Tester les animations de fin" aria-expanded={testsOuverts}>☀️</button>
          ) : (
            <span className="logo" aria-hidden="true">☀️</span>
          )}{" "}
          {/* Le nom s'efface sur un petit écran pour laisser la place aux onglets ; le soleil reste. */}
          <span className="barre-nom">Paqari</span>
        </h1>
        <nav>
          <button className={classeOnglet("options", page)} onClick={() => setPage("options")}>
            Options
          </button>
          <button className={classeOnglet("preparation", page)} onClick={() => setPage("preparation")}>
            Préparer
          </button>
          {/* L'onglet n'existe que pendant une partie. */}
          {partie && (
            <button className={classeOnglet("partie", page)} onClick={() => setPage("partie")}>
              Partie
            </button>
          )}
          {/* Le mode d'emploi de l'oracle, puis les règles : consultables à tout moment, même en partie. */}
          <button className={classeOnglet("oracle", page)} onClick={() => setPage("oracle")}>
            Oracle
          </button>
          <button className={classeOnglet("explications", page)} onClick={() => setPage("explications")}>
            Explications
          </button>
        </nav>
      </header>

      {/* Outil de test : rejoue une fin sur le cadran. Purement visuel, la partie n'est pas touchée. */}
      {page === "partie" && testsOuverts && (
        <div className="tests-fins">
          <span>Tester une fin :</span>
          {FINS_CADRAN.map(fin => (
            <button key={fin} className="bouton" onClick={() => setFinTest({ fin, n: (finTest?.n ?? 0) + 1 })}>
              {fin}
            </button>
          ))}
          <button className="bouton" onClick={() => setFinTest(null)}>Revenir à la partie</button>
        </div>
      )}

      <main>
        {page === "options" && (
          <Options donnees={donnees} modifier={modifier} partie={partie} faireEntrer={faireEntrer} arreter={arreter} />
        )}

        {page === "preparation" && (
          <Preparation donnees={donnees} modifier={modifier} lancer={lancer} />
        )}

        {/* Les deux conditions sont nécessaires : TypeScript sait ainsi que `partie` n'est
            pas null quand on la passe à PartieVue. */}
        {jeuMonte && partie && (
          // "contents" : la boîte n'existe pas pour la mise en page ; "none" : tout est caché mais garde son état.
          <div style={{ display: page === "partie" ? "contents" : "none" }}>
            <PartieVue partie={partie} rafraichir={rafraichir} dureeDebat={donnees.dureeDebat} ficheJoueur={donnees.ficheJoueur} quitter={quitter} finTest={finTest}
              historique={historique.current} remplacer={setPartie}
              manipuler={id => { setJoueurManip(id); setPage("manip"); }}
              revenir={() => setPage(ouverte => ouverte === "manip" ? ouverte : "partie")} />
          </div>
        )}

        {page === "manip" && partie && (
          <Manipulation partie={partie} idChoisi={joueurManip} choisir={setJoueurManip} corriger={corriger}
            retour={() => setPage("partie")}
            derniereAction={historique.current[historique.current.length - 1]?.annonce}
            annuler={() => {
              const precedente = historique.current.pop();
              if (precedente) setPartie(precedente.partie);
            }} />
        )}

        {page === "oracle" && <Oracle />}

        {page === "explications" && <Explications donnees={donnees} />}
      </main>
    </div>
  );
}
