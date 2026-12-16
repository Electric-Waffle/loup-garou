import assert from "node:assert/strict";
import { test } from "node:test";
import { genererMelange } from "../moteur/difficulte";
import { appliquerMelange, respecterLeVerrou, type Donnees } from "./stockage";

const joueur = (id: string) => ({ id, nom: id.toUpperCase(), image: "" });

/** Des réglages verrouillés : trois joueurs assis, chacun sa carte. */
function verrouilles(): Donnees {
  return {
    joueurs: [joueur("a"), joueur("b"), joueur("c")],
    cartes: {},
    table: ["a", "b", "c"],
    distribution: { a: "loup", b: "voyante", c: "villageois" },
    dureeDebat: 3,
    nbLoups: 1,
    cartesFantomes: false,
    totem: false,
    hybrides: "eveilles",
    choixHybride: true,
    priseDOtage: true,
    evenementsDesactives: [],
    relique: "temple-divin",
    verrou: true,
    ficheJoueur: true
  };
}

test("Verrou : la distribution, les loups et les joueurs assis ne changent pas, quoi qu'on demande", () => {
  const avant = verrouilles();
  const apres = respecterLeVerrou(avant, { ...avant, distribution: {}, nbLoups: 2, table: ["a", "b"] });
  assert.deepEqual(apres.distribution, avant.distribution);
  assert.equal(apres.nbLoups, 1);
  assert.deepEqual(apres.table, ["a", "b", "c"]);
});

test("Verrou : échanger deux places et changer les autres réglages reste permis", () => {
  const avant = verrouilles();
  const apres = respecterLeVerrou(avant, { ...avant, table: ["c", "b", "a"], dureeDebat: 7, relique: "fontaine-de-fee" });
  assert.deepEqual(apres.table, ["c", "b", "a"]);
  assert.equal(apres.dureeDebat, 7);
  assert.equal(apres.relique, "fontaine-de-fee");
});

test("Verrou : un joueur assis supprimé des réglages est remis", () => {
  const avant = verrouilles();
  const apres = respecterLeVerrou(avant, { ...avant, joueurs: [joueur("a"), joueur("b")], table: ["a", "b"], distribution: {} });
  assert.deepEqual(apres.joueurs.map(j => j.id), ["a", "b", "c"]);
  assert.deepEqual(apres.table, ["a", "b", "c"]);
});

test("Verrou : on peut toujours le retirer, et sans lui rien n'est retenu", () => {
  const avant = verrouilles();
  assert.equal(respecterLeVerrou(avant, { ...avant, verrou: false }).verrou, false);
  const libre = { ...avant, verrou: false };
  assert.deepEqual(respecterLeVerrou(libre, { ...libre, distribution: {} }).distribution, {});
});

test("Difficulté : « Activer » remplace cartes, options, relique et événements, et garde le reste", () => {
  const avant = { ...verrouilles(), verrou: false, cartes: { voyante: { active: false, titre: "Chamane" } } };
  const melange = genererMelange("facile", 8, () => 0);
  const apres = appliquerMelange(avant, melange);
  for (const [alias, reglage] of Object.entries(apres.cartes)) {
    assert.equal(reglage.active, melange.cartes.includes(alias), alias);
  }
  // Le titre personnalisé survit, même si la carte change d'état.
  assert.equal(apres.cartes.voyante.titre, "Chamane");
  assert.equal(apres.nbLoups, melange.nbLoups);
  assert.equal(apres.relique, melange.relique);
  assert.equal(apres.choixHybride, melange.options.choixHybride);
  assert.equal(apres.hybrides, melange.options.hybrides);
  assert.deepEqual(apres.evenementsDesactives, melange.evenementsDesactives);
  // Les joueurs, la table et la durée du débat ne bougent pas ; la distribution est à refaire.
  assert.deepEqual(apres.joueurs, avant.joueurs);
  assert.deepEqual(apres.table, avant.table);
  assert.equal(apres.dureeDebat, avant.dureeDebat);
  assert.deepEqual(apres.distribution, {});
});
