/* =====================================================================================
 *  PartieVue.tsx — l'écran de jeu de l'oracle
 * =====================================================================================
 *
 *  La table, avec chaque joueur, sa carte et ses tags ; et le panneau de l'oracle, qui affiche :
 *    - les infos privées à montrer tout de suite (ce que la Voyante vient de voir…) ;
 *    - la DÉCISION en cours (une carte appelée la nuit, ou une décision urgente comme le
 *      Chasseur), avec ses options et le choix des cibles ;
 *    - sinon, l'ÉTAPE DU JOUR correspondant à la phase (rapport, événement, débat, vote, fin) ;
 *    - le journal de l'oracle : sous le panneau sur grand écran, dans une modale au téléphone.
 *
 *  Mise en page (styles.css) : grand écran, table à gauche et panneau à droite. Téléphone, la
 *  page tient dans l'écran : table en haut, panneau collé en bas sous le pouce, repliable.
 *
 *  Organisation du fichier :
 *    1. dictionnaires de libellés (CAUSES, PHASES) ;
 *    2. selectionApresClic() : la règle de sélection des cibles (fonction pure) ;
 *    3. <PartieVue>   : le composant principal ;
 *    4. <EtapeDeJour> : le panneau quand aucune décision n'est en cours ;
 *    5. <Minuteur>    : le compte à rebours du débat ;
 *    6. decrire() et <Journal> : l'affichage du journal ;
 *    7. <DerniersResultats> et <BlocJoueur> : les infos à montrer, la fiche d'un joueur.
 *
 *  FLUX d'un tour de carte (détaillé dans la note fonctionnement-du-code, parties 4 et 6) :
 *    1. à chaque rendu, on demande au moteur : partie.decisionCourante() ;
 *    2. l'oracle clique une option (choisirOption), puis ses cibles (cliquerJoueur) ;
 *       ces choix sont gardés dans l'état local `option` et `cibles` ;
 *    3. "Valider" appelle agir(() => partie.jouer(...)) : le moteur applique le choix,
 *       puis rafraichir() demande à React de redessiner ;
 *    4. au rendu suivant, decisionCourante() renvoie la carte suivante, et le useEffect
 *       sur `cle` vide la sélection.
 *
 *  POURQUOI ce composant ne contient aucune règle du jeu : il ne fait que LIRE l'état de
 *  `partie` et APPELER ses méthodes. Toute la logique est dans src/moteur.
 * ===================================================================================== */

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { nbCibles, type Partie } from "../moteur/partie";
import { RELIQUE_PAR_DEFAUT } from "../moteur/reliques";
import type { Entree, Joueur, OptionChoix } from "../moteur/types";
import { Table, type Siege } from "./Table";
import { basculeDeFin, Cadran, finDuCadran, TitreDeFin, type FinCadran } from "./Cadran";
import { FicheCarte } from "./FicheCarte";
import { decouperTag } from "./libelles";
import { Modale } from "./Modale";
import { Khipu } from "./Khipu";
import { Roulotte } from "./Roulotte";
import { ALIAS_RECITATION } from "../moteur/evenements/demon-des-nombres";
import { Visuel } from "./Visuel";
import { ATTENTE_AVANT_DE_PASSER } from "../moteur/patate";

/* =====================================================================================
 *  1. Libellés
 *  POURQUOI des dictionnaires plutôt que des if : ajouter un tag ou une cause de mort,
 *  c'est ajouter UNE ligne ici, sans toucher au code d'affichage.
 * ===================================================================================== */


/** Explication affichée dans le rapport pour chaque cause de mort (meta.cause du tag "mort"). */
const CAUSES: Record<string, string> = {
  horreur: "a vu la carte de l'aberration",
  ultimatum: "frappé par le jugement d'Inti",
  mordu: "dévoré par les loups",
  poison: "empoisonné",
  chagrin: "mort de chagrin",
  chasseur: "abattu par le chasseur",
  vote: "éliminé par le village",
  peste: "emporté par la peste",
  isole: "dernier de la meute, dévoré par la nuit",
  conquistador: "abattu par le conquistador",
  roulotte: "emporté par la balle du Pok-ta-pok",
  oracle: "écarté par l'oracle",
  skinwalker: "mort dans la nuit"
};

/**
 * Nom affiché de chaque phase.
 * Typé Record<string, string> (et non Record<Phase, string>) parce que decrire() le lit
 * aussi avec le texte d'une entrée du journal, qui est une simple chaîne.
 */
/**
 * Téléphone : nombre d'icônes de tags affichées sur un siège ; les suivantes deviennent « +n ».
 * POURQUOI une limite : au téléphone, un siège a une HAUTEUR FIXE (une seule rangée de tags),
 * sinon chaque tag ajouté le ferait grandir et chevaucher ses voisins. Le détail complet reste
 * dans la fiche du joueur (un appui sur son siège).
 * POURQUOI selon le nombre de joueurs : la largeur des sièges en dépend (--largeur-siege dans
 * styles.css). Jusqu'à 10 joueurs, un siège fait au moins 76 px : 3 icônes et « +n » tiennent.
 * Au-delà, il descend à 58 px : 2 icônes seulement.
 * shortcut : la limite répète ici une règle de taille qui vit dans le CSS ; si la formule de
 * --largeur-siege change, revoir ce seuil.
 */
function iconesParSiege(nombreDeJoueurs: number): number {
  return nombreDeJoueurs > 10 ? 2 : 3;
}

const PHASES: Record<string, string> = {
  nuit: "Nuit",
  aube: "Aube",
  evenement: "Événement",
  election: "Élection du maire",
  debat: "Débat",
  vote: "Vote",
  resultat_vote: "Résultat du vote",
  fin: "Fin de partie"
};

/**
 * Une marche de l'escalier « Annuler » : la partie telle qu'elle était, et la phrase à afficher une fois annulée
 * (« retour à « Loup-Garou » », ou ce qui a été défait pour une correction : « Hugo n'est plus retiré »).
 */
export type EtapeAnnulable = { partie: Partie; annonce: string };

/* =====================================================================================
 *  2. La règle de sélection des cibles
 * ===================================================================================== */

/**
 * Calcule la nouvelle liste de cibles sélectionnées après un clic sur un joueur.
 *
 * @param selectionActuelle les ids déjà sélectionnés
 * @param idClique          l'id du joueur qu'on vient de cliquer
 * @param nombreAttendu     combien de cibles l'option demande (1, ou 2 pour Cupidon)
 * @returns une NOUVELLE liste ; selectionActuelle n'est jamais modifiée
 *
 * Exemples avec nombreAttendu = 1 :
 *   []        + clic B → [B]
 *   [A]       + clic B → [B]        (B remplace A)
 *   [B]       + clic B → []         (re-cliquer désélectionne)
 * Exemples avec nombreAttendu = 2 :
 *   [A]       + clic B → [A, B]
 *   [A, B]    + clic C → [B, C]     (le plus ancien sort)
 *   [A, B]    + clic A → [B]
 *
 * POURQUOI une fonction à part, en dehors du composant : elle ne dépend que de ses
 * paramètres (fonction "pure"). On peut la lire et la tester sans React.
 */
function selectionApresClic(selectionActuelle: string[], idClique: string, nombreAttendu: number): string[] {
  const dejaSelectionne = selectionActuelle.includes(idClique);

  // Cas 1 : le joueur était déjà sélectionné → on le retire.
  if (dejaSelectionne) {
    const sansCeJoueur = selectionActuelle.filter(id => id !== idClique);
    return sansCeJoueur;
  }

  // Cas 2 : nouveau joueur → on l'ajoute à la fin de la liste...
  const avecCeJoueur = [...selectionActuelle, idClique];

  // ... puis on ne garde que les `nombreAttendu` DERNIERS.
  // CONCEPT : slice() avec un nombre négatif compte depuis la fin.
  //   ["A", "B", "C"].slice(-2) → ["B", "C"]
  //   ["A", "B"].slice(-1)      → ["B"]
  // ATTENTION : slice(-0) vaut slice(0), qui garde TOUT le tableau. Avec nombreAttendu = 0,
  // la limite ne jouerait donc plus. Ça n'arrive pas ici : on ne peut cliquer une cible que
  // si l'option choisie en demande au moins une (voir cliquerJoueur).
  const lesPlusRecents = avecCeJoueur.slice(-nombreAttendu);
  return lesPlusRecents;
}

/* =====================================================================================
 *  3. Le composant principal
 * ===================================================================================== */

/**
 * @param partie     l'objet du moteur. Il se modifie lui-même quand on appelle ses méthodes.
 * @param rafraichir fonction de App.tsx qui force un nouveau rendu (voir App.tsx)
 * @param dureeDebat durée du débat en minutes, depuis les réglages
 * @param ficheAuClic réglage : un clic sur un joueur sans cible à choisir ouvre la fiche de sa carte
 * @param quitter    fonction de App.tsx qui ferme la partie
 * @param historique la pile des copies pour « Annuler », gardée par App.tsx (voir agir et annuler)
 * @param remplacer  fonction de App.tsx qui remet une copie à la place de la partie
 */
export function PartieVue({
  partie,
  rafraichir,
  dureeDebat,
  ficheAuClic,
  quitter,
  finTest,
  historique,
  remplacer,
  manipuler
}: {
  partie: Partie;
  rafraichir: () => void;
  dureeDebat: number;
  ficheAuClic: boolean;
  quitter: () => void;
  /** Boutons de test (soleil du titre) : une fin à montrer sur le cadran, sans toucher à la partie. */
  finTest?: { fin: FinCadran; n: number } | null;
  historique: EtapeAnnulable[];
  remplacer: (partie: Partie) => void;
  /** Ouvre la page Manip sur ce joueur. */
  manipuler: (idJoueur: string) => void;
}) {
  // La décision à prendre maintenant, ou undefined s'il n'y en a pas.
  // FLUX : cette question est reposée à CHAQUE rendu. Il n'y a pas de boucle "pour chaque
  // carte" : c'est la succession des rendus (un par clic) qui fait avancer la nuit.
  const courante = partie.decisionCourante();

  // État local : ce que l'oracle est en train de sélectionner pour la décision en cours.
  const [option, setOption] = useState<OptionChoix | null>(null); // l'option cliquée (Dévorer, Protéger...)
  const [cibles, setCibles] = useState<string[]>([]);             // les ids des joueurs sélectionnés
  const [erreur, setErreur] = useState<string | null>(null);      // le message si le moteur refuse
  const [joueurOuvert, setJoueurOuvert] = useState<string | null>(null); // id du joueur dont la fiche est ouverte
  // Vote et élection en DEUX temps : un appui désigne, un bouton du panneau confirme.
  // POURQUOI : au téléphone, un pouce qui glisse sur la table éliminerait le mauvais joueur, sans
  // retour possible (il n'y a pas de bouton « annuler »).
  const [designe, setDesigne] = useState<string | null>(null);
  // Braise sacrée : l'oracle a appuyé sur « Passer la braise » et choisit qui la reçoit. La valeur est le temps de
  // débat écoulé à cet instant (le minuteur est en pause jusqu'à la fin du choix). null = pas de passage en cours.
  const [passage, setPassage] = useState<number | null>(null);
  // Téléphone : le panneau de l'oracle se replie pour laisser toute la place à la table.
  const [panneauReplie, setPanneauReplie] = useState(false);
  const [journalOuvert, setJournalOuvert] = useState(false);
  // Après « Annuler » : où l'on est revenu, dit en clair en haut du panneau.
  const [annule, setAnnule] = useState<string | null>(null);
  // Le contenu défilant du panneau : on le ramène en haut à chaque nouvelle étape (voir l'effet ci-dessous).
  const corpsDuPanneau = useRef<HTMLDivElement>(null);

  // PATTERN : réinitialisation par clé.
  // POURQUOI : quand une carte a fini de jouer, sa sélection ne doit pas déborder sur la
  // carte suivante. On fabrique une "clé" qui change forcément dès que le moteur avance :
  // chaque action ajoute au moins une ligne au journal, et chaque changement de phase change
  // la phase. Dès que la clé change, l'effet vide la sélection.
  // FLUX : clic "Valider" → le moteur ajoute des lignes au journal → rafraichir() → nouveau
  // rendu avec une nouvelle clé → React exécute l'effet après le rendu → les setState
  // déclenchent un DEUXIÈME rendu, avec une sélection vide.
  // Alternative plus idiomatique en React : extraire le panneau de décision dans un
  // sous-composant et lui donner key={cle}. Quand la key change, React recrée le composant
  // avec un état neuf, en un seul rendu. Voir la note design-patterns, partie 19.
  const cle = `${partie.journal.length}-${partie.phase}`;
  useEffect(() => {
    // Une seule option, et elle vise quelqu'un (« Donner le totem ») : elle est déjà choisie. L'oracle
    // n'a plus qu'à toucher le siège ; un appui de moins à chaque fois.
    const seule = courante?.decision.choix.length === 1 ? courante.decision.choix[0] : null;
    setOption(seule && nbCibles(seule.cible) > 0 ? seule : null);
    setCibles([]);
    setErreur(null);
    setDesigne(null);
    setPassage(null);
    // Une nouvelle étape réclame l'attention de l'oracle : le panneau se rouvre de lui-même.
    setPanneauReplie(false);
    // ATTENTION : le <div> défilant est le MÊME d'une étape à l'autre (React le réutilise), il garde
    // donc sa position de défilement. Sans cette ligne, une étape s'ouvrirait au milieu de son texte.
    corpsDuPanneau.current?.scrollTo({ top: 0 });
  }, [cle]);

  /**
   * Exécute une action du moteur, puis demande à React de redessiner.
   * TOUTES les méthodes de `partie` qui changent quelque chose passent par ici.
   *
   * @param action une fonction qui appelle le moteur, ex. () => partie.jouer(choix)
   *
   * POURQUOI recevoir une fonction plutôt que le résultat : on veut exécuter l'appel
   * DANS le try, pour attraper l'erreur si le moteur refuse.
   * ATTENTION : cette fonction n'a rien à voir avec role.agir() des fichiers de rôles,
   * malgré le même nom.
   */
  function agir(action: () => void, defait?: string) {
    // PATTERN « memento » : une photo de la partie AVANT l'action. « Annuler » la remettra en place.
    // POURQUOI ici : toutes les actions de l'oracle passent par agir() ; aucune n'est oubliée.
    // defait : pour une correction, l'étape ne change pas ; dire « retour à Événement » n'apprendrait rien.
    const photo: EtapeAnnulable = {
      partie: partie.copie(),
      annonce: defait ?? `retour à « ${courante?.titre ?? PHASES[partie.phase]} »`
    };
    setAnnule(null);
    try {
      action();
      historique.push(photo);
      // shortcut : 40 étapes au plus en mémoire (une nuit entière et sa journée) ; à augmenter si besoin.
      if (historique.length > 40) historique.shift();
      // Le moteur s'est modifié en place : sans cet appel, l'écran resterait figé.
      rafraichir();
    } catch (e) {
      // Le moteur lève une Error quand une action est interdite (ex. lever le jour alors
      // qu'une carte doit encore jouer). On affiche son message.
      const message = (e as Error).message;
      setErreur(message);
    }
  }

  /**
   * « Annuler » : remet la partie telle qu'elle était avant la dernière action (un doigt qui a glissé,
   * la mauvaise victime, le mauvais éliminé…). Plusieurs appuis remontent plusieurs étapes.
   * FLUX : la copie remplace la partie dans App (setPartie) → nouveau rendu avec la copie → le journal
   * a raccourci, donc la clé change, et l'effet plus haut vide la sélection en cours.
   * Le rappel « Annulé : retour à … » reste affiché jusqu'à la prochaine action (agir le vide).
   */
  function annuler() {
    const precedente = historique.pop();
    if (!precedente) return;
    remplacer(precedente.partie);
    setAnnule(precedente.annonce);
  }

  /* -----------------------------------------------------------------------------------
   *  Valeurs dérivées pour la décision en cours
   * ----------------------------------------------------------------------------------- */

  // Les ids des joueurs qu'on peut cibler avec l'option choisie.
  // Vide tant qu'aucune option n'est choisie, ou s'il n'y a pas de décision en cours.
  let possibles: string[] = [];
  if (option !== null && courante !== undefined) {
    // Les porteurs servent à la règle de l'Arlequin (seulement quand la carte n'a qu'un porteur).
    const joueursCiblables = partie.ciblesPossibles(option.cible, courante.moi, courante.porteurs);
    possibles = joueursCiblables.map(joueur => joueur.id);
  }

  // Combien de cibles l'option choisie demande (0 si aucune option).
  // option?.cible : si option est null, l'expression vaut undefined, et nbCibles(undefined) = 0.
  const attendu = nbCibles(option?.cible);
  // Plus de 3 options : une liste déroulante au lieu d'une pile de boutons (voir le pied de la décision).
  const enListe = (courante?.decision.choix.length ?? 0) > 3;
  // La roulotte vient d'être lancée (ou relancée) : ses options attendent que la roue s'arrête.
  const roueQuiTourne = courante?.evenement && partie.etatDuJour.roulotte?.etape === "accepter" ? partie.etatDuJour.roulotte : undefined;
  // Le bouton Valider dit ce qu'il reste à faire, puis redit le choix (« Valider : Bob + Chloé »).
  // POURQUOI : au téléphone, c'est la seule consigne affichée (voir le pied de la décision).
  const ciblesManquantes = attendu - cibles.length;
  const nomsDesCibles = cibles.map(id => partie.joueur(id).nom).join(" + ");
  // Le verbe de l'option (« Tirer : Karim ») : au téléphone, le bouton de l'option peut être caché (voir pied-ciblage).
  let libelleValider = attendu > 0 ? `${option?.label ?? "Valider"} : ${nomsDesCibles}` : `Valider « ${option?.label} »`;
  if (ciblesManquantes > 0) {
    libelleValider = ciblesManquantes === 2 ? "Touche deux joueurs sur la table" : "Touche un joueur sur la table";
  }

  const enVote = partie.phase === "vote";
  // Pendant un passage de braise, les sièges se touchent comme au vote : un appui désigne, un bouton confirme.
  const enPassage = partie.phase === "debat" && passage !== null;
  const enElection = partie.phase === "election";
  const estNuit = partie.phase === "nuit";

  /* -----------------------------------------------------------------------------------
   *  Clics
   * ----------------------------------------------------------------------------------- */

  /**
   * Clic sur un joueur (un siège de la table, ou un bouton de la liste de cibles).
   * Pendant le vote ou l'élection : le désigne (re-cliquer le retire) ; le panneau confirme.
   * Sinon : l'ajoute à la sélection ou l'en retire.
   */
  function cliquerJoueur(idJoueur: string) {
    if (enVote || enElection || enPassage) {
      setDesigne(dejaDesigne => (dejaDesigne === idJoueur ? null : idJoueur));
      return;
    }

    // Garde-fou : on ignore un clic sur un joueur qui ne peut pas être ciblé.
    if (!possibles.includes(idJoueur)) {
      return;
    }

    // CONCEPT : setState avec une FONCTION. React l'appelle avec la valeur la plus récente
    // de `cibles` et range ce qu'elle renvoie.
    // POURQUOI ne pas écrire setCibles(selectionApresClic(cibles, ...)) : `cibles` est la
    // valeur capturée au moment du rendu (une closure). Si deux mises à jour arrivaient
    // avant le rendu suivant, la seconde partirait d'une valeur périmée et écraserait la
    // première. La forme fonction part toujours de la dernière valeur.
    setCibles(selectionActuelle => selectionApresClic(selectionActuelle, idJoueur, attendu));
  }

  /**
   * Clic sur une option de la décision (Dévorer, Potion de vie, Ne rien faire...).
   * Sans cible : l'option est jouée immédiatement.
   * Avec cible(s) : on la retient, et l'oracle doit maintenant choisir les cibles.
   */
  function choisirOption(optionCliquee: OptionChoix) {
    const nombreDeCibles = nbCibles(optionCliquee.cible);

    if (nombreDeCibles === 0) {
      agir(() => partie.jouer({ id: optionCliquee.id, cibles: [] }));
      return;
    }

    // Retoucher l'option choisie la retire : au téléphone, c'est ainsi qu'on revoit les autres (voir .actions-ciblage).
    setOption(option?.id === optionCliquee.id ? null : optionCliquee);
    setCibles([]); // changer d'option repart d'une sélection vide
  }

  /** Bouton "Valider" : envoie l'option et les cibles au moteur. */
  function valider() {
    // Le bouton n'est cliquable que si une option est choisie ; ce test rassure TypeScript.
    if (option === null) {
      return;
    }
    const choix = { id: option.id, cibles: cibles };
    agir(() => partie.jouer(choix));
  }

  /* -----------------------------------------------------------------------------------
   *  Préparation de l'affichage
   * ----------------------------------------------------------------------------------- */

  /**
   * Classes CSS d'un siège, selon l'état du joueur.
   * Ex. "siege-actif siege-cible" pour un loup qui peut être ciblé pendant son tour.
   */
  function classesDuSiege(joueur: Joueur, estPorteur: boolean, estCliquable: boolean): string {
    const classes: string[] = [];
    if (!joueur.vivant) {
      classes.push("siege-mort");      // grisé
    }
    if (estPorteur) {
      classes.push("siege-actif");     // c'est sa carte qui joue : bordure dorée
    }
    if (estCliquable) {
      classes.push("siege-cible");     // peut être choisi : bordure en pointillés
    }
    if (cibles.includes(joueur.id) || designe === joueur.id) {
      classes.push("siege-selection"); // déjà choisi
    }
    return classes.join(" ");
  }

  const maxIcones = iconesParSiege(partie.joueurs.length);

  // Un siège par joueur, morts compris (ils restent visibles, grisés).
  const sieges: Siege[] = partie.joueurs.map(joueur => {
    // Le joueur porte-t-il la carte qui joue en ce moment ? (plusieurs loups : tous surlignés)
    // CONCEPT : some() renvoie true dès qu'UN élément vérifie la condition.
    // courante?. : s'il n'y a pas de décision en cours, l'expression vaut undefined.
    const estPorteur = courante?.porteurs.some(porteur => porteur.id === joueur.id) ?? false;

    // Les droits du jour (relique) ne comptent que pendant le débat et le vote, et seulement pour les vivants.
    // `partie.droitsDuJour` renvoie undefined sans relique de ce genre : rien ne s'affiche.
    const droits = joueur.vivant && (partie.phase === "debat" || partie.phase === "vote") ? partie.droitsDuJour(joueur) : undefined;
    const libelleDesDroits = droits ? `${droits.parole ? "peut parler" : "ne parle pas"}, ${droits.vote ? "peut voter" : "ne vote pas"}` : "";

    // Cliquable pendant le vote (s'il est vivant), ou s'il fait partie des cibles possibles.
    // L'élection du maire se joue comme le vote : un clic sur un joueur vivant.
    // Sauf-conduit (événement) : impossible à éliminer aujourd'hui, son siège n'est pas cliquable au vote.
    // Totem d'immunité utilisé : même effet, aucune voix ne compte contre lui.
    const protegeParSaufConduit = enVote && ["sauf_conduit", "immunise", "garde", "prisonnier", "vent"].some(tag => partie.aTag(joueur, tag));
    // Aberration : si tous les villageois sont horrifiés, aucun siège n'est cliquable au vote.
    const voteInterdit = enVote && partie.voteImpossible() !== undefined;
    // Jeux de la mort : le vote est remplacé par une décision urgente, les sièges ne se touchent pas.
    const jeuEnCours = enVote && courante !== undefined;
    const porteurDeLaBraise = partie.braise()?.detenteur?.id === joueur.id;
    const cliquablePourLeVote = (enVote || enElection) && joueur.vivant && !protegeParSaufConduit && !voteInterdit && !jeuEnCours;
    const cliquablePourLaBraise = enPassage && joueur.vivant && !porteurDeLaBraise;
    const cliquableCommeCible = possibles.includes(joueur.id);
    const estCliquable = cliquablePourLeVote || cliquableCommeCible || cliquablePourLaBraise;

    // Sans onClick, Table affiche le siège comme un simple <div> non cliquable.
    let auClic: (() => void) | undefined = undefined;
    if (estCliquable) {
      auClic = () => cliquerJoueur(joueur.id);
    } else if (ficheAuClic && !enVote && !enElection && possibles.length === 0) {
      // Aucun joueur à désigner en ce moment : le clic ouvre la fiche de sa carte (la vraie,
      // même celle d'un Skinwalker déguisé : c'est l'écran de l'oracle).
      // POURQUOI seulement dans ce cas : sinon un clic hors des cibles ouvrirait une fiche
      // au lieu d'être ignoré, et l'oracle croirait avoir choisi quelqu'un.
      auClic = () => setJoueurOuvert(joueur.id);
    }

    const siege: Siege = {
      id: joueur.id,
      classe: classesDuSiege(joueur, estPorteur, estCliquable),
      onClick: auClic,
      // Appui long (2 s) ou clic droit : la fiche du joueur, à TOUT moment, même pendant un vote ou un choix de
      // cible. C'est là que l'oracle trouve ses corrections (retirer, ramener, nommer maire).
      onMenu: () => setJoueurOuvert(joueur.id),
      contenu: (
        <>
          <Visuel src={joueur.image} nom={joueur.nom} taille={44} />
          {/* Domaine des ombres : qui peut parler (💬) ou voter (🗳️) aujourd'hui, pendant le débat et le vote. */}
          {droits && <span className="siege-droits" title={libelleDesDroits}>{droits.parole ? "💬" : ""}{droits.vote ? "🗳️" : ""}</span>}
          <span className="siege-nom">{joueur.nom}</span>
          {/* L'oracle voit toutes les cartes : c'est l'écran du maître du jeu. */}
          <span className="siege-carte">
            <Visuel src={partie.image(joueur.role)} nom={partie.titre(joueur.role)} taille={16} />
            <span className="siege-carte-titre">{partie.titre(joueur.role)}</span>
          </span>
          {joueur.tags.length > 0 && (
            <span className="siege-tags">
              {/* key={tag.type} : un joueur ne porte jamais deux fois le même tag
                  (r.accepter() retire le doublon), le type est donc une clé unique.
                  Sur téléphone, styles.css cache .tag-texte : il ne reste que l'icône. */}
              {joueur.tags.map((tag, index) => {
                const { icone, texte } = decouperTag(tag.type);
                // Au-delà de la limite, le tag est caché au téléphone (« +n » le signale).
                const enTrop = index >= maxIcones ? " tag-en-trop" : "";
                return (
                  <span key={tag.type} className={`tag tag-${tag.type}${enTrop}`} title={texte}>
                    {icone && <span aria-hidden="true">{icone}</span>}
                    {/* Sans icône (tag sans libellé), le texte reste visible partout. */}
                    <span className={icone ? "tag-texte" : undefined}>{texte}</span>
                  </span>
                );
              })}
              {/* Téléphone seulement (styles.css) : combien de tags ne tiennent pas sur le siège. */}
              {joueur.tags.length > maxIcones && (
                <span className="tag tag-plus">+{joueur.tags.length - maxIcones}</span>
              )}
            </span>
          )}
        </>
      )
    };
    return siege;
  });

  const classesPage = estNuit ? "page partie theme-nuit" : "page partie theme-jour";
  // La fin montrée par le cadran : celle des boutons de test, sinon la vraie (si la partie est finie).
  const enFin = !!finTest || partie.phase === "fin";
  const finCadran = finTest?.fin ?? finDuCadran(partie.vainqueur);
  // Les points qui font la fête au pied du temple : les amoureux vivants pour leur victoire,
  // sinon tous les survivants.
  // ATTENTION : avec le bouton de test, une partie peut n'avoir aucun amoureux ; on montre alors
  // les survivants, pour que l'animation reste visible.
  const amoureuxVivants = partie.joueursAvecTag("amoureux").length;
  const survivants = finCadran === "amoureux" && amoureuxVivants > 0 ? amoureuxVivants : partie.vivants().length;
  const ouvert = joueurOuvert ? partie.joueur(joueurOuvert) : undefined;
  // Ce que montre la barre du panneau, même replié : la carte appelée, sinon l'étape du jour.
  const titreDuPanneau = courante ? courante.titre : PHASES[partie.phase];

  return (
    <div className={classesPage}>
      {partie.phase === "fin" && <RecapEntete partie={partie} />}
      <Table
        centre={
          <>
            {/* Le cadran occupe la moitié haute du plateau ; le texte passe en dessous de l'horizon. */}
            <Cadran phase={enFin ? "fin" : partie.phase} fin={finCadran} rejouer={finTest?.n} survivants={survivants} />
            {enFin ? (
              // Même key que le dessin du cadran : un test rejoué relance aussi la bascule du titre.
              <TitreDeFin key={`${finCadran}-${finTest?.n ?? 0}`} fin={finCadran} vainqueur={partie.vainqueur} survivants={survivants} />
            ) : (
              <div className="table-centre table-centre-partie">
                <span className="table-tour">
                  Tour {partie.tour}
                  {/* La relique en jeu, rappelée en permanence à l'oracle (rien si c'est la Pyramide de Chichén Itzá). */}
                  {partie.relique.alias !== RELIQUE_PAR_DEFAUT && (
                    <span title={`Relique : ${partie.relique.titre}`}> · {partie.relique.image}</span>
                  )}
                </span>
                <span className="table-titre">{PHASES[partie.phase]}</span>
              </div>
            )}
          </>
        }
        sieges={sieges}
        trait={partie.separationDeTable() !== undefined}
      />

      {/* RÉUTILISABLE : la même fiche que la page Explications, avec l'apparence de la partie,
          précédée du joueur lui-même (ses tags en toutes lettres, illisibles sur le siège au téléphone). */}
      {ouvert && (
        <FicheCarte
          role={partie.role(ouvert.role)}
          titre={partie.titre(ouvert.role)}
          image={partie.image(ouvert.role)}
          fermer={() => setJoueurOuvert(null)}
          joueur={
            <>
              <BlocJoueur partie={partie} joueur={ouvert} corriger={(action, defait) => { agir(action, defait); setJoueurOuvert(null); }} />
              <button className="bouton bouton-large" onClick={() => { setJoueurOuvert(null); manipuler(ouvert.id); }}>
                🛠 Manipuler ce joueur
              </button>
            </>
          }
        />
      )}

      {journalOuvert && (
        <Modale fermer={() => setJournalOuvert(false)}>
          <Journal partie={partie} />
        </Modale>
      )}

      {/* FLUX (téléphone) : la page fait exactement la hauteur de l'écran. La table prend l'espace
          libre en haut, ce panneau se colle en bas, sous le pouce ; seul son contenu défile.
          Sur grand écran, c'est la colonne de droite, comme avant (voir styles.css). */}
      <aside className={panneauReplie ? "panneau panneau-replie" : "panneau"}>
        <div className="panneau-barre">
          {/* La poignée : un appui replie ou déplie le panneau. Replié, il ne reste que cette barre. */}
          <button className="panneau-poignee" onClick={() => setPanneauReplie(etait => !etait)} aria-expanded={!panneauReplie}>
            {/* Déplié, le titre ferait doublon avec celui de la décision juste en dessous. */}
            <span className="panneau-titre">{panneauReplie ? titreDuPanneau : "Réduire"}</span>
            <span aria-hidden="true">{panneauReplie ? "▲" : "▼"}</span>
          </button>
          {/* Partout (téléphone et grand écran) : le droit à l'erreur de l'oracle. */}
          <button
            className="bouton bouton-petit"
            disabled={historique.length === 0}
            onClick={annuler}
            aria-label={historique.length ? `Annuler : ${historique[historique.length - 1].annonce}` : "Rien à annuler"}
          >
            ↶ Annuler
          </button>
          <button className="bouton bouton-petit bouton-journal" onClick={() => setJournalOuvert(true)}>📜 Journal</button>
        </div>

        <div className="panneau-corps" ref={corpsDuPanneau}>
          {annule && <p className="annule" role="status">↶ Annulé : {annule}.</p>}
          <AnnoncesDuDebut partie={partie} />
          <DerniersResultats partie={partie} />

          {/* Une décision est en cours : on l'affiche. Sinon : l'étape du jour. */}
          {courante ? (
            <section className={courante.urgente ? "decision decision-urgente" : "decision"}>
              <div className="decision-carte">
                {/* POURQUOI courante.titre et pas partie.titre(alias) : un événement n'est pas un rôle. */}
                <Visuel src={courante.image} nom={courante.titre} taille={72} />
                <div>
                  <h2>{courante.titre}</h2>
                  {/* Les noms des joueurs qui portent cette carte (le maire, pour un événement). */}
                  <p className="aide">
                    {courante.evenement ? (partie.evenement?.acteur ? "À lui de jouer : " : "Le maire désigne : ") : ""}
                    {courante.porteurs.map(porteur => porteur.nom).join(", ")}
                  </p>
                  {/* La nuit : qui l'oracle appellera ensuite, pour qu'il sache où il en est. */}
                  {partie.phase === "nuit" && !courante.urgente && <SuiteDeLaNuit partie={partie} />}
                </div>
              </div>

              {/* Roulotte : la roue de l'étape précédente reste visible pendant les décisions suivantes. */}
              {courante.evenement && <Roulotte partie={partie} />}

              {/* Khipu maudit : la grille à cocher pendant la récitation. key : chaque jour repart de zéro. */}
              {courante.alias === ALIAS_RECITATION && (
                <Khipu key={partie.tour} nombres={partie.etatDuJour.khipu ?? []} recitation />
              )}

              {courante.decision.message && <p>{courante.decision.message}</p>}

              {/* Compte à rebours demandé par la carte (Réunion des amoureux).
                  POURQUOI key : une nouvelle réunion la nuit suivante doit repartir à zéro ; sans
                  key, React garderait le même Minuteur, avec son temps déjà écoulé. */}
              {courante.decision.minuteur !== undefined && (
                <Minuteur key={`${courante.alias}-${partie.tour}`} minutes={courante.decision.minuteur / 60} />
              )}

              {/* Le pied du panneau : les options, puis le choix des cibles et « Valider ».
                  POURQUOI un bloc à part : au téléphone, il reste collé en bas du panneau (sticky,
                  voir styles.css), toujours au même endroit sous le pouce ; c'est le texte au-dessus
                  qui défile quand le contenu est trop long. */}
              {/* pied-ciblage : une option attend ses cibles. Au téléphone (styles.css), les autres options
                  s'effacent et la choisie se range à côté de « Valider », sur une seule rangée : le pied
                  rapetisse de moitié, et le message de la carte (« Victime de la nuit : … ») n'est plus
                  caché dessous. Le ✕ de l'option dit comment faire revenir les autres.
                  option-unique : l'option, seule, a été choisie d'office ; c'est alors « Passer » qui reste
                  visible à sa place (pour le Conquistador, passer = attendre une autre nuit). */}
              <div className={option && attendu > 0 ? "panneau-pied pied-ciblage" : "panneau-pied"}>
                {/* Les options proposées par role.decision(). */}
                {/* Roulotte : « Accepter » et « Relancer » attendent l'arrêt de la roue (apres-la-roue, même délai
                    que son verdict). key : chaque lancer remonte le bloc, donc l'attente rejoue à chaque relance. */}
                <div
                  key={roueQuiTourne ? `roue-${roueQuiTourne.lancers}` : "options"}
                  className={`actions${courante.decision.choix.length === 1 ? " option-unique" : ""}${roueQuiTourne ? " apres-la-roue" : ""}`}
                >
                  {/* Plus de 3 options (les vents de la Quena, les cartes du Loup savant) : une liste déroulante
                      tient sur une ligne, là où une pile de boutons cachait le message de la carte au téléphone.
                      POURQUOI choisir PUIS valider : une option sans cible se joue d'un toucher sur son bouton ;
                      dans une liste, un doigt qui glisse jouerait la mauvaise. */}
                  {enListe && (
                    <select
                      className="champ"
                      aria-label="Choix"
                      value={option?.id ?? ""}
                      onChange={evenement => {
                        setOption(courante.decision.choix.find(choix => choix.id === evenement.target.value) ?? null);
                        setCibles([]);
                      }}
                    >
                      <option value="" disabled>Choisir…</option>
                      {courante.decision.choix.map(choix => <option key={choix.id} value={choix.id}>{choix.label}</option>)}
                    </select>
                  )}
                  {!enListe && courante.decision.choix.map(optionProposee => {
                    const estChoisie = option?.id === optionProposee.id;
                    return (
                      <button
                        key={optionProposee.id}
                        className={estChoisie ? "bouton bouton-principal" : "bouton"}
                        aria-pressed={estChoisie}
                        onClick={() => choisirOption(optionProposee)}
                      >
                        {optionProposee.label}
                        {estChoisie && <span aria-hidden="true"> ✕</span>}
                      </button>
                    );
                  })}

                  {/* POURQUOI pas de "Passer" pour une décision urgente : la partie ne peut pas
                      avancer tant qu'elle n'est pas jouée. Le rôle doit donc proposer lui-même une
                      option "ne rien faire" (comme "Ne pas tirer" pour le Chasseur). */}
                  {/* Un événement entamé (la roue a tourné) ne se remplace plus : le moteur refuserait. */}
                  {!courante.urgente && !(courante.evenement && partie.evenementEntame) && (
                    <button className="bouton bouton-discret" onClick={() => agir(() => partie.passer())}>
                      Passer
                    </button>
                  )}
                  {courante.evenement && !partie.evenementEntame && (
                    <button className="bouton bouton-discret" onClick={() => agir(() => partie.autreEvenement())}>
                      Un autre
                    </button>
                  )}
                </div>

                {/* Choix des cibles : seulement quand l'option choisie en demande (ou choisie dans la liste). */}
                {option && (attendu > 0 || enListe) && (
                  <>
                    {/* Grand écran seulement : la consigne et la liste des joueurs. Au téléphone, la
                        table est juste au-dessus, et chaque ligne de plus dans le pied repoussait
                        Valider hors du panneau ; la consigne est alors portée par Valider lui-même. */}
                    {attendu > 0 && <p className="aide grand-ecran-seulement">
                      Choisis {attendu === 2 ? "deux joueurs" : "un joueur"} sur la table ou ici :
                    </p>}
                    <div className="actions grand-ecran-seulement">
                      {possibles.map(idJoueur => {
                        const estSelectionne = cibles.includes(idJoueur);
                        return (
                          <button
                            key={idJoueur}
                            className={estSelectionne ? "bouton bouton-petit bouton-principal" : "bouton bouton-petit"}
                            onClick={() => cliquerJoueur(idJoueur)}
                          >
                            {partie.joueur(idJoueur).nom}
                          </button>
                        );
                      })}
                    </div>
                    {/* Le moteur revérifie le nombre de cibles dans jouer(), mais on évite
                        d'envoyer un choix incomplet. */}
                    <button
                      className="bouton bouton-principal bouton-large"
                      disabled={cibles.length !== attendu}
                      onClick={valider}
                    >
                      {libelleValider}
                    </button>
                  </>
                )}
              </div>
            </section>
          ) : (
            <EtapeDeJour partie={partie} agir={agir} dureeDebat={dureeDebat} quitter={quitter} designe={designe} passage={passage} setPassage={setPassage} />
          )}

          {erreur && <p className="erreur">{erreur}</p>}
        </div>

        {/* Grand écran seulement : le journal sous le panneau. Au téléphone, il s'ouvre par le bouton 📜. */}
        <div className="journal-en-ligne">
          <Journal partie={partie} />
        </div>
      </aside>

      {partie.phase === "fin" && <RecapJournal partie={partie} />}
    </div>
  );
}

/* =====================================================================================
 *  4. Le panneau quand aucune décision n'est en cours
 * ===================================================================================== */

/**
 * Affiche l'étape correspondant à la phase actuelle et le bouton qui passe à la suivante.
 * Chaque bouton appelle UNE méthode de transition du moteur (voir la note
 * fonctionnement-du-code, partie 10).
 *
 * @param agir la fonction de PartieVue : exécute l'action puis rafraîchit l'écran
 *
 * POURQUOI un switch qui renvoie directement du JSX : chaque phase a son propre écran,
 * et TypeScript vérifie que partie.phase ne peut prendre que les valeurs du type Phase.
 */
function EtapeDeJour({
  partie,
  agir,
  dureeDebat,
  quitter,
  designe,
  passage,
  setPassage
}: {
  partie: Partie;
  agir: (action: () => void) => void;
  dureeDebat: number;
  quitter: () => void;
  /** Vote ou élection : le joueur touché sur la table, en attente de confirmation. */
  designe: string | null;
  /** Braise sacrée : le temps de débat écoulé au clic sur « Passer la braise », ou null. */
  passage: number | null;
  setPassage: (ecoule: number | null) => void;
}) {
  const nomDuDesigne = designe ? partie.joueur(designe).nom : undefined;

  // PATTERN : useRef pour une valeur qu'on lit sans qu'elle redessine l'écran.
  // POURQUOI : le Minuteur la met à jour chaque seconde ; avec useState, EtapeDeJour serait
  // redessinée à chaque seconde pour rien. On ne la lit qu'au clic « Passer au vote ».
  // ATTENTION : déclaré AVANT le switch. Un hook doit être appelé à chaque rendu, dans le même
  // ordre ; dans un case, il ne le serait que pendant le débat.
  const secondesRestantes = useRef<number | undefined>(undefined);
  // Braise sacrée : le temps de débat écoulé. Dans un état, pour que le bouton « Passer la braise » s'active à
  // 10 secondes ; dans une ref, pour que le rappel du minuteur lise toujours la dernière valeur.
  const [ecoule, setEcoule] = useState(0);
  const ecouleRef = useRef(0);

  switch (partie.phase) {
    // La file de la nuit est vide (sinon une décision serait affichée à la place).
    case "nuit":
      return (
        <section>
          <h2>Fin de la nuit</h2>
          <p>Toutes les cartes ont joué.</p>
          {/* panneau-pied : collé en bas du panneau au téléphone (voir la décision dans PartieVue). */}
          <div className="panneau-pied">
            <button className="bouton bouton-principal bouton-large" onClick={() => agir(() => partie.leverLeJour())}>
              Le village se réveille
            </button>
          </div>
        </section>
      );

    // Les deux phases affichent la même chose : la liste des morts depuis le début de la phase.
    case "aube":
    case "resultat_vote":
      return <RapportDesMorts partie={partie} agir={agir} />;

    // FLUX : tout événement s'affiche d'abord ici : l'oracle le lit, en tire un autre ou le choisit dans la liste.
    // « Valider l'événement » applique un événement sans choix ; un événement AVEC choix passe alors au panneau
    // de décision (le maire désigne), et ne se remplace plus (partie.appliquerEvenement, evenementEntame).
    case "evenement": {
      const evenement = partie.evenement;
      const applique = partie.evenementApplique;
      // Les infos publiques de l'événement (aucun événement actuel n'en donne à la validation, mais un futur événement le pourra), affichées l'une sous l'autre.
      // Celles de la nuit ont déjà été lues au rapport de l'aube.
      // Roulotte : ses annonces sont lues par <Roulotte>, après l'arrêt de la roue (sinon elles la spoileraient).
      // Khipu : la liste est dessinée case par case (<Khipu>), plutôt qu'en une longue ligne de texte.
      const avecRoulotte = partie.etatDuJour.roulotte !== undefined;
      const khipu: number[] | undefined = partie.etatDuJour.khipu;
      const infosPubliques = avecRoulotte || khipu ? [] : partie.infosPubliques(["evenement"]);
      return (
        <section>
          <h2>Événement</h2>
          {evenement && (
            <div className="decision-carte">
              <Visuel src={evenement.image} nom={evenement.titre} taille={56} />
              <div>
                {/* Le titre EST la liste : l'oracle peut imposer l'événement de son choix au lieu du tirage
                    (sauf la suite du Sablier, imposée). POURQUOI ici : au téléphone, une ligne de plus sous la
                    description tombait derrière les boutons collés en bas du panneau. */}
                {!applique && !evenement.force ? (
                  <select
                    className="champ"
                    aria-label="Choisir l'événement"
                    value={evenement.alias}
                    onChange={changement => agir(() => partie.choisirLEvenement(changement.target.value))}
                  >
                    {partie.evenementsPossibles().map(possible => (
                      <option key={possible.alias} value={possible.alias}>{possible.image} {possible.titre}</option>
                    ))}
                  </select>
                ) : (
                  <h3>{evenement.titre}</h3>
                )}
                {!applique && <p className="aide">{evenement.description}</p>}
              </div>
            </div>
          )}
          {/* key={index} est acceptable ici : la liste ne change pas d'ordre pendant la phase. */}
          {infosPubliques.map((texte, index) => (
            <p key={index} className="info-publique">{texte}</p>
          ))}
          {khipu && (
            <>
              <p className="info-publique">À lire lentement, une seule fois. Personne n'écrit.</p>
              <Khipu nombres={khipu} />
            </>
          )}
          <Roulotte partie={partie} />
          {/* POURQUOI la description en dessous une fois l'événement appliqué : au téléphone, le panneau est
              petit, et le résultat (la liste, le verdict de la roue) compte plus qu'une règle déjà lue. */}
          {applique && evenement && <p className="aide">{evenement.description}</p>}
          {/* pied-defilant : les boutons suivent le texte au lieu de rester collés en bas ; au téléphone, la
              description de l'événement garde toute la hauteur du panneau (on défile pour choisir). */}
          <div className="panneau-pied pied-defilant">
            {applique && partie.jourEstSaute() ? (
              // Un pouvoir a fait passer le vote (roulotte maléfique) : ni débat ni vote, on retourne à la nuit.
              <button className="bouton bouton-principal bouton-large" onClick={() => agir(() => partie.nuitSuivante())}>
                La nuit tombe (jour sauté)
              </button>
            ) : applique ? (
              <button className="bouton bouton-principal bouton-large" onClick={() => agir(() => partie.ouvrirDebat())}>
                Ouvrir le débat
              </button>
            ) : (
              <div className="actions">
                <button className="bouton bouton-principal" onClick={() => agir(() => partie.appliquerEvenement())}>
                  Valider l'événement
                </button>
                {/* La suite du Sablier est imposée : ni remplacée, ni passée. */}
                {!evenement?.force && (
                  <>
                    <button className="bouton" onClick={() => agir(() => partie.autreEvenement())}>Un autre</button>
                    <button className="bouton bouton-discret" onClick={() => agir(() => partie.passerEvenement())}>
                      Passer
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </section>
      );
    }

    // L'élu se désigne en touchant un siège (voir cliquerJoueur dans PartieVue), puis se confirme ici.
    case "election":
      return (
        <section>
          <h2>Élection du maire</h2>
          <div className="panneau-pied">
            {designe ? (
              <button className="bouton bouton-principal bouton-large" onClick={() => agir(() => partie.elire(designe))}>
                Élire {nomDuDesigne}
              </button>
            ) : (
              <p>Touche sur la table le joueur élu maire par le village.</p>
            )}
          </div>
        </section>
      );

    case "debat": {
      // Second débat payé avec les fèves de cacao : le moteur dit qui parle seul.
      const accuse = partie.plaidoirie ? partie.joueur(partie.plaidoirie) : undefined;
      // shortcut : l'interface connaît les alias des deux prêtres ; à remplacer par un champ de Role si d'autres rappels arrivent.
      // Un prêtre « sans pouvoir » (Ancien éliminé par le village) ne chuchote plus, même mort.
      const pretreMort = partie.joueurs.some(j =>
        !j.vivant && (j.role === "pretre" || j.role === "pretre-impur") && !partie.aTag(j, "impuissant"));
      const rappelPretre = pretreMort && !partie.aBesoinDUnMaire();
      const duree = partie.dureeDuDebat(dureeDebat);
      // Braise sacrée (pas pendant une plaidoirie : seul l'accusé parle). Les seuils d'explosion restent dans le moteur.
      const braise = accuse ? undefined : partie.braise();
      const attenteRestante = braise ? Math.max(0, ATTENTE_AVANT_DE_PASSER - (ecoule - braise.depuis)) : 0;
      /** Chaque seconde de débat : le moteur dit si le temps d'explosion est atteint. */
      function aChaqueSeconde(ecouleesMaintenant: number) {
        ecouleRef.current = ecouleesMaintenant;
        if (!braise) return;
        setEcoule(ecouleesMaintenant);
        if (partie.braiseDoitExploser(ecouleesMaintenant)) agir(() => partie.exploserLaBraise(ecouleesMaintenant));
      }
      return (
        <section>
          <h2>{accuse ? `Plaidoirie de ${accuse.nom}` : "Débat"}</h2>
          {accuse && <p className="info-publique">{accuse.nom} a payé avec ses fèves de cacao : lui seul a la parole, puis le village revote.</p>}
          {rappelPretre && <p className="aide">⛪ Le prêtre, mort, peut chuchoter au maire.</p>}
          {/* Rappels du débat : le Pantomime (qui comptera au vote) et la relique (qui peut parler). */}
          {partie.rappelsDuDebat().map((rappel, index) => <p key={index} className="aide">⚠️ {rappel}</p>)}
          {/* Le minuteur garde son propre état. Il est détruit (et son intervalle arrêté)
              dès qu'on quitte la phase de débat, puisque ce JSX n'est plus rendu.
              Durée : celle de l'événement du jour (Sablier, Urgence…) ou le réglage ; null = pas de minuteur. */}
          {/* pied-defilant : le minuteur et les boutons suivent les rappels, qui restent lisibles au téléphone. */}
          <div className="panneau-pied pied-defilant">
            {duree !== null && (
              <Minuteur
                minutes={duree}
                surChangement={secondes => { secondesRestantes.current = secondes; }}
                surTic={aChaqueSeconde}
                pauseExterne={passage !== null}
              />
            )}
            {/* Braise sacrée : « Passer la braise », puis on touche le receveur sur la table. Le minuteur est en pause. */}
            {braise && passage === null && (
              <button
                className="bouton bouton-large"
                disabled={attenteRestante > 0}
                // Chez l'oracle : pas de choix à faire (le maire, sinon un joueur au hasard), donc ni pause ni receveur à toucher.
                onClick={() => braise.chezLOracle
                  ? agir(() => partie.passerLaBraise(undefined, ecouleRef.current))
                  : setPassage(ecouleRef.current)}
              >
                🔥 Passer la braise ({braise.chezLOracle ? "oracle" : braise.detenteur!.nom}){attenteRestante > 0 ? ` · dans ${attenteRestante} s` : ""}
              </button>
            )}
            {braise && passage !== null && (
              <>
                <p>Touche sur la table le joueur qui reçoit la braise. Le minuteur est en pause.</p>
                {designe && (
                  <button
                    className="bouton bouton-principal bouton-large"
                    onClick={() => agir(() => partie.passerLaBraise(designe, passage))}
                  >
                    Donner la braise à {nomDuDesigne}
                  </button>
                )}
                <button className="bouton bouton-large" onClick={() => agir(() => partie.passerLaBraise("oracle", passage))}>
                  La donner à l'oracle
                </button>
                <button className="bouton bouton-discret bouton-large" onClick={() => setPassage(null)}>Annuler</button>
              </>
            )}
            <button
              className="bouton bouton-principal bouton-large"
              disabled={passage !== null}
              onClick={() => agir(() => partie.ouvrirVote(duree === null ? undefined : secondesRestantes.current))}
            >
              {partie.evenement?.remplaceLeVote?.bouton ?? "Passer au vote"}
            </button>
          </div>
        </section>
      );
    }

    // L'éliminé se désigne en touchant un siège (voir cliquerJoueur dans PartieVue), puis se confirme ici.
    case "vote":
      return (
        <section>
          <h2>Vote</h2>
          {/* Rappels du Loup hypnotiseur : affichés seulement maintenant, jamais pendant le débat. */}
          {partie.rappelsDuVote().map((rappel, index) => (
            <p key={index} className="aide">⚠️ {rappel}</p>
          ))}
          {/* Annonces du vote : le totem d'immunité utilisé juste avant, que tout le monde doit savoir. */}
          {partie.infosPubliques(["vote"]).map((texte, index) => (
            <p key={index} className="info-publique">{texte}</p>
          ))}
          <div className="panneau-pied">
            {designe ? (
              <button className="bouton bouton-principal bouton-large" onClick={() => agir(() => partie.voter(designe))}>
                Éliminer {nomDuDesigne}
              </button>
            ) : (
              <p>Touche sur la table le joueur éliminé par le village.</p>
            )}
            <button className="bouton bouton-discret bouton-large" onClick={() => agir(() => partie.voter(null))}>
              Personne n'est éliminé
            </button>
          </div>
        </section>
      );

    case "fin": {
      const basculeFin = basculeDeFin(finDuCadran(partie.vainqueur), partie.vivants().length);
      return (
        <section className="fin">
          {/* Le vainqueur en titre : c'est ce que l'oracle annonce à la table (texte écrit par victoire.ts).
              Fou, skinwalker : d'abord la fausse victoire, puis la vraie au même instant que la pancarte. */}
          <h2 className={basculeFin ? "avec-bascule" : undefined}
            style={basculeFin ? ({ "--revele": `${basculeFin.revele.toFixed(2)}s` } as CSSProperties) : undefined}>
            🏆 {basculeFin ? (
              <span className="vainqueur-bascule">
                <span className="faux">{basculeFin.faux}</span>
                <span className="vrai">{partie.vainqueur}</span>
              </span>
            ) : (partie.vainqueur ?? "Partie terminée")}
          </h2>
          <p>Partie terminée après {partie.tour} tour(s).</p>
          {/* Lore des reliques : le camp qui perd offre une relique à l'autre à la partie suivante. */}
          {campDeLaRelique(partie.vainqueur) && (
            <p className="aide">
              🏺 À la prochaine partie, offrez une relique {campDeLaRelique(partie.vainqueur) === "loups" ? "aux loups" : "au village"} :
              {" "}{campDeLaRelique(partie.vainqueur) === "loups" ? "le village a gagné" : "les loups ont gagné"}.
            </p>
          )}
          <div className="panneau-pied">
            <button className="bouton bouton-large" onClick={imprimerRecap}>Télécharger le récap (PDF)</button>
            <button className="bouton bouton-principal bouton-large" onClick={quitter}>Nouvelle partie</button>
          </div>
        </section>
      );
    }
  }
}

/**
 * À qui offrir une relique à la partie suivante, d'après le vainqueur : au camp qui a PERDU.
 * Le village gagne (y compris par le Bâtisseur) → les loups ; les loups gagnent → le village.
 * Les autres fins (Fou, Skinwalker, Aberration, amoureux, village désert) n'ont pas de camp perdant clair.
 * ATTENTION : on lit le DÉBUT du texte écrit par victoire.ts, comme finDuCadran().
 */
function campDeLaRelique(vainqueur: string | undefined): "village" | "loups" | undefined {
  if (vainqueur?.startsWith("Le village")) return "loups";
  if (vainqueur?.startsWith("Les loups")) return "village";
  return undefined;
}

/**
 * Le récap PDF de la partie : on passe par l'impression du navigateur (« Enregistrer au format PDF »).
 * POURQUOI pas une librairie qui fabrique le PDF (html2canvas + jsPDF) : elles redessinent la page
 * en image et ne savent pas rendre clip-path, backdrop-filter ni les dégradés coniques : le cadran,
 * la pancarte et la table perdraient leur aspect. L'impression, elle, utilise le vrai moteur du
 * navigateur ; la mise en page du récap est dans styles.css (section « Récap imprimable »).
 * ATTENTION : le nom du fichier PDF proposé par le navigateur est le titre de la page : on le
 * change le temps de l'impression. window.print() bloque jusqu'à la fermeture de la fenêtre.
 */
function imprimerRecap() {
  const titre = document.title;
  document.title = `Paqari - récap du ${new Date().toISOString().slice(0, 10)}`;
  window.print();
  document.title = titre;
}

/**
 * Pour le récap imprimé : l'en-tête (titre du jeu, date, durée), puis la table finale s'imprime
 * telle qu'elle est à l'écran, puis le journal complet, tour par tour.
 * Invisible à l'écran (classe « imprimer-seulement »).
 */
function RecapEntete({ partie }: { partie: Partie }) {
  return (
    <header className="imprimer-seulement recap-entete">
      <h1><span className="logo">☀️</span> Paqari</h1>
      <p>
        Récapitulatif de partie · {new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
        {" · "}{partie.joueurs.length} joueurs · {partie.tour} tour(s)
      </p>
    </header>
  );
}

function RecapJournal({ partie }: { partie: Partie }) {
  // CONCEPT : regrouper une liste par clé. Map garde l'ordre d'insertion : les tours sortent dans
  // l'ordre où ils ont été joués. Les entrées de la fin portent le numéro du dernier tour.
  const parTour = new Map<number, Entree[]>();
  for (const entree of partie.journal) {
    parTour.set(entree.tour, [...(parTour.get(entree.tour) ?? []), entree]);
  }
  return (
    <section className="imprimer-seulement recap-journal">
      <h2>Journal de l'oracle</h2>
      {[...parTour].map(([tour, entrees]) => (
        <section key={tour} className="recap-tour">
          <h3>Tour {tour}</h3>
          <ol>
            {entrees.map((entree, index) => (
              <li key={index} className={`entree entree-${entree.type}`} style={{ paddingLeft: `${(entree.profondeur ?? 0) * 1.2}rem` }}>
                {decrire(entree, partie)}
              </li>
            ))}
          </ol>
        </section>
      ))}
    </section>
  );
}

/**
 * Rapport de l'aube ou du vote : qui est mort, avec quelle carte, et pourquoi.
 * Puis le bouton qui passe à la suite (événement après l'aube, nuit après le vote).
 */
function RapportDesMorts({ partie, agir }: { partie: Partie; agir: (action: () => void) => void }) {
  const estLAube = partie.phase === "aube";

  // FLUX : partie.morts() relit le journal depuis le début de la phase et garde les lignes
  // "recu mort". Il n'y a pas de variable "morts de la nuit" à tenir à jour.
  const morts = partie.morts();

  const titre = estLAube ? "Rapport de la nuit" : "Résultat du vote";
  let libelleBouton = "La nuit tombe";
  if (estLAube) libelleBouton = partie.aBesoinDUnMaire() ? "Élire le maire" : "Événement du jour";
  // Larme d'Ixchel : pas d'élection, d'événement ni de vote ; le bouton enchaîne directement la nuit.
  if (estLAube && partie.jourEstSaute()) libelleBouton = "La nuit tombe (jour sauté)";

  /** Passe à la phase suivante. Les deux méthodes vérifient d'abord la victoire. */
  function passerALaSuite() {
    if (estLAube) {
      partie.suiteDeLAube();
    } else {
      partie.nuitSuivante();
    }
  }

  /** "dévoré par les loups" pour la cause "mordu" ; la cause brute si elle n'a pas de libellé. */
  function expliquerCause(cause: string | undefined): string {
    if (cause === undefined) {
      return "";
    }
    return CAUSES[cause] ?? cause;
  }

  return (
    <section>
      <h2>{titre}</h2>
      {morts.length === 0 ? (
        <p>Personne n'est mort.</p>
      ) : (
        <ul className="rapport">
          {/* CONCEPT : ({ joueur, cause }) déstructure chaque objet { joueur, cause } renvoyé par morts(). */}
          {morts.map(({ joueur, cause }) => (
            <li key={joueur.id}>
              {/* Victime du Skinwalker, ou Codex de Maní : sa carte n'est pas révélée. */}
              <strong>{joueur.nom}</strong> {cause === "skinwalker" || partie.relique.cacheLesMorts ? "(carte non révélée)" : `(${partie.titre(joueur.role)})`} — {expliquerCause(cause)}
            </li>
          ))}
        </ul>
      )}
      {/* Annonces publiques de la phase : la nuit au rapport de l'aube ; Ultimatum ou Coup double
          au résultat du vote. */}
      {partie.infosPubliques(estLAube ? ["nuit", "aube"] : ["resultat_vote"]).map((texte, index) => (
        <p key={index} className="info-publique">{texte}</p>
      ))}
      <div className="panneau-pied">
        {/* Coup double : l'oracle peut rouvrir le vote (le débat se fait de tête). */}
        {!estLAube && partie.peutRevoter && (
          <button className="bouton bouton-large" onClick={() => agir(() => partie.revoter())}>
            Voter quelqu'un d'autre (Chasse du puma)
          </button>
        )}
        <button className="bouton bouton-principal bouton-large" onClick={() => agir(passerALaSuite)}>
          {libelleBouton}
        </button>
      </div>
    </section>
  );
}

/* =====================================================================================
 *  5. Le minuteur du débat
 * ===================================================================================== */

/**
 * Compte à rebours, avec pause et ajout d'une minute.
 * @param minutes durée de départ (peut être fractionnaire : la suite du Sablier)
 * @param surChangement appelée avec le temps restant à chaque changement (Sablier)
 */
function Minuteur({ minutes, surChangement, surTic, pauseExterne = false }: {
  minutes: number;
  surChangement?: (secondes: number) => void;
  /** Appelée à chaque seconde RÉELLEMENT écoulée (pause et « +1 min » ne la faussent pas) : la braise sacrée. */
  surTic?: (secondesEcoulees: number) => void;
  /** Le parent met le décompte en pause (le temps de choisir qui reçoit la braise). */
  pauseExterne?: boolean;
}) {
  // Math.round : 125 / 60 * 60 peut donner 124,99999… en virgule flottante.
  const [secondesRestantes, setSecondesRestantes] = useState(Math.round(minutes * 60));
  const [enMarche, setEnMarche] = useState(true);
  // Secondes écoulées depuis le début, hors pauses. Une ref : elle ne doit pas redessiner l'écran.
  const ecoulees = useRef(0);
  // POURQUOI une ref vers surTic : l'intervalle est créé une fois ; sans elle, il appellerait la version du
  // rappel du PREMIER rendu (closure périmée), qui lit un état de la partie déjà dépassé.
  const dernierTic = useRef(surTic);
  dernierTic.current = surTic;

  const estTermine = secondesRestantes <= 0;

  // CONCEPT : un effet avec nettoyage.
  // FLUX :
  //   1. après le rendu, React exécute l'effet : on lance un intervalle qui retire une
  //      seconde toutes les 1000 ms ;
  //   2. la fonction RENVOYÉE par l'effet est le nettoyage : React l'appelle avant de
  //      relancer l'effet (quand une dépendance change) et quand le composant disparaît
  //      (on passe au vote). Sans elle, l'intervalle continuerait à tourner dans le vide,
  //      et chaque relance en ajouterait un de plus.
  // POURQUOI ces dépendances : [enMarche, estTermine], et PAS secondesRestantes. On veut
  // recréer l'intervalle seulement quand on met en pause / reprend, ou quand on atteint
  // zéro (pour l'arrêter). Avec secondesRestantes, l'intervalle serait détruit et recréé à
  // chaque seconde.
  // ATTENTION : "+1 min" à 00:00 fait repasser estTermine de true à false : l'effet est
  // relancé et le décompte reprend. C'est voulu.
  useEffect(() => {
    if (!enMarche || pauseExterne || estTermine) {
      return; // en pause ou terminé : pas d'intervalle, donc rien à nettoyer
    }

    // La forme fonction de setState lit la DERNIÈRE valeur à chaque tick. Si on écrivait
    // setSecondesRestantes(secondesRestantes - 1), l'intervalle lirait toujours la valeur
    // capturée au lancement de l'effet (closure) et le compteur resterait bloqué.
    const identifiantIntervalle = setInterval(() => {
      setSecondesRestantes(valeurPrecedente => Math.max(0, valeurPrecedente - 1));
      ecoulees.current += 1;
      dernierTic.current?.(ecoulees.current);
    }, 1000);

    return () => {
      clearInterval(identifiantIntervalle);
    };
  }, [enMarche, pauseExterne, estTermine]);

  // Au montage : le parent apprend que le compte repart de zéro (un second débat, une plaidoirie).
  useEffect(() => {
    dernierTic.current?.(0);
  }, []);

  // FLUX : le temps restant ne vit QUE dans ce composant. Pour que « Passer au vote » le lise,
  // on le remonte au parent par une fonction de rappel, après chaque changement.
  // ATTENTION : surChangement n'est pas dans les dépendances : le parent la recrée à chaque rendu,
  // et l'effet repartirait sans raison. Seul le temps compte.
  useEffect(() => {
    surChangement?.(secondesRestantes);
  }, [secondesRestantes]);

  // Affichage "mm:ss". padStart(2, "0") complète à gauche avec des zéros : "7" → "07".
  const minutesAffichees = String(Math.floor(secondesRestantes / 60)).padStart(2, "0");
  const secondesAffichees = String(secondesRestantes % 60).padStart(2, "0");

  const classes = secondesRestantes === 0 ? "minuteur minuteur-fini" : "minuteur";

  return (
    <div className={classes}>
      <span className="minuteur-temps">{minutesAffichees}:{secondesAffichees}</span>
      <div className="actions">
        <button className="bouton bouton-petit" onClick={() => setEnMarche(etait => !etait)}>
          {enMarche ? "Pause" : "Reprendre"}
        </button>
        <button className="bouton bouton-petit" onClick={() => setSecondesRestantes(valeur => Math.max(0, valeur - 60))}>
          −1 min
        </button>
        <button className="bouton bouton-petit" onClick={() => setSecondesRestantes(valeur => valeur + 60)}>
          +1 min
        </button>
      </div>
    </div>
  );
}

/* =====================================================================================
 *  6. Le journal de l'oracle
 * ===================================================================================== */

/**
 * Transforme une entrée du journal en phrase lisible.
 * Ex. { type: "bloque", joueur: "david", tag: "mordu", raison: "protégé cette nuit" }
 *   → "David bloque « mordu » : protégé cette nuit"
 */
function decrire(entree: Entree, partie: Partie): string {
  // Toutes les entrées ne concernent pas un joueur (ex. les changements de phase).
  let nom = "";
  if (entree.joueur) {
    nom = partie.joueur(entree.joueur).nom;
  }

  switch (entree.type) {
    case "recu": {
      const precisionCause = entree.cause ? ` (${entree.cause})` : "";
      return `${nom} reçoit « ${entree.tag} »${precisionCause}`;
    }

    case "bloque":
      return `${nom} bloque « ${entree.tag} » : ${entree.raison}`;

    case "consomme":
      return `${nom} consomme « ${entree.tag} » : ${entree.raison}`;

    case "transforme":
      return `${nom} transforme « ${entree.tag} » en « ${entree.en} »`;

    case "redirige": {
      // ATTENTION : le "!" suppose qu'une entrée "redirige" a toujours un champ `vers`.
      // C'est garanti par r.rediriger() dans recevoir.ts, qui est le seul à écrire ce type.
      const nomDestinataire = partie.joueur(entree.vers!).nom;
      return `« ${entree.tag} » redirigé de ${nom} vers ${nomDestinataire}`;
    }

    case "retire":
      return `« ${entree.tag} » retiré de ${nom}`;

    case "info": {
      // Info privée (un destinataire) : cadenas + nom. Info publique (aucun) : haut-parleur.
      let prefixe: string;
      if (nom) {
        prefixe = `🔒 pour ${nom} : `;
      } else {
        prefixe = "📢 ";
      }
      return `${prefixe}${entree.texte}`;
    }

    case "phase": {
      // Pour une entrée "phase", le texte contient le nom technique de la phase ("resultat_vote").
      const nomTechnique = entree.texte ?? "";
      const nomAffiche = PHASES[nomTechnique] ?? entree.texte;
      return `— ${nomAffiche} —`;
    }

    // "action", "passe", "evenement" : le moteur a déjà rédigé le texte.
    default:
      return entree.texte ?? entree.type;
  }
}

/** Le journal du tour en cours, repliable. */
function Journal({ partie }: { partie: Partie }) {
  // On n'affiche que le tour en cours (le journal complet garde toute la partie).
  // Les entrées de la phase "fin" sont gardées aussi : elles portent le numéro du tour où
  // la partie s'est terminée, mais on veut les voir sur l'écran de fin.
  const entreesAffichees = partie.journal.filter(entree => {
    const estDuTourEnCours = entree.tour === partie.tour;
    const estLaFin = entree.phase === "fin";
    return estDuTourEnCours || estLaFin;
  });

  return (
    <details className="journal" open>
      <summary>Journal de l'oracle (tour {partie.tour})</summary>
      <ol>
        {entreesAffichees.map((entree, index) => {
          // L'indentation reflète la profondeur de la chaîne de tags : une mort de chagrin
          // (profondeur 1) apparaît décalée sous la mort qui l'a causée (profondeur 0).
          const profondeur = entree.profondeur ?? 0;
          const style = { paddingLeft: `${profondeur * 1.2}rem` };

          // key={index} : le journal ne fait que grandir par la fin, les index existants
          // désignent donc toujours les mêmes entrées.
          return (
            <li key={index} className={`entree entree-${entree.type}`} style={style}>
              {decrire(entree, partie)}
            </li>
          );
        })}
      </ol>
    </details>
  );
}

/* =====================================================================================
 *  7. Ce que l'oracle doit montrer maintenant
 * ===================================================================================== */

/** Types d'entrée qui ouvrent un nouveau « moment » : ce qui suit leur appartient. */
const DEBUTS_DE_MOMENT = new Set(["action", "passe", "phase"]);

/**
 * Les infos PRIVÉES produites depuis la dernière action (ou le dernier changement de phase) :
 * la carte vue par la Voyante, les rôles des amoureux pour Cupidon, la possession du Loup-démon…
 *
 * POURQUOI : ces infos n'étaient lisibles que dans le journal. Le journal étant replié au
 * téléphone, l'oracle les aurait perdues ; elles s'affichent donc en tête du panneau, le temps
 * de les montrer au joueur, et disparaissent dès l'action suivante.
 * FLUX : rien n'est stocké. Le composant relit le journal à chaque rendu (même principe que
 * partie.morts() pour le rapport de l'aube) : c'est un état DÉRIVÉ, jamais désynchronisé.
 * POURQUOI seulement les privées : les publiques (Hurleur, flammes de la salamandre…) sont lues
 * à voix haute au rapport de l'aube ou au résultat du vote, déjà affichés.
 */
/**
 * « Ensuite : Salvateur, Loup-Garou, Conquistador (+2) » : les prochaines cartes de la nuit.
 * POURQUOI trois au plus : au téléphone, la ligne doit tenir sous le titre de la carte sans pousser les boutons.
 */
function SuiteDeLaNuit({ partie }: { partie: Partie }) {
  const suite = partie.aVenirCetteNuit().map(alias => partie.titre(alias));
  if (suite.length === 0) return <p className="aide suite-de-nuit">Dernière carte de la nuit.</p>;
  const enPlus = suite.length > 3 ? ` (+${suite.length - 3})` : "";
  return <p className="aide suite-de-nuit">Ensuite : {suite.slice(0, 3).join(", ")}{enPlus}</p>;
}

function DerniersResultats({ partie }: { partie: Partie }) {
  const journal = partie.journal;

  // L'index du dernier début de moment, en partant de la fin (-1 si aucun).
  // POURQUOI une boucle et pas journal.findLastIndex(...) : cette méthode date d'ES2023, et le
  // projet cible ES2022 (tsconfig). La boucle à rebours fait la même chose.
  let debut = journal.length - 1;
  while (debut >= 0 && !DEBUTS_DE_MOMENT.has(journal[debut].type)) debut--;

  //   journal.slice(debut + 1)  → les entrées écrites APRÈS ce début (nouveau tableau, journal intact)
  //   .filter(info privée)      → seulement celles qui ont un destinataire
  const infosPrivees = journal
    .slice(debut + 1)
    .filter(entree => entree.type === "info" && entree.joueur !== undefined);
  if (infosPrivees.length === 0) return null;

  // Le titre : l'action qui a produit ces infos (« Voyante : sonder → Bob »), sinon un titre générique.
  const origine = journal[debut];
  const titre = origine?.type === "action" ? origine.texte : "Nouvelles infos";

  // Un <div> et pas une <section> : styles.css étire la <section> principale du panneau pour
  // pousser ses boutons en bas ; cet encadré-ci ne doit pas s'étirer.
  return (
    <div className="derniers-resultats">
      <p className="aide">{titre}</p>
      {infosPrivees.map((entree, index) => (
        <p key={index} className="info-privee">{decrire(entree, partie)}</p>
      ))}
    </div>
  );
}

/**
 * Les annonces publiques faites AVANT la première nuit (le Masque de Hun Batz, le Copal d'Itzamná…) :
 * l'oracle doit les lire au village avant que la nuit 1 ne commence.
 *
 * FLUX : affichées tant qu'aucune carte n'a joué à la nuit 1 (aucune entrée « action » ou « passe »
 * au journal), puis elles disparaissent. Elles restent lisibles au rapport de l'aube, comme toute
 * annonce publique de la nuit.
 * POURQUOI relire infos et journal plutôt qu'un état : même principe que DerniersResultats, rien à
 * tenir à jour, donc rien qui puisse se désynchroniser.
 */
function AnnoncesDuDebut({ partie }: { partie: Partie }) {
  const uneCarteAJoue = partie.journal.some(entree => entree.type === "action" || entree.type === "passe");
  if (partie.tour !== 1 || partie.phase !== "nuit" || uneCarteAJoue) return null;

  const annonces = partie.infos
    .filter(info => info.pour === "tous" && info.tour === 1 && info.phase === "nuit")
    .map(info => info.texte);
  if (annonces.length === 0) return null;

  return (
    <div className="annonces-du-debut">
      <p className="aide">📢 À annoncer au village avant la nuit :</p>
      {annonces.map((texte, index) => <p key={index} className="info-publique">{texte}</p>)}
    </div>
  );
}

/**
 * Le joueur ouvert depuis la table : son nom, puis chacun de ses tags en toutes lettres.
 * Affiché en tête de la fiche de sa carte (FicheCarte, prop `joueur`).
 */
function BlocJoueur({ partie, joueur, corriger }: {
  partie: Partie;
  joueur: Joueur;
  /** Exécute une correction (par agir : elle est donc annulable), puis ferme la fiche. */
  corriger: (action: () => void, defait: string) => void;
}) {
  const estMaire = partie.aTag(joueur, "maire");
  const maireActuel = partie.joueursAvecTag("maire")[0];
  return (
    <div className="fiche-joueur">
      <div className="fiche-joueur-entete">
        <Visuel src={joueur.image} nom={joueur.nom} taille={48} />
        <h2>{joueur.nom}{!joueur.vivant && " ⚰️"}</h2>
      </div>
      {joueur.tags.length === 0 ? (
        <p className="aide">Aucun tag.</p>
      ) : (
        <ul className="fiche-joueur-tags">
          {joueur.tags.map(tag => {
            const { icone, texte } = decouperTag(tag.type);
            return (
              <li key={tag.type}>
                <span aria-hidden="true">{icone ?? "•"}</span> {texte}
                <span className="aide">{precisionDuTag(partie, joueur, tag.type)}</span>
              </li>
            );
          })}
        </ul>
      )}

      {/* Les corrections de l'oracle : hors des règles, sans effet en chaîne (voir Partie.retirerDuJeu).
          Après la fin de la partie, elles n'ont plus de sens. */}
      {partie.phase !== "fin" && (
        <div className="fiche-corrections">
          <h3>Corrections de l'oracle</h3>
          <p className="aide">Hors des règles, sans effet en chaîne. « ↶ Annuler » les défait.</p>
          <div className="actions">
            {joueur.vivant ? (
              <button className="bouton" onClick={() => corriger(() => partie.retirerDuJeu(joueur.id), `${joueur.nom} revient en jeu`)}>
                ⚰️ Retirer de la partie
              </button>
            ) : (
              <button className="bouton" onClick={() => corriger(() => partie.ramenerEnJeu(joueur.id), `${joueur.nom} est de nouveau hors jeu`)}>
                ✨ Ramener en jeu
              </button>
            )}
            {joueur.vivant && !estMaire && (
              <button className="bouton" onClick={() => corriger(() => partie.nommerMaire(joueur.id), `${joueur.nom} n'est plus maire${maireActuel ? `, l'écharpe revient à ${maireActuel.nom}` : ""}`)}>
                🎖️ Nommer maire
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Un complément pour les tags qui désignent d'autres joueurs (« de Hugo »), sinon "".
 * shortcut : seulement les liens (amoureux, Arlequin) ; à étendre si d'autres tags pointent vers quelqu'un.
 */
function precisionDuTag(partie: Partie, joueur: Joueur, type: string): string {
  if (type === "amoureux") {
    const noms = partie.partenairesDe(joueur).map(partenaire => partenaire.nom);
    return noms.length ? ` — de ${noms.join(", ")}` : "";
  }
  if (type === "lie") {
    const partenaire = partie.partenaireLie(joueur);
    return partenaire ? ` — avec ${partenaire.nom}` : "";
  }
  return "";
}
