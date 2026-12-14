import type { Partie } from "./partie";
import type { Joueur } from "./types";
import { donnerTag } from "./recevoir";

/**
 * LA BRAISE SACRÉE (patate chaude) : un joueur la tient, la passe, et elle finit par exploser.
 *
 * Deux façons d'exploser, toutes deux SECRÈTES (seul le moteur les connaît, l'interface ne les lit jamais) :
 *   - au Nᵉ passage, N tiré entre 4 et 15 ;
 *   - après un temps T de débat, tiré entre 3 et 8 minutes.
 * Celui qui tient la braise quand elle explose meurt comme s'il avait été voté, le débat s'arrête, le vote
 * saute : on passe directement à la nuit (Partie.conclureUnJeuDuVote).
 *
 * L'ORACLE peut la recevoir (n'importe quel joueur peut la lui passer). Il ne la passe qu'au MAIRE, ou à un
 * joueur vivant au hasard s'il n'y a pas de maire. Si elle lui explose entre les mains, il « meurt » : personne
 * n'est éliminé, mais c'est l'APOCALYPSE (Partie.perdreLesPouvoirs). Elle ne se déclenche que par la mort de l'oracle.
 *
 * FLUX : l'événement tire N et T et désigne le premier porteur (distribuerLaBraise). Pendant le débat,
 * l'interface donne le temps de débat écoulé au moteur : à chaque seconde (patateExplose), et quand l'oracle
 * passe la braise (passerLaBraise). Le moteur n'a pas d'horloge : le temps lui est PASSÉ en paramètre.
 * CONCEPT : le temps écoulé est celui du minuteur du débat, qui s'arrête pendant que l'oracle choisit le
 * receveur. Les deux horloges sont donc les mêmes, et le choix du receveur ne coûte aucun temps à personne.
 *
 * Règle de sécurité : qui garde la braise PLUS de 20 secondes avant de la passer ne risque pas l'explosion
 * « au Nᵉ passage ». Si elle devait exploser à ce passage, N est retiré entre ce passage + 1 et 20. Au 20ᵉ
 * passage, elle explose quoi qu'il arrive (PLAFOND), pour qu'une partie ne s'éternise pas.
 * ATTENTION : l'explosion « au Nᵉ passage » touche celui qui PASSE, pas celui qui reçoit : elle éclate
 * dans ses mains quand il essaie de s'en défaire. C'est ce qui rend l'attente de 20 s protectrice.
 * ATTENTION : si l'or paie la mort, la braise n'a pas explosé « pour de bon » : N et T sont retirés, et le
 * même joueur la garde.
 */
/** L'oracle, dans le champ `detenteur` : ce n'est pas un joueur de la table. */
export const ORACLE = "oracle";
export const PASSES_MIN = 4;
export const PASSES_MAX = 15;
export const PLAFOND = 20;                     // explosion absolue au 20ᵉ passage
export const ATTENTE_DE_SECURITE = 20;         // secondes de garde au-delà desquelles le passage est sûr
export const ATTENTE_AVANT_DE_PASSER = 10;     // secondes avant lesquelles l'oracle ne peut pas la passer
/** Le début de l'annonce d'une explosion entre les mains d'un joueur : Annuler la reconnaît au journal. */
export const ANNONCE_EXPLOSION = "La braise sacrée explose";
const TEMPS_MIN = 3 * 60;
const TEMPS_MAX = 8 * 60;

interface EtatBraise {
  detenteur: string;       // id d'un joueur, ou ORACLE
  passes: number;          // passages déjà effectués
  cible: number;           // explose au passage numéro `cible`
  tempsExplosion: number;  // explose quand le débat a duré autant de secondes
  depuis: number;          // temps de débat (en secondes) où le porteur actuel l'a reçue
}

const etatDe = (partie: Partie): EtatBraise | undefined => partie.etatDuJour.braise;

/** Entier tiré entre min et max INCLUS, avec le hasard de la partie (injectable dans les tests). */
function entierEntre(partie: Partie, min: number, max: number): number {
  return min + Math.floor(partie.aleatoire() * (max - min + 1));
}

/** À la validation de l'événement : tire N et T, désigne le premier porteur. Renvoie son id. */
export function distribuerLaBraise(partie: Partie): string | undefined {
  const premier = partie.auHasard(partie.vivants());
  if (!premier) return undefined;
  partie.etatDuJour.braise = {
    detenteur: premier.id,
    passes: 0,
    cible: entierEntre(partie, PASSES_MIN, PASSES_MAX),
    tempsExplosion: entierEntre(partie, TEMPS_MIN, TEMPS_MAX),
    depuis: 0
  } satisfies EtatBraise;
  return premier.id;
}

/** Le porteur et le moment où il l'a reçue. Jamais N ni T : l'interface n'a pas à les connaître. */
export function porteurDeLaBraise(partie: Partie): { detenteur: string; depuis: number } | undefined {
  const etat = etatDe(partie);
  return etat ? { detenteur: etat.detenteur, depuis: etat.depuis } : undefined;
}

/** Le temps d'explosion est-il atteint ? Appelé à chaque seconde du débat. */
export function braiseExplosee(partie: Partie, ecoule: number): boolean {
  const etat = etatDe(partie);
  return !!etat && ecoule >= etat.tempsExplosion;
}

/** La braise éclate entre les mains de son porteur. Renvoie false si l'or a payé et que le jeu continue. */
export function exploserLaBraise(partie: Partie, ecoule: number): boolean {
  const etat = etatDe(partie)!;
  // Chez l'oracle : il « meurt », personne n'est éliminé, et c'est l'apocalypse.
  if (etat.detenteur === ORACLE) {
    partie.conclureUnJeuDuVote(undefined, {
      annonce: `${ANNONCE_EXPLOSION} entre les mains de l'oracle : c'est lui qui « meurt », personne n'est éliminé.`,
      retour: "debat"
    });
    partie.perdreLesPouvoirs();
    return true;
  }
  const porteur = partie.joueur(etat.detenteur);
  const conclu = partie.conclureUnJeuDuVote(porteur, {
    annonce: `${ANNONCE_EXPLOSION} entre les mains de ${porteur.nom} !`,
    retour: "debat"
  });
  if (!conclu) {
    // Mort payée : la braise est « rechargée », et le porteur la garde.
    rechargerLaBraise(partie, ecoule);
  }
  return conclu;
}

/**
 * Recharge la braise : un nouveau passage d'explosion et un nouveau temps, entre 1 et 3 minutes plus tard, tous
 * deux secrets. Le porteur la garde, et son attente repart de zéro.
 * RÉUTILISABLE : la mort payée (l'or) et la relance par l'oracle (Partie.relancerLaBraise) passent par ici.
 */
export function rechargerLaBraise(partie: Partie, ecoule: number): void {
  const etat = etatDe(partie);
  if (!etat) return;
  etat.cible = entierEntre(partie, Math.min(etat.passes + 1, PLAFOND), PLAFOND);
  etat.tempsExplosion = ecoule + entierEntre(partie, 60, 180);
  etat.depuis = ecoule;
}

/** L'oracle passe la braise à `versId`, après `ecoule` secondes de débat. */
export function passerLaBraise(partie: Partie, versId: string | undefined, ecoule: number): void {
  const etat = etatDe(partie);
  if (!etat) throw new Error("Aucune braise en jeu.");
  if (partie.phase !== "debat") throw new Error("La braise ne se passe que pendant le débat.");

  // Qui la reçoit. undefined = l'oracle.
  let cible: Joueur | undefined;
  if (etat.detenteur === ORACLE) {
    // L'oracle ne choisit pas : le maire, sinon un joueur vivant au hasard.
    cible = partie.joueursAvecTag("maire")[0] ?? partie.auHasard(partie.vivants());
    if (!cible) throw new Error("Personne à qui passer la braise.");
  } else if (versId !== ORACLE) {
    cible = partie.joueur(versId ?? "");
    if (!cible.vivant || cible.id === etat.detenteur) throw new Error("La braise doit aller à un autre joueur vivant.");
  }
  const nomDuReceveur = cible ? cible.nom : "l'oracle";
  const nomDuPorteur = etat.detenteur === ORACLE ? "l'oracle" : partie.joueur(etat.detenteur).nom;

  const passage = etat.passes + 1;
  const garde = ecoule - etat.depuis;
  // Explosion à CE passage : au plafond, quoi qu'il arrive ; sinon au passage prévu, si le porteur n'a pas attendu.
  const explose = passage >= PLAFOND || (passage === etat.cible && garde <= ATTENTE_DE_SECURITE);
  if (explose) {
    exploserLaBraise(partie, ecoule);
    return;
  }
  // Porteur qui a attendu : l'explosion prévue est repoussée, le passage a lieu.
  if (passage === etat.cible) etat.cible = entierEntre(partie, passage + 1, PLAFOND);

  // Le tag suit la braise ; l'oracle n'est pas un joueur, il n'en porte pas.
  if (etat.detenteur !== ORACLE) partie.retirerTag(partie.joueur(etat.detenteur), "braise", 0);
  etat.detenteur = cible ? cible.id : ORACLE;
  etat.passes = passage;
  etat.depuis = ecoule;
  partie.log({ type: "action", source: "braise", texte: `La braise passe de ${nomDuPorteur} à ${nomDuReceveur}.` });
  // Le tag passe par donnerTag comme tous les autres (journal, règles de réception).
  if (cible) donnerTag(partie, cible, "braise", { source: "braise", expire: "aube" });
}

/**
 * Correction de l'oracle (page Manip) : la braise est chez `versId`, sans que ce soit un passage.
 * POURQUOI ici et pas en déplaçant le tag « braise » : le moteur suit le porteur dans etatDuJour.braise, pas dans
 * le tag (qui n'est que l'affichage). Déplacer le tag seul faisait exploser la braise chez l'ANCIEN porteur.
 * ATTENTION : ni le nombre de passages ni l'heure de réception ne changent : on corrige la table, sans donner au
 * nouveau porteur une garde de 20 s qu'il n'a pas faite, ni compter un passage qui n'a pas eu lieu.
 */
export function deplacerLaBraise(partie: Partie, versId: string): void {
  const etat = etatDe(partie);
  if (!etat) throw new Error("Aucune braise en jeu aujourd'hui.");
  const cible = partie.joueur(versId);
  if (!cible.vivant) throw new Error(`${cible.nom} est mort : il ne peut pas tenir la braise.`);
  if (etat.detenteur !== ORACLE) partie.retirerTag(partie.joueur(etat.detenteur), "braise", 0);
  etat.detenteur = cible.id;
  partie.log({ type: "action", source: "oracle", joueur: cible.id, texte: `✋ L'oracle donne la braise à ${cible.nom}.` });
  donnerTag(partie, cible, "braise", { source: "braise", expire: "aube" });
}

/**
 * Correction de l'oracle : le porteur quitte la partie (Manip → Sortir, ou Tuer), la braise revient à l'oracle.
 * POURQUOI l'oracle et pas le voisin : c'est la règle déjà écrite pour lui. Au passage suivant, il la donne au
 * maire (ou à un vivant au hasard), sans choisir. Laissée chez un absent, elle exploserait sans tuer personne et
 * ferait sauter le vote.
 * ATTENTION : comme deplacerLaBraise, aucun passage n'est compté et l'heure de réception ne change pas.
 */
export function confierLaBraiseALOracle(partie: Partie): void {
  const etat = etatDe(partie);
  if (!etat || etat.detenteur === ORACLE) return;
  const ancien = partie.joueur(etat.detenteur);
  partie.retirerTag(ancien, "braise", 0);
  etat.detenteur = ORACLE;
  partie.log({ type: "action", source: "oracle", joueur: ancien.id, texte: `✋ ${ancien.nom} n'est plus là : la braise revient à l'oracle.` });
}

/** Ce joueur tient-il la braise du jour ? */
export function tientLaBraise(partie: Partie, id: string): boolean {
  return etatDe(partie)?.detenteur === id;
}
