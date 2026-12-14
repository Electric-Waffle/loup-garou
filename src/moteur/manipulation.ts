/* =====================================================================================
 *  manipulation.ts — les corrections manuelles de la page « Manip »
 * =====================================================================================
 *
 *  Rôle : changer la carte d'un joueur, lui donner ou retirer des tags, le tuer, le sortir du jeu, le
 *  ramener. Appelé par ui/Manipulation.tsx. Pour sortir, ramener et nommer maire, les gestes de la fiche
 *  d'un joueur existaient déjà dans Partie : on les réutilise ici, avec ce qui leur manquait.
 *
 *  PATTERN : des fonctions qui prennent la partie en paramètre, à côté du moteur et non dans Partie.
 *  POURQUOI : ce ne sont pas des règles du jeu mais des corrections. Les tenir à part évite qu'une règle
 *  vienne un jour les appeler par accident.
 *  ATTENTION : sauf tuer(), ces fonctions CONTOURNENT les règles (protections, chagrin, or…) : c'est leur
 *  but. Chacune écrit une ligne « ✋ » au journal. Aucune ne vérifie la victoire : le moteur le fera à la
 *  prochaine transition.
 * ===================================================================================== */

import { appliquerResultat } from "./donner";
import type { Partie } from "./partie";
import { donnerTag } from "./recevoir";
import { ROLES } from "./roles";
import type { Issue, Meta } from "./types";

/** Les tags qui désignent aussi un SECOND joueur : la question que la page pose pour le choisir. */
export const TAGS_A_DEUX: Record<string, string> = {
  amoureux: "De qui est-il amoureux ? Les deux le seront l'un de l'autre.",
  lie: "Avec qui l'Arlequin l'a-t-il lié ? Le lien vaut dans les deux sens.",
  silence: "Quel loup l'a réduit au silence ?",
  dirige: "Vers quel joueur est-il dirigé (il votera comme lui) ?"
};

/**
 * Les tags qu'on ne pose pas à la main : la mort (boutons à part), ceux qui ont besoin d'informations que
 * seule leur carte connaît (la carte volée du Skinwalker, la garde et l'otage du Conquistador).
 */
export const TAGS_NON_MANUELS = ["mort", "imite", "garde", "otage"];

/**
 * Combien de temps dure un tag posé à la main : comme quand une carte le donne. Absent d'ici = permanent.
 * ATTENTION : ces durées sont aussi écrites dans les rôles et événements qui donnent ces tags. Sans elles,
 * un « enchanté » posé à la main resterait pour toute la partie.
 */
const DUREES: Record<string, Meta["expire"]> = {
  protege: "aube",
  enchante: "aube",
  fete: "aube",
  lie: "aube",
  soupcon: "aube",
  sauf_conduit: "aube",
  votant: "aube",
  immunise: "aube",
  braise: "aube",
  eclaire: "aube",
  silence: "aube_suivante",
  dirige: "aube_suivante",
  blesse: "aube_suivante",
  muet: "aube_suivante",
  ignifuge: "aube_suivante"
};

function noter(partie: Partie, id: string, texte: string): void {
  partie.log({ type: "action", source: "oracle", joueur: id, texte: `✋ ${texte}` });
}

/**
 * Retire les décisions urgentes que ce joueur devait prendre AU TITRE DE SA CARTE (tir du Chasseur, choix du
 * Rat). POURQUOI : après un changement de carte ou un départ, decisionCourante() appellerait encore son
 * ancienne carte. Les décisions qui ne sont pas des rôles (totem, jeux, relique) restent.
 */
function oublierSesDecisions(partie: Partie, id: string): void {
  partie.attente = partie.attente.filter(a => a.joueur !== id || ROLES[a.alias] === undefined);
}

/** Donne une carte à un joueur (la même pour la « remettre à neuf »), avec une mémoire neuve et ce qu'elle possède au départ. */
export function changerCarte(partie: Partie, id: string, alias: string): void {
  const joueur = partie.joueur(id);
  const role = partie.role(alias); // lève une erreur si l'alias est inconnu, avant toute modification
  const ancien = partie.titre(joueur.role);
  oublierSesDecisions(partie, id);
  const meme = joueur.role === alias;
  joueur.role = alias;
  joueur.memoire = role.init?.() ?? {};
  noter(partie, id, meme
    ? `La carte de ${joueur.nom} (${ancien}) est remise à neuf.`
    : `${joueur.nom} change de carte : ${ancien} → ${partie.titre(alias)}.`);
  // Comme au lancement de la partie : l'or du Marchand, par exemple.
  appliquerResultat(partie, role.debut?.(partie, joueur), alias);
}

/** Pose un tag sur un seul joueur, en remplaçant un éventuel tag du même type. */
function poser(partie: Partie, id: string, type: string, meta: Meta): void {
  const joueur = partie.joueur(id);
  joueur.tags = joueur.tags.filter(t => t.type !== type);
  joueur.tags.push({ type, tour: partie.tour, expire: DUREES[type], ...meta });
}

/**
 * Donne un tag SANS passer par les règles de réception : un joueur protégé peut être mordu à la main.
 * @param autreId le second joueur, pour les tags de TAGS_A_DEUX
 */
export function ajouterTag(partie: Partie, id: string, type: string, autreId?: string): void {
  if (TAGS_NON_MANUELS.includes(type)) throw new Error(`« ${type} » ne se pose pas à la main.`);
  if (TAGS_A_DEUX[type] && (!autreId || autreId === id)) throw new Error("Choisissez un autre joueur.");
  if (type === "maire") {
    partie.nommerMaire(id); // le geste de la fiche : un seul maire, et vivant
    return;
  }
  const joueur = partie.joueur(id);
  const autre = autreId ? partie.joueur(autreId) : undefined;

  if (type === "amoureux" && autre) {
    // Le réseau d'amoureux s'allonge : on ajoute le partenaire à ceux que chacun a déjà (voir recevoir.ts).
    for (const [a, b] of [[joueur.id, autre.id], [autre.id, joueur.id]]) {
      const deja = partie.partenairesDe(partie.joueur(a)).map(p => p.id);
      poser(partie, a, type, { partenaires: [...new Set([...deja, b])] });
    }
  } else if (type === "lie" && autre) {
    poser(partie, joueur.id, type, { partenaire: autre.id });
    poser(partie, autre.id, type, { partenaire: joueur.id });
  } else {
    // « protege » au nom du Salvateur : c'est ce que regardent les loups qui lient ou sondent.
    const meta: Meta = type === "protege" ? { source: "salvateur" } : autre ? { par: autre.id } : {};
    poser(partie, joueur.id, type, meta);
  }
  noter(partie, id, `${joueur.nom} reçoit « ${type} »${autre ? ` (avec ${autre.nom})` : ""}.`);
}

export function retirerTag(partie: Partie, id: string, type: string): void {
  const joueur = partie.joueur(id);
  joueur.tags = joueur.tags.filter(t => t.type !== type);
  noter(partie, id, `${joueur.nom} perd « ${type} ».`);
}

/** Retire tous les tags, sauf « mort » : ramener un joueur est un geste à part. */
export function retirerTousLesTags(partie: Partie, id: string): void {
  const joueur = partie.joueur(id);
  joueur.tags = joueur.tags.filter(t => t.type === "mort");
  noter(partie, id, `${joueur.nom} : tous les tags sont retirés.`);
}

/**
 * Tue AVEC les règles, comme une carte : le chagrin, l'or, le tir du Chasseur, les protections s'appliquent.
 * Renvoie l'issue : « bloque » si une règle a sauvé le joueur.
 */
export function tuer(partie: Partie, id: string): Issue {
  noter(partie, id, `L'oracle tue ${partie.joueur(id).nom}.`);
  return donnerTag(partie, partie.joueur(id), "mort", { source: "oracle", cause: "oracle" });
}

/** Sort un joueur du jeu SANS aucune conséquence : le geste de la fiche, plus l'oubli de ses décisions. */
export function sortirDuJeu(partie: Partie, id: string): void {
  oublierSesDecisions(partie, id);
  partie.retirerDuJeu(id);
}

/** Ramène un joueur, même mort selon les règles (son tag « mort » est retiré). */
export function ramener(partie: Partie, id: string): void {
  partie.ramenerEnJeu(id);
  const joueur = partie.joueur(id);
  joueur.tags = joueur.tags.filter(t => t.type !== "mort");
}
