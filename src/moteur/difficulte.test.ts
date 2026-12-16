/* =====================================================================================
 *  difficulte.test.ts — les notes sont complètes, et chaque mélange tiré respecte son niveau
 * =====================================================================================
 *
 *  1. Complétude : chaque carte, relique et événement du jeu a sa note. Une nouvelle carte oubliée fait
 *     échouer npm test, au lieu de sortir en silence avec la note 10.
 *  2. Propriétés des mélanges, sur des centaines de tirages à graine, pour chaque niveau et chaque taille
 *     de table : tout est sous le seuil, Préparer sait distribuer le mélange, la partie n'est pas jouée
 *     d'avance, les contraintes des reliques et des événements sont tenues.
 *  PATTERN : test de propriétés, comme simulation.test.ts : on ne vérifie pas UN mélange attendu, mais des
 *  règles vraies pour TOUS les mélanges.
 * ===================================================================================== */

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  EVENEMENTS_DEPENDANTS, genererMelange, NIVEAUX, noteDeLaCarte, NOTES_CARTES, NOTES_EVENEMENTS, NOTES_OPTIONS,
  NOTES_RELIQUES, type Melange
} from "./difficulte";
import { composer, hybridesQuiPeuventBasculer, partieJoueeDAvance } from "./distribution";
import { LISTE_EVENEMENTS } from "./evenements";
import { LISTE_RELIQUES, RELIQUES } from "./reliques";
import { LISTE_ROLES, ROLES } from "./roles";

/** Hasard rejouable (mulberry32), comme dans simulation.test.ts. */
function hasardRejouable(graine: number): () => number {
  let etat = graine >>> 0;
  return () => {
    etat = (etat + 0x6d2b79f5) >>> 0;
    let t = etat;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const memeListe = (a: string[], b: string[]) => assert.deepEqual([...a].sort(), [...b].sort());

test("Difficulté : chaque carte, relique et événement du jeu a sa note, et rien d'autre", () => {
  memeListe(Object.keys(NOTES_CARTES), LISTE_ROLES.map(r => r.alias));
  memeListe(Object.keys(NOTES_RELIQUES), LISTE_RELIQUES.map(r => r.alias));
  memeListe(Object.keys(NOTES_EVENEMENTS), LISTE_EVENEMENTS.map(e => e.alias));
  for (const [evenement, cartes] of Object.entries(EVENEMENTS_DEPENDANTS)) {
    assert.ok(NOTES_EVENEMENTS[evenement] !== undefined, evenement);
    for (const carte of cartes) assert.ok(ROLES[carte], carte);
  }
});

test("Difficulté : les options changent la note des cartes qui en dépendent", () => {
  const base = { choixHybride: false, hybrides: "freres" as const, priseDOtage: false, totem: false, cartesFantomes: true };
  assert.equal(noteDeLaCarte("fee", base), 3);
  assert.equal(noteDeLaCarte("fee", { ...base, choixHybride: true }), 5);
  assert.equal(noteDeLaCarte("conquistador", { ...base, priseDOtage: true }), 9);
  assert.equal(noteDeLaCarte("rat-garou", base), 4);
  assert.equal(noteDeLaCarte("rat-garou", { ...base, hybrides: "eveilles" }), 6);
  assert.equal(noteDeLaCarte("inconnue", base), 10);
});

/** Toutes les règles qu'un mélange doit tenir. Renvoie la liste des manquements, vide si tout va bien. */
function manquements(melange: Melange, graine: number): string[] {
  const definition = NIVEAUX.find(d => d.niveau === melange.niveau)!;
  const { seuil } = definition;
  const o = melange.options;
  const fautes: string[] = [];
  const faute = (texte: string) => fautes.push(`${melange.niveau} ${melange.nbJoueurs} joueurs (graine ${graine}) : ${texte}`);

  // Options, relique, cartes et événements gardés : tous sous le seuil.
  if (NOTES_OPTIONS.choixHybride[`${o.choixHybride}`] > seuil) faute("choix de camp trop dur");
  if (NOTES_OPTIONS.hybrides[o.hybrides] > seuil) faute(`mode ${o.hybrides} trop dur`);
  if (NOTES_OPTIONS.priseDOtage[`${o.priseDOtage}`] > seuil) faute("prise d'otage trop dure");
  if (NOTES_OPTIONS.totem[`${o.totem}`] > seuil) faute("totem trop dur");
  if (NOTES_RELIQUES[melange.relique] > seuil) faute(`relique ${melange.relique} trop dure`);
  for (const carte of melange.cartes) {
    if (noteDeLaCarte(carte, o) > seuil) faute(`carte ${carte} trop dure (${noteDeLaCarte(carte, o)})`);
    if (!LISTE_ROLES.some(r => r.alias === carte)) faute(`${carte} n'est pas une carte distribuable`);
  }
  for (const e of LISTE_EVENEMENTS) {
    const garde = !melange.evenementsDesactives.includes(e.alias);
    if (garde && NOTES_EVENEMENTS[e.alias] > seuil) faute(`événement ${e.alias} trop dur`);
    const necessaires = EVENEMENTS_DEPENDANTS[e.alias];
    if (garde && necessaires && !necessaires.some(c => melange.cartes.includes(c))) faute(`${e.alias} gardé sans ses cartes`);
  }
  if (melange.evenementsDesactives.includes("soleil")) faute("le Soleil est retiré");

  // Les bases sont toujours là ; pas deux fois la même carte.
  if (!melange.cartes.includes("loup") || !melange.cartes.includes("villageois")) faute("Loup-Garou ou Villageois manquant");
  if (new Set(melange.cartes).size !== melange.cartes.length) faute("une carte en double");

  // Les reliques.
  for (const imposee of RELIQUES[melange.relique]?.loupsImposes ?? []) {
    if (!melange.cartes.includes(imposee)) faute(`${imposee} imposé par ${melange.relique} mais pas activé`);
  }
  if (melange.relique === "codex-de-mani" && melange.cartes.some(c => c === "fetard" || c === "loup-barbare")) {
    faute("Fêtard ou Loup barbare tiré avec le Codex de Maní");
  }

  // Les solitaires : aucun en Facile, un au plus sinon.
  const solitaires = melange.cartes.filter(c => ROLES[c].camp !== "village" && ROLES[c].camp !== "loups");
  if (solitaires.length > (definition.solitaire ? 1 : 0)) faute(`solitaires : ${solitaires.join(", ")}`);

  // Préparer sait le distribuer, et la partie ne se joue pas d'avance.
  const loupsImposes = RELIQUES[melange.relique]?.loupsImposes ?? [];
  for (let tirage = 0; tirage < 5; tirage++) {
    try {
      const cartes = composer(melange.nbJoueurs, melange.nbLoups, melange.cartes, hasardRejouable(graine * 31 + tirage), loupsImposes);
      if (cartes.length !== melange.nbJoueurs) faute(`${cartes.length} cartes distribuées`);
      const hybrides = hybridesQuiPeuventBasculer(cartes, o.choixHybride);
      const alerte = partieJoueeDAvance(melange.nbJoueurs, melange.nbLoups, hybrides);
      if (alerte) faute(`partie jouée d'avance : ${alerte}`);
    } catch (erreur) {
      faute(`composer échoue : ${(erreur as Error).message}`);
    }
  }
  return fautes;
}

test("Difficulté : chaque mélange respecte son niveau, de 4 à 18 joueurs", () => {
  const fautes: string[] = [];
  for (const { niveau } of NIVEAUX) {
    for (let nbJoueurs = 4; nbJoueurs <= 18; nbJoueurs++) {
      for (let graine = 1; graine <= 40; graine++) {
        fautes.push(...manquements(genererMelange(niveau, nbJoueurs, hasardRejouable(graine * 7919 + nbJoueurs)), graine));
      }
    }
  }
  assert.deepEqual(fautes.slice(0, 20), []);
});

test("Difficulté : Facile ne propose ni choix de camp, ni otage, ni mode autre que frères de meute", () => {
  for (let graine = 1; graine <= 100; graine++) {
    const { options } = genererMelange("facile", 10, hasardRejouable(graine));
    assert.equal(options.choixHybride, false);
    assert.equal(options.priseDOtage, false);
    assert.equal(options.hybrides, "freres");
    assert.equal(options.cartesFantomes, true);
  }
});

test("Difficulté : même graine, même mélange ; « Régénérer » donne autre chose", () => {
  assert.deepEqual(genererMelange("moyen", 10, hasardRejouable(5)), genererMelange("moyen", 10, hasardRejouable(5)));
  const differents = new Set(Array.from({ length: 20 }, (_, i) => JSON.stringify(genererMelange("moyen", 10, hasardRejouable(i + 1)).cartes)));
  assert.ok(differents.size > 10, `seulement ${differents.size} mélanges différents sur 20`);
});

test("Difficulté : la note moyenne monte avec le niveau", () => {
  const moyenne = (niveau: Melange["niveau"]) => {
    let somme = 0;
    for (let graine = 1; graine <= 100; graine++) somme += genererMelange(niveau, 10, hasardRejouable(graine)).noteMoyenne;
    return somme / 100;
  };
  const [facile, moyen, difficile, complete] = NIVEAUX.map(d => moyenne(d.niveau));
  assert.ok(facile < moyen && moyen < difficile && difficile < complete, `${facile} ${moyen} ${difficile} ${complete}`);
});
