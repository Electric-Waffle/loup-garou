/* =====================================================================================
 *  simulation.test.ts — des parties entières jouées au hasard par le vrai moteur
 * =====================================================================================
 *  Les tests de scenario.test.ts vérifient des situations précises, écrites à la main. Celui-ci
 *  fait l'inverse : il joue des parties complètes, avec des rôles, des choix et des imprévus tirés
 *  au hasard, et vérifie à chaque geste des RÈGLES qui doivent toujours tenir.
 *
 *  Déroulé d'une partie :
 *    1. composer la table (joueurs, loups, cartes, relique, options) avec le hasard de la partie ;
 *    2. jouer pas à pas : une décision en cours → un choix au hasard ; sinon, faire avancer la phase
 *       comme le ferait l'oracle (lever le jour, élire, valider l'événement, débattre, voter) ;
 *    3. parfois, un imprévu du meneur (Manip, options, Annuler, rechargement) ;
 *    4. contrôler les règles (invariants) à chaque pas, puis en fin de partie.
 *
 *  PATTERN : test par propriétés (on dit aussi « fuzzing »). On ne connaît pas le résultat attendu
 *  d'une partie au hasard, mais on sait ce qui ne doit JAMAIS arriver : deux maires, un vivant annoncé
 *  mort, une partie bloquée, une sauvegarde qui ne revient pas à l'identique…
 *  POURQUOI : 45 rôles, 30 événements, 17 reliques et les gestes de Manip font des millions de
 *  combinaisons. Aucun test écrit à la main ne les couvre ; le hasard en essaie beaucoup, à bas coût.
 *  ATTENTION : le hasard ne joue pas comme une table (pas de stratégie, votes sans logique). Ce test ne
 *  dit RIEN de l'équilibrage ; il ne cherche que des bugs.
 *
 *  Rejouer une partie qui échoue (le message d'échec donne son numéro) :
 *    PARTIE=17 npx tsx --test src/moteur/simulation.test.ts
 *  En lancer davantage (par défaut 50, à partir de la 1) :
 *    NB=500 DEBUT=1000 npx tsx --test src/moteur/simulation.test.ts
 * ===================================================================================== */

import assert from "node:assert/strict";
import { test } from "node:test";
import { composer, type Aleatoire } from "./distribution";
import { LISTE_EVENEMENTS } from "./evenements";
import * as manipulation from "./manipulation";
import { nbCibles, Partie, type OptionsReglables } from "./partie";
import { LISTE_RELIQUES, RELIQUES } from "./reliques";
import { LISTE_ROLES } from "./roles";

const TOURS_MAX = 40;          // au-delà, la partie est considérée comme sans fin
const PAS_MAX = 4000;          // garde-fou contre une boucle infinie
const PART_D_IMPREVUS = 0.03;  // à chaque pas, la chance qu'un imprévu du meneur arrive

/**
 * Un hasard REJOUABLE : la même graine donne toujours la même suite de nombres (algorithme mulberry32).
 * CONCEPT : un générateur pseudo-aléatoire est une fonction déterministe qui garde un état (`etat`, dans la
 * closure). Math.random a le même principe, mais sa graine est cachée : impossible de rejouer une partie.
 * POURQUOI rejouable : une anomalie trouvée au hasard ne sert à rien si on ne peut pas la reproduire.
 * RÉUTILISABLE : tel quel, dans n'importe quel projet qui a besoin d'un hasard reproductible en test.
 */
function hasardRejouable(graine: number): Aleatoire {
  let etat = graine;
  return () => {
    etat = (etat + 0x6d2b79f5) | 0;
    let t = Math.imul(etat ^ (etat >>> 15), 1 | etat);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Les outils de tirage d'une partie, tous branchés sur SON hasard. */
function tirages(hasard: Aleatoire) {
  return {
    hasard,
    unParmi: <T,>(liste: T[]): T => liste[Math.floor(hasard() * liste.length)],
    melanger: <T,>(liste: T[]): T[] => [...liste].sort(() => hasard() - 0.5),
    optionsAuHasard: (): OptionsReglables => ({
      cartesFantomes: hasard() < 0.3,
      totem: hasard() < 0.4,
      hybrides: hasard() < 0.5 ? "eveilles" : "freres",
      choixHybride: hasard() < 0.8,
      priseDOtage: hasard() < 0.8,
      evenementsDesactives: LISTE_EVENEMENTS.filter(() => hasard() < 0.1).map(e => e.alias)
    })
  };
}
type Tirages = ReturnType<typeof tirages>;

/** Étape 1 : une table au hasard. Renvoie la partie, et une description pour les messages d'échec. */
function nouvellePartie(t: Tirages): { partie: Partie; description: string } {
  const nbJoueurs = 5 + Math.floor(t.hasard() * 10);
  const nbLoups = Math.max(1, Math.round(nbJoueurs / 4) + (t.hasard() < 0.3 ? 1 : 0) - (t.hasard() < 0.2 ? 1 : 0));
  const relique = t.hasard() < 0.5 ? t.unParmi(LISTE_RELIQUES).alias : undefined;
  // Comme Préparer : les loups imposés par la relique (Bâton d'or) sont toujours activés et distribués.
  const loupsImposes = (relique && RELIQUES[relique].loupsImposes) || [];
  const actives = [...new Set([...LISTE_ROLES.filter(() => t.hasard() < 0.45).map(r => r.alias), "loup", "villageois", ...loupsImposes])];
  const cartes = composer(nbJoueurs, nbLoups, actives, t.hasard, loupsImposes);
  const partie = new Partie(
    cartes.map((role, i) => ({ id: `j${i}`, nom: `J${i}`, image: "", role })),
    { aleatoire: t.hasard, cartesActives: actives, relique, ...t.optionsAuHasard() }
  );
  return { partie, description: `${nbJoueurs} joueurs : ${cartes.join(" ")}${relique ? ` ; relique ${relique}` : ""}` };
}

/**
 * Étape 2a : la décision en cours. Un choix au hasard, avec des cibles au hasard parmi celles que l'écran
 * proposerait (ciblesPossibles, comme PartieVue). Si aucun choix n'aboutit, on passe, comme l'oracle.
 * @throws si même « passer » est refusé : la partie est bloquée.
 */
function jouerLaDecision(partie: Partie, t: Tirages): void {
  const courante = partie.decisionCourante()!;
  for (const choix of t.melanger(courante.decision.choix)) {
    const combien = nbCibles(choix.cible);
    let cibles: string[] = [];
    // Cibles imposées (Clair de lune) : le moteur les met lui-même.
    if (!choix.cibles && combien > 0) {
      const possibles = t.melanger(partie.ciblesPossibles(choix.cible, courante.moi, courante.porteurs));
      if (possibles.length < combien) continue;
      cibles = possibles.slice(0, combien).map(joueur => joueur.id);
    }
    try {
      partie.jouer({ id: choix.id, cibles });
      return;
    } catch {
      // Refusé par une règle (ex. deux cibles incompatibles) : l'oracle essaierait un autre choix.
    }
  }
  partie.passer();
}

/**
 * Le débat, seconde par seconde : la braise sacrée passe de main en main au hasard, et peut exploser.
 * FLUX : le moteur n'a pas d'horloge ; comme le Minuteur de PartieVue, on lui donne le temps écoulé.
 */
function debattre(partie: Partie, t: Tirages): void {
  const duree = (partie.dureeDuDebat(3) ?? 3) * 60;
  for (let ecoule = 1; ecoule <= duree; ecoule++) {
    if (partie.braiseDoitExploser(ecoule)) {
      partie.exploserLaBraise(ecoule);
      return;
    }
    const braise = partie.braise();
    if (braise && ecoule - braise.depuis >= 10 && t.hasard() < 0.08) {
      const receveurs = partie.vivants().filter(joueur => joueur.id !== braise.detenteur?.id);
      partie.passerLaBraise(braise.chezLOracle ? undefined : t.hasard() < 0.05 ? "oracle" : t.unParmi(receveurs).id, ecoule);
      if (partie.phase !== "debat") return; // explosée au passage
    }
  }
  partie.ouvrirVote(0);
}

/** Un vote au hasard, vote blanc compris. Les sièges protégés (asile, garde, totem…) sont refusés : on essaie le suivant. */
function voter(partie: Partie, t: Tirages): void {
  if (partie.voteImpossible() !== undefined) return partie.voter(null);
  const candidats: (string | null)[] = [...t.melanger(partie.vivants()).map(joueur => joueur.id), null];
  if (t.hasard() < 0.15) candidats.unshift(null);
  for (const candidat of candidats) {
    try {
      return partie.voter(candidat);
    } catch {
      // Siège protégé : au suivant.
    }
  }
  throw new Error("aucun vote possible, même blanc");
}

/** Étape 2b : pas de décision en cours, l'oracle fait avancer la phase. */
function avancer(partie: Partie, t: Tirages): void {
  switch (partie.phase) {
    case "nuit": return partie.leverLeJour();
    case "aube": return partie.suiteDeLAube();
    case "election": return partie.elire(t.unParmi(partie.vivants()).id);
    case "evenement":
      if (!partie.evenementApplique) {
        if (t.hasard() < 0.15) {
          try { partie.autreEvenement(); } catch { /* événement imposé : il reste */ }
        }
        return partie.appliquerEvenement();
      }
      return partie.jourEstSaute() ? partie.nuitSuivante() : partie.ouvrirDebat();
    case "debat": return debattre(partie, t);
    case "vote": return voter(partie, t);
    case "resultat_vote": return partie.peutRevoter && t.hasard() < 0.3 ? partie.revoter() : partie.nuitSuivante();
  }
}

/**
 * Étape 3 : un imprévu du meneur. Renvoie la partie à suivre : une copie pour « Annuler », une partie
 * restaurée pour un rechargement, sinon la même.
 * POURQUOI la victoire est vérifiée ensuite : c'est ce que fait App après chaque geste de Manip et chaque option.
 */
function imprevu(partie: Partie, t: Tirages): { partie: Partie; nom: string } {
  const r = t.hasard();
  const joueur = t.unParmi(partie.joueurs);
  let suite = partie;
  let nom: string;
  if (r < 0.15) { manipulation.sortirDuJeu(partie, joueur.id); nom = "sortir"; }
  else if (r < 0.25) { manipulation.tuer(partie, joueur.id); nom = "tuer"; }
  else if (r < 0.35) { if (!joueur.vivant) manipulation.ramener(partie, joueur.id); nom = "ramener"; }
  else if (r < 0.42) { manipulation.changerCarte(partie, joueur.id, t.unParmi(LISTE_ROLES).alias); nom = "changer de carte"; }
  else if (r < 0.48) {
    // Deux joueurs différents : Manip ne propose pas d'échanger un joueur avec lui-même.
    manipulation.echangerPlaces(partie, joueur.id, t.unParmi(partie.joueurs.filter(autre => autre !== joueur)).id);
    nom = "échanger des places";
  }
  else if (r < 0.62) { partie.reglerOptions(t.optionsAuHasard()); nom = "options"; }
  else if (r < 0.8) { suite = partie.copie(); nom = "annuler"; }
  else { suite = Partie.restaurer(JSON.parse(JSON.stringify(partie.sauvegarde())), { joueurs: {}, apparence: {} }); nom = "recharger"; }
  suite.verifierApresCorrection();
  return { partie: suite, nom };
}

/** Étape 4 : les règles qui tiennent à chaque pas. Renvoie la liste des manquements (vide si tout va bien). */
function invariantsDuPas(partie: Partie): string[] {
  const manquements: string[] = [];
  const morts = partie.morts().map(mort => mort.joueur);
  if (new Set(morts.map(j => j.id)).size !== morts.length) manquements.push("un mort annoncé deux fois");
  if (morts.some(joueur => joueur.vivant)) manquements.push("un vivant annoncé mort");
  if (partie.joueursAvecTag("maire").length > 1) manquements.push("deux maires");
  // Une carte de nuit jouée par un mort. Exceptions : les décisions de mort (tir du Chasseur…), urgentes,
  // et les événements (le maire désigne).
  const courante = partie.decisionCourante();
  if (courante && !courante.urgente && !courante.evenement && courante.porteurs.some(joueur => !joueur.vivant)) {
    manquements.push(`${courante.alias} jouée par un mort`);
  }
  return manquements;
}

/** Les règles de fin de partie. */
function invariantsDeFin(partie: Partie): string[] {
  const manquements: string[] = [];
  const casse = /undefined|NaN|\[object/;
  for (const entree of partie.journal) if (casse.test(entree.texte ?? "")) manquements.push(`journal mal écrit : « ${entree.texte} »`);
  if (partie.phase === "fin") {
    const loups = partie.vraisLoupsVivants().length;
    if (partie.vainqueur === "Le village" && loups > 0) manquements.push(`village vainqueur avec ${loups} loup(s) vivant(s)`);
    const hybrideLoupVivant = partie.joueurs.some(joueur => joueur.vivant && partie.estHybrideDesLoups(joueur));
    if (partie.vainqueur === "Les loups-garous" && loups === 0 && !hybrideLoupVivant) manquements.push("loups vainqueurs sans loup vivant");
  }
  // Une partie rechargée doit être exactement celle qu'on a quittée.
  const avant = JSON.stringify(partie.sauvegarde());
  const apres = JSON.stringify(Partie.restaurer(JSON.parse(avant), { joueurs: {}, apparence: {} }).sauvegarde());
  if (apres !== avant) manquements.push("sauvegarde → restauration → sauvegarde diffère");
  return manquements;
}

/** Joue la partie numéro `numero` jusqu'au bout. Renvoie ses manquements, préfixés pour être retrouvés. */
function jouerUnePartie(numero: number): string[] {
  // POURQUOI multiplier par un nombre premier : des graines voisines (1, 2, 3…) donnent des débuts de suite
  // trop proches avec certains générateurs ; écartées, les parties sont plus variées.
  const t = tirages(hasardRejouable(numero * 7919));
  let { partie, description } = nouvellePartie(t);
  const imprevus: string[] = [];
  const manquements: string[] = [];
  const noter = (texte: string) => manquements.push(`partie ${numero} (${description}), tour ${partie.tour}, ${partie.phase} : ${texte} [imprévus : ${imprevus.join(", ") || "aucun"}]`);

  for (let pas = 0; partie.phase !== "fin"; pas++) {
    if (pas > PAS_MAX || partie.tour > TOURS_MAX) {
      noter(`pas finie après ${partie.tour} tours`);
      break;
    }
    try {
      if (t.hasard() < PART_D_IMPREVUS) {
        const suite = imprevu(partie, t);
        partie = suite.partie;
        imprevus.push(suite.nom);
        if (partie.phase === "fin") break;
      }
      if (partie.decisionCourante()) jouerLaDecision(partie, t);
      else avancer(partie, t);
    } catch (e) {
      noter(`exception : ${(e as Error).message}`);
      break;
    }
    for (const manquement of invariantsDuPas(partie)) noter(manquement);
  }
  for (const manquement of invariantsDeFin(partie)) noter(manquement);
  return manquements;
}

// Lecture des variables d'environnement : rejouer UNE partie, ou en lancer plus.
const seule = process.env.PARTIE ? Number(process.env.PARTIE) : undefined;
const debut = seule ?? Number(process.env.DEBUT ?? 1);
const nombre = seule !== undefined ? 1 : Number(process.env.NB ?? 50);

test(`Simulation : ${nombre} partie(s) au hasard, à partir de la ${debut}, se terminent sans manquement`, () => {
  // CONCEPT : Array.from({ length }, fabrique) crée un tableau en appelant la fabrique pour chaque index ;
  // flatMap aplatit les listes de manquements de chaque partie en une seule liste.
  const manquements = Array.from({ length: nombre }, (_, i) => debut + i).flatMap(jouerUnePartie);
  // Un seul assert pour tout : on voit TOUS les manquements d'un coup, pas seulement le premier.
  assert.deepEqual(manquements, []);
});
