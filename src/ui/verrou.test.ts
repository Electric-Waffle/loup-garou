import assert from "node:assert/strict";
import { test } from "node:test";
import { respecterLeVerrou, type Donnees } from "./stockage";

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
