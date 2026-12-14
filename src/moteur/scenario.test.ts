import assert from "node:assert/strict";
import { test } from "node:test";
import { aube } from "./aube";
import { composer, hybridesQuiPeuventBasculer, partieJoueeDAvance } from "./distribution";
import { EVENEMENTS } from "./evenements";
import * as manipulation from "./manipulation";
import { Partie } from "./partie";
import { donnerTag } from "./recevoir";
import { LISTE_RELIQUES, RELIQUES } from "./reliques";
import { LISTE_ROLES, ROLES } from "./roles";
import { nuitDeux, nuitUn, TABLE } from "./scenario";
import { peutAgir } from "./tours";
import { verifierVictoire } from "./victoire";

test("nuit 1 : le salvateur bloque la morsure, Cupidon lie Emma et Hugo", () => {
  const p = nuitUn();
  assert.equal(p.tour, 2);
  assert.equal(p.vivants().length, 8);
  assert.ok(p.journal.some(e => e.type === "bloque" && e.tag === "mordu" && e.joueur === "david"));
  assert.deepEqual(p.partenairesDe(p.joueur("emma")).map(j => j.id), ["hugo"]);
  assert.ok(p.aTag(p.joueur("david"), "protege_hier"));
  assert.ok(!p.aTag(p.joueur("david"), "protege"));
});

test("nuit 2 : Cupidon n'est plus appelé", () => {
  const p = nuitUn();
  assert.deepEqual(p.file, ["conciliabule", "reunion-amoureux", "voyante", "salvateur", "loup", "sorciere"]);
});

test("cas particulier : l'Ancien survit à la morsure mais meurt de chagrin", () => {
  const p = nuitUn();
  nuitDeux(p);

  const emma = p.joueur("emma");
  assert.equal(emma.vivant, false);
  assert.ok(p.journal.some(e => e.type === "transforme" && e.joueur === "emma" && e.en === "vie_perdue"));
  assert.ok(p.journal.some(e => e.type === "recu" && e.tag === "mort" && e.joueur === "emma" && e.cause === "chagrin"));
  assert.ok(p.journal.some(e => e.type === "bloque" && e.tag === "protege" && e.joueur === "david"));

  assert.deepEqual(p.joueurs.filter(j => !j.vivant).map(j => j.id).sort(), ["bob", "emma", "hugo"]);
  assert.equal(p.vainqueur, "Le village");
  assert.equal(p.phase, "fin");
});

test("l'Ancien empoisonné meurt directement", () => {
  const p = new Partie(TABLE.map(j => j.id === "ines" ? { ...j, role: "villageois" } : j));
  p.jouer({ id: "sonder", cibles: ["bob"] });
  p.jouer({ id: "proteger", cibles: ["alice"] });
  p.jouer({ id: "devorer", cibles: ["david"] });
  p.jouer({ id: "tuer", cibles: ["emma"] });
  p.leverLeJour();
  assert.equal(p.joueur("emma").vivant, false);
  assert.equal(p.joueur("david").vivant, false);
});

test("la sorcière sauve la victime", () => {
  const p = new Partie(TABLE);
  p.jouer({ id: "lier", cibles: ["alice", "bob"] });
  p.passer(); // Réunion des amoureux
  p.jouer({ id: "sonder", cibles: ["bob"] });
  p.jouer({ id: "proteger", cibles: ["alice"] });
  p.jouer({ id: "devorer", cibles: ["david"] });
  p.jouer({ id: "sauver", cibles: ["david"] });
  p.leverLeJour();
  assert.equal(p.morts().length, 0);
  assert.equal(p.joueur("chloe").memoire.potionVie, false);
});

test("champ tours", () => {
  assert.equal(peutAgir(ROLES.cupidon, 1), true);
  assert.equal(peutAgir(ROLES.cupidon, 2), false);
  assert.equal(peutAgir({ ...ROLES.loup, tours: { de: 2 } }, 1), false);
  assert.equal(peutAgir({ ...ROLES.loup, tours: { de: 2, chaque: 2 } }, 4), true);
  assert.equal(peutAgir({ ...ROLES.loup, tours: { de: 2, chaque: 2 } }, 3), false);
});

test("Cupidon : appelé les nuits 1 et 3 seulement", () => {
  const nuits = [1, 2, 3, 4, 5, 6, 7];
  assert.deepEqual(nuits.filter(tour => peutAgir(ROLES.cupidon, tour)), [1, 3]);
});

test("Cupidon : la nuit 3, il découvre le rôle des amoureux", () => {
  const p = nuitUn();
  // shortcut : on saute directement à la nuit 3 au lieu de rejouer la nuit 2.
  p.tour = 3;
  p.commencerNuit();

  const courante = p.decisionCourante();
  assert.equal(courante?.alias, "cupidon");
  assert.deepEqual(courante?.decision.choix.map(c => c.id), ["voir"]);

  p.jouer({ id: "voir", cibles: [] });
  const infoDeCupidon = p.infos.find(i => i.pour === "ines" && i.tour === 3);
  assert.equal(infoDeCupidon?.texte, "Rôles des amoureux : Ancien, Chasseur.");
});

test("Loup succube : se lie la nuit 1 et dévore même s'il est le seul loup", () => {
  const table = TABLE.map(j => {
    if (j.id === "bob") return { ...j, role: "loup-succube" };
    if (j.id === "ines") return { ...j, role: "villageois" };
    return j;
  });
  const p = new Partie(table, { aleatoire: () => 0 });
  // Après le Salvateur (100), pour voir sa protection.
  assert.deepEqual(p.file, ["conciliabule", "reunion-amoureux", "voyante", "salvateur", "loup-succube", "loup", "sorciere"]);

  p.jouer({ id: "sonder", cibles: ["bob"] });
  p.jouer({ id: "proteger", cibles: ["chloe"] });
  p.jouer({ id: "lier", cibles: ["jules"] });
  assert.deepEqual(p.partenairesDe(p.joueur("bob")).map(j => j.id), ["jules"]);
  assert.deepEqual(p.partenairesDe(p.joueur("jules")), []);

  assert.deepEqual(p.decisionCourante()?.porteurs.map(j => j.id), ["bob"]);
  p.jouer({ id: "devorer", cibles: ["david"] });
  p.jouer({ id: "rien", cibles: [] });
  p.leverLeJour();
  assert.equal(p.joueur("david").vivant, false);
});

test("distribution : le nombre de loups choisi, complétée par des villageois", () => {
  const cartes = composer(8, 3, ["loup", "villageois", "voyante", "sorciere"]);
  assert.equal(cartes.length, 8);
  assert.equal(cartes.filter(c => c === "loup").length, 3);
  assert.equal(cartes.filter(c => c === "villageois").length, 3);
  assert.throws(() => composer(8, 2, ["loup", "voyante"]));
  assert.throws(() => composer(8, 8, ["loup", "villageois"]));
  assert.throws(() => composer(8, 0, ["loup", "villageois"]));
});

test("distribution : loups spéciaux et Loups-Garous en proportion aléatoire", () => {
  const actifs = ["loup", "loup-succube", "villageois"];
  // Hasard toujours à 0 : le tirage donne le minimum, soit aucun loup spécial.
  assert.deepEqual(composer(8, 2, actifs, () => 0).filter(c => c !== "villageois"), ["loup", "loup"]);
  // Hasard presque à 1 : le maximum, soit le seul loup spécial activé.
  const loupsAuMax = composer(8, 2, actifs, () => 0.99).filter(c => c !== "villageois").sort();
  assert.deepEqual(loupsAuMax, ["loup", "loup-succube"]);
});

test("distribution : sans Loup-Garou, tous les loups doivent être spéciaux", () => {
  const actifs = ["loup-succube", "villageois"];
  assert.deepEqual(composer(5, 1, actifs).filter(c => c !== "villageois"), ["loup-succube"]);
  assert.throws(() => composer(5, 2, actifs));
});

/* ---------- Rat, rat-garou, peste et maire ---------- */

/** La table de référence, avec un Rat à la place de David et sans Cupidon. */
function tableAvecRat() {
  return TABLE.map(j => {
    if (j.id === "david") return { ...j, role: "rat" };
    if (j.id === "ines") return { ...j, role: "villageois" };
    return j;
  });
}

/** Joue la nuit 1 jusqu'à la morsure du Rat (Voyante, Salvateur, Loups). */
function morsureDuRat(): Partie {
  const p = new Partie(tableAvecRat(), { aleatoire: () => 0 });
  p.jouer({ id: "sonder", cibles: ["bob"] });
  p.jouer({ id: "proteger", cibles: ["alice"] });
  p.jouer({ id: "devorer", cibles: ["david"] });
  return p;
}

test("Rat : mordu, il choisit de mordre ; la Sorcière ne le voit pas et il meurt à l'aube", () => {
  const p = morsureDuRat();
  const urgente = p.decisionCourante();
  assert.equal(urgente?.alias, "rat");
  assert.equal(urgente?.urgente, true);

  p.jouer({ id: "mordre", cibles: [] });
  assert.ok(p.aTag(p.joueur("bob"), "peste"));
  assert.ok(p.aTag(p.joueur("david"), "agonisant"));

  // La Sorcière ne voit aucune victime : pas de potion de vie proposée.
  const sorciere = p.decisionCourante();
  assert.equal(sorciere?.alias, "sorciere");
  assert.ok(!sorciere?.decision.choix.some(c => c.id === "sauver"));
  p.jouer({ id: "rien", cibles: [] });

  p.leverLeJour();
  assert.deepEqual(p.morts().map(m => [m.joueur.id, m.cause]), [["david", "mordu"]]);
});

test("Rat : il rejoint la meute et survit à la morsure", () => {
  const p = morsureDuRat();
  p.jouer({ id: "transformer", cibles: [] });
  assert.equal(p.joueur("david").role, "rat-garou");
  assert.ok(!p.aTag(p.joueur("david"), "mordu"));

  p.jouer({ id: "rien", cibles: [] }); // Sorcière
  p.leverLeJour();
  assert.equal(p.joueur("david").vivant, true);
  assert.deepEqual(p.porteursDe("loup").map(j => j.id), ["bob", "david"]);
});

test("Peste : la victime meurt à la 2e aube, pas avant", () => {
  const p = new Partie(tableAvecRat());
  const bob = p.joueur("bob");
  donnerTag(p, bob, "peste", { source: "rat" });

  aube(p);
  assert.equal(bob.vivant, true, "vivant après l'aube 1");
  aube(p);
  assert.equal(bob.vivant, false);
  assert.ok(p.journal.some(e => e.type === "recu" && e.tag === "mort" && e.joueur === "bob" && e.cause === "peste"));
});

test("Peste : même délai quelle que soit la source (Rat la nuit, événement le jour)", () => {
  // Une seule règle : « peste » à la réception, mort à la 2e aube. Aucun tag d'entrée différent selon la source.
  for (const source of ["rat", "evenement:contagion"]) {
    const p = new Partie(tableAvecRat());
    const bob = p.joueur("bob");
    donnerTag(p, bob, "peste", { source });
    aube(p);
    assert.equal(bob.vivant, true, `${source} : vivant après l'aube 1`);
    aube(p);
    assert.equal(bob.vivant, false, `${source} : mort à l'aube 2`);
  }
});

test("Rat-garou : il meurt à l'aube s'il est le dernier de la meute", () => {
  const table = TABLE.map(j => j.id === "david" ? { ...j, role: "rat-garou" } : j);
  const p = new Partie(table);
  aube(p);
  assert.equal(p.joueur("david").vivant, true); // Bob, le loup, est encore là

  donnerTag(p, p.joueur("bob"), "mort", { cause: "vote" });
  aube(p);
  assert.equal(p.joueur("david").vivant, false);
});

test("Victoire : un rat-garou face à un seul joueur fait gagner le village", () => {
  const p = new Partie([
    { id: "r", nom: "R", image: "", role: "rat-garou" },
    { id: "v", nom: "V", image: "", role: "villageois" },
    { id: "w", nom: "W", image: "", role: "villageois" }
  ]);
  donnerTag(p, p.joueur("w"), "mort", { cause: "vote" });
  assert.equal(verifierVictoire(p), "Le village");
});

test("Maire : élu AVANT l'événement s'il n'y en a pas, puis plus d'élection", () => {
  const p = nuitUn(); // jour 1 : aube → élection de Jules → événement → débat
  assert.ok(p.aTag(p.joueur("jules"), "maire"));
  assert.ok(p.journal.findIndex(e => e.texte === "election") < p.journal.findIndex(e => e.texte === "evenement"));

  p.passer(); // Réunion des amoureux
  p.jouer({ id: "sonder", cibles: ["chloe"] });
  p.jouer({ id: "proteger", cibles: ["alice"] });
  p.jouer({ id: "devorer", cibles: ["david"] });
  p.jouer({ id: "rien", cibles: [] });
  p.leverLeJour();
  p.suiteDeLAube();
  assert.equal(p.phase, "evenement"); // un maire vivant : pas d'élection
  assert.equal(p.aBesoinDUnMaire(), false);
});

test("Rat voté par le village : le maire attrape la peste", () => {
  const p = new Partie(tableAvecRat());
  donnerTag(p, p.joueur("jules"), "maire");
  p.voter("david");
  assert.ok(p.aTag(p.joueur("jules"), "peste"));
});

/* ---------- Fou, Loup savant, Fée, Arlequin, cartes fantômes ---------- */

const ROLES_DE_LA_TABLE = TABLE.map(j => j.role);

/** Une petite partie à partir d'une liste de rôles : joueurs j0, j1, j2… */
function partieAvec(roles: string[], options = {}): Partie {
  const joueurs = roles.map((role, i) => ({ id: `j${i}`, nom: `J${i}`, image: "", role }));
  return new Partie(joueurs, options);
}

test("Fou : il vote avec les loups et leur vole la victoire s'il est vivant", () => {
  const p = partieAvec(["loup", "fou", "villageois"]);
  assert.deepEqual(p.porteursDe("loup").map(j => j.id), ["j0", "j1"]);
  assert.equal(verifierVictoire(p), undefined);
  donnerTag(p, p.joueur("j2"), "mort", { cause: "vote" });
  assert.equal(verifierVictoire(p), "Le fou");
});

test("Fou : les deux loups enchantés (Fée, Paysan), le Fou réveillé seul ne fait pas chasser la meute", () => {
  const p = partieAvec(["loup", "loup", "fou", "villageois", "villageois", "villageois"]);
  donnerTag(p, p.joueur("j0"), "enchante", { source: "paysan" });
  donnerTag(p, p.joueur("j1"), "enchante", { source: "fee" });
  jouerJusqua(p, "loup");
  assert.deepEqual(p.decisionCourante()!.decision.choix, [], "pas de victime");

  // Un seul loup enchanté : l'autre chasse, comme avant.
  const q = partieAvec(["loup", "loup", "fou", "villageois", "villageois", "villageois"]);
  donnerTag(q, q.joueur("j0"), "enchante", { source: "fee" });
  jouerJusqua(q, "loup");
  assert.deepEqual(q.decisionCourante()!.decision.choix.map(c => c.id), ["devorer"]);
});

test("Rat-garou : un Fou vivant ne l'empêche pas d'être le dernier loup", () => {
  const p = partieAvec(["rat-garou", "fou", "villageois", "villageois"]);
  aube(p);
  assert.equal(p.joueur("j0").vivant, false);
});

test("Loup savant : 3 cartes hors jeu, que la Voyante peut sonder", () => {
  const horsJeu = ["fee", "arlequin", "rat", "fou"];
  const table = TABLE.map(j => j.id === "david" ? { ...j, role: "loup-savant" } : j);
  const p = new Partie(table, { aleatoire: () => 0, cartesActives: [...table.map(j => j.role), ...horsJeu] });

  assert.equal(p.cartesDuSavant.length, 3);
  assert.ok(p.cartesDuSavant.every(alias => horsJeu.includes(alias)));

  p.jouer({ id: "lier", cibles: ["emma", "hugo"] }); // Cupidon
  p.passer(); // Réunion des amoureux
  const voyante = p.decisionCourante();
  assert.equal(voyante?.alias, "voyante");
  const carte = p.cartesDuSavant[0];
  assert.ok(voyante?.decision.choix.some(c => c.id === `carte:${carte}`));
  p.jouer({ id: `carte:${carte}`, cibles: [] });
  assert.ok(p.infos.some(i => i.pour === "jules" && i.texte.endsWith("n'a été distribuée à personne.")));
});

test("Loup savant inactif : aucune carte hors jeu tirée", () => {
  const p = new Partie(TABLE, { cartesActives: [...ROLES_DE_LA_TABLE, "fee", "rat"] });
  assert.deepEqual(p.cartesDuSavant, []);
});

test("Fée : un joueur enchanté ne peut que passer, et un Chasseur enchanté ne tire pas", () => {
  const p = new Partie(TABLE);
  donnerTag(p, p.joueur("jules"), "enchante", { expire: "aube" });
  donnerTag(p, p.joueur("hugo"), "enchante", { expire: "aube" });

  p.jouer({ id: "lier", cibles: ["alice", "bob"] }); // Cupidon
  p.passer(); // Réunion des amoureux
  const voyante = p.decisionCourante();
  assert.equal(voyante?.alias, "voyante");
  assert.deepEqual(voyante?.decision.choix, []);
  p.passer();

  p.jouer({ id: "proteger", cibles: ["alice"] });
  p.jouer({ id: "devorer", cibles: ["hugo"] });
  p.jouer({ id: "rien", cibles: [] });
  p.leverLeJour();
  assert.equal(p.joueur("hugo").vivant, false);
  assert.equal(p.attente.length, 0); // pas de tir
  assert.ok(!p.aTag(p.joueur("jules"), "enchante")); // expiré à la fin de l'aube
});

test("Fée : un Rat enchanté mordu ne choisit pas et peut être sauvé", () => {
  const p = morsureDuRatEnchante();
  const sorciere = p.decisionCourante();
  assert.equal(sorciere?.alias, "sorciere");
  assert.ok(sorciere?.decision.choix.some(c => c.id === "sauver"));
});

function morsureDuRatEnchante(): Partie {
  const p = new Partie(tableAvecRat());
  donnerTag(p, p.joueur("david"), "enchante", { expire: "aube" });
  p.jouer({ id: "sonder", cibles: ["bob"] });
  p.jouer({ id: "proteger", cibles: ["alice"] });
  p.jouer({ id: "devorer", cibles: ["david"] });
  return p;
}

test("Arlequin : un joueur lié ne vise que lui-même et son partenaire, sauf en groupe", () => {
  const p = new Partie(TABLE);
  const alice = p.joueur("alice");
  const jules = p.joueur("jules");
  donnerTag(p, alice, "lie", { partenaire: "jules", expire: "aube" });
  donnerTag(p, jules, "lie", { partenaire: "alice", expire: "aube" });

  assert.deepEqual(p.ciblesPossibles("un_joueur", alice).map(j => j.id), ["alice", "jules"]);
  assert.deepEqual(p.ciblesPossibles("un_autre", jules).map(j => j.id), ["alice"]);
  // Carte de groupe (deux porteurs) : aucune restriction.
  assert.equal(p.ciblesPossibles("un_joueur", alice, [alice, jules]).length, 8);
});

test("Cartes fantômes : appelées avec seulement « Passer », et seulement si l'option est active", () => {
  const actifs = [...ROLES_DE_LA_TABLE, "arlequin", "pleureuse"];
  const sansOption = new Partie(TABLE, { cartesActives: actifs });
  assert.ok(!sansOption.file.includes("arlequin"));

  const p = new Partie(TABLE, { cartesActives: actifs, cartesFantomes: true });
  assert.ok(!p.file.includes("pleureuse")); // la Pleureuse n'agit qu'à partir de la nuit 2
  const fantome = p.decisionCourante();
  assert.equal(fantome?.alias, "arlequin");
  assert.deepEqual(fantome?.porteurs, []);
  assert.deepEqual(fantome?.decision.choix, []);
  p.passer();
  assert.equal(p.decisionCourante()?.alias, "cupidon");
});

test("Marchand : voté, il paie avec son or et le village revote", () => {
  const p = partieAvec(["loup", "marchand", "villageois", "villageois"]);
  assert.ok(p.aTag(p.joueur("j1"), "or"));

  p.voter("j1");
  assert.equal(p.joueur("j1").vivant, true);
  assert.equal(p.phase, "debat");
  assert.equal(p.plaidoirie, "j1");
  assert.ok(!p.aTag(p.joueur("j1"), "or"));

  p.voter("j1");
  assert.equal(p.joueur("j1").vivant, false);
  assert.equal(p.phase, "resultat_vote");
  assert.equal(p.morts().length, 1);
});

test("Marchand : dévoré, son or passe à un des loups", () => {
  const p = partieAvec(["loup", "loup", "marchand", "villageois", "villageois"]);
  p.jouer({ id: "devorer", cibles: ["j2"] });
  p.leverLeJour();
  assert.equal(p.joueur("j2").vivant, false);
  assert.equal(p.joueursAvecTag("or").filter(j => j.role === "loup").length, 1);
});

test("Marchand : sans tueur vivant, le mourant choisit à qui donner l'or", () => {
  const p = partieAvec(["loup", "marchand", "villageois", "villageois"]);
  donnerTag(p, p.joueur("j1"), "mort", { cause: "chagrin", source: "j3" });
  const courante = p.decisionCourante();
  assert.equal(courante?.alias, "marchand");
  assert.equal(courante?.urgente, true);

  p.jouer({ id: "donner", cibles: ["j2"] });
  assert.ok(p.aTag(p.joueur("j2"), "or"));
  assert.ok(!p.aTag(p.joueur("j1"), "or"));
});

test("Paysan : voté, il assomme deux joueurs", () => {
  const p = partieAvec(["loup", "paysan", "villageois", "villageois", "villageois"]);
  p.voter("j1");
  assert.equal(p.decisionCourante()?.alias, "paysan");
  p.jouer({ id: "assommer", cibles: ["j2", "j0"] });
  assert.ok(p.aTag(p.joueur("j2"), "enchante"));
  assert.ok(p.aTag(p.joueur("j0"), "enchante"));
});

test("Paysan : dévoré, les loups blessés ne chassent pas la nuit suivante", () => {
  const p = partieAvec(["loup", "loup", "paysan", "villageois", "villageois", "villageois"]);
  p.jouer({ id: "devorer", cibles: ["j2"] });
  p.leverLeJour();
  // ATTENTION : le tag a survécu au nettoyage de CETTE aube grâce à "aube_suivante".
  assert.ok(p.aTag(p.joueur("j0"), "blesse") && p.aTag(p.joueur("j1"), "blesse"));

  p.nuitSuivante();
  assert.deepEqual(p.decisionCourante()?.decision.choix, []);
  p.passer();
  p.leverLeJour();
  assert.ok(!p.aTag(p.joueur("j0"), "blesse"));
});

test("Bâtisseur : toutes les maisons villageoises vivantes renforcées, avant la victoire des loups", () => {
  const p = partieAvec(["loup", "batisseur", "villageois"]);
  donnerTag(p, p.joueur("j1"), "renforce");
  assert.equal(verifierVictoire(p), undefined);

  // 1 loup contre 1 villageois vivant : les loups gagneraient, mais la maison passe avant.
  donnerTag(p, p.joueur("j2"), "mort", { cause: "vote" });
  assert.equal(verifierVictoire(p), "Le village (toutes les maisons sont renforcées)");

  // [].every() vaut true : sans villageois vivant, pas de victoire du Bâtisseur.
  assert.equal(verifierVictoire(partieAvec(["loup", "fou"])), "Le fou");
});

/* ---------- Loup vampire ---------- */

/** Une petite table : un Loup vampire, un Loup-Garou, et des villageois. */
function tableAvecVampire() {
  return [
    { id: "v", nom: "Vlad", image: "", role: "loup-vampire" },
    { id: "b", nom: "Bob", image: "", role: "loup" },
    { id: "x", nom: "Xavier", image: "", role: "villageois" },
    { id: "y", nom: "Yasmine", image: "", role: "villageois" },
    { id: "z", nom: "Zoé", image: "", role: "villageois" }
  ];
}

/** Lie deux joueurs comme le ferait Cupidon. */
function lierAmoureux(p: Partie, a: string, b: string) {
  donnerTag(p, p.joueur(a), "amoureux", { partenaires: [b] });
  donnerTag(p, p.joueur(b), "amoureux", { partenaires: [a] });
}

test("Loup vampire : invulnérable dès le lancement, et il vote avec les loups", () => {
  const p = new Partie(tableAvecVampire());
  assert.ok(p.aTag(p.joueur("v"), "invulnerable"));
  assert.deepEqual(p.porteursDe("loup").map(j => j.id).sort(), ["b", "v"]);
});

test("Loup vampire : aucune mort ne passe, sauf le vote du village", () => {
  const p = new Partie(tableAvecVampire());
  const vampire = p.joueur("v");

  for (const cause of ["poison", "chasseur", "chagrin", "peste", "mordu"]) {
    const issue = donnerTag(p, vampire, "mort", { cause });
    assert.equal(issue, "bloque", `cause ${cause}`);
    assert.equal(vampire.vivant, true, `toujours vivant après : ${cause}`);
  }

  p.voter("v");
  assert.equal(vampire.vivant, false);
  assert.deepEqual(p.morts().map(m => [m.joueur.id, m.cause]), [["v", "vote"]]);
});

test("Loup vampire : empoisonné ou pestiféré, il survit à l'aube sans boucle", () => {
  const p = new Partie(tableAvecVampire());
  const vampire = p.joueur("v");
  donnerTag(p, vampire, "empoisonne", { source: "sorciere" });
  donnerTag(p, vampire, "peste", { source: "rat" });

  // 2 aubes : le poison est bloqué à la 1re, la peste à la 2e.
  for (let i = 1; i <= 2; i++) aube(p);

  assert.equal(vampire.vivant, true);
  assert.ok(!p.aTag(vampire, "empoisonne") && !p.aTag(vampire, "peste_mortelle"));
  const bloquees = p.journal.filter(e => e.type === "bloque" && e.joueur === "v" && e.tag === "mort");
  assert.deepEqual(bloquees.map(e => e.cause), ["poison", "peste"]);
});

test("Loup vampire amoureux : il survit au chagrin, mais son vote entraîne la mort de l'autre", () => {
  const p = new Partie(tableAvecVampire());
  lierAmoureux(p, "v", "x");
  donnerTag(p, p.joueur("x"), "mort", { cause: "poison" });
  assert.equal(p.joueur("x").vivant, false);
  assert.equal(p.joueur("v").vivant, true);

  const p2 = new Partie(tableAvecVampire());
  lierAmoureux(p2, "v", "y");
  p2.voter("v");
  assert.equal(p2.joueur("v").vivant, false);
  assert.equal(p2.joueur("y").vivant, false);
  assert.deepEqual(p2.morts().map(m => [m.joueur.id, m.cause]), [["v", "vote"], ["y", "chagrin"]]);
});

test("Loup vampire : avec de l'or, il rachète son vote comme n'importe qui", () => {
  const p = new Partie(tableAvecVampire());
  donnerTag(p, p.joueur("v"), "or", { source: "x", cause: "heritage" });
  p.voter("v");
  assert.equal(p.joueur("v").vivant, true);
  assert.equal(p.plaidoirie, "v");
});

test("Loup vampire : distribué comme loup spécial", () => {
  const cartes = composer(5, 1, ["loup-vampire", "villageois"]);
  assert.deepEqual(cartes.filter(c => c !== "villageois"), ["loup-vampire"]);
});

/* ---------- Prêtre pur ou impur ---------- */

test("Prêtre : la nuit 1 seulement ; impur, il devient un Prêtre impur, du camp des loups", () => {
  const p = partieAvec(["loup", "pretre", "villageois", "villageois"]);
  assert.deepEqual(p.file, ["conciliabule", "reunion-amoureux", "pretre", "loup"]);
  assert.deepEqual(p.decisionCourante()?.decision.choix.map(c => c.id), ["pur", "impur"]);

  p.jouer({ id: "impur", cibles: [] });
  assert.equal(p.joueur("j1").role, "pretre-impur");
  assert.equal(p.roleDe(p.joueur("j1")).camp, "loups");
  assert.deepEqual(p.porteursDe("loup").map(j => j.id), ["j0", "j1"]); // hybrides « éveillés » par défaut : la meute le connaît
  assert.deepEqual([1, 2, 3].filter(tour => peutAgir(ROLES.pretre, tour)), [1]);
});

test("Prêtre impur : il compte comme un loup, et le village doit l'éliminer aussi", () => {
  const majorite = partieAvec(["loup", "pretre", "villageois"]);
  majorite.jouer({ id: "impur", cibles: [] });
  assert.equal(verifierVictoire(majorite), "Les loups-garous"); // 2 « loups » contre 1

  const village = partieAvec(["loup", "pretre", "villageois", "villageois", "villageois"]);
  village.jouer({ id: "impur", cibles: [] });
  donnerTag(village, village.joueur("j0"), "mort", { cause: "vote" });
  assert.equal(verifierVictoire(village), "Le village", "sans vrai loup, le prêtre impur ne compte plus");

  const freres = partieAvec(["loup", "pretre", "villageois", "villageois", "villageois"], { hybrides: "freres" });
  freres.jouer({ id: "impur", cibles: [] });
  donnerTag(freres, freres.joueur("j0"), "mort", { cause: "vote" });
  assert.equal(verifierVictoire(freres), undefined, "frère de meute : il compte comme un vrai loup");
  donnerTag(freres, freres.joueur("j1"), "mort", { cause: "vote" });
  assert.equal(verifierVictoire(freres), "Le village");
});

test("Prêtre pur (ou sans choix) : il reste un Prêtre du village", () => {
  const pur = partieAvec(["loup", "pretre", "villageois"]);
  pur.jouer({ id: "pur", cibles: [] });
  assert.equal(pur.joueur("j1").role, "pretre");
  donnerTag(pur, pur.joueur("j0"), "mort", { cause: "vote" });
  assert.equal(verifierVictoire(pur), "Le village");

  const sansChoix = partieAvec(["loup", "pretre", "villageois"]);
  sansChoix.passer();
  assert.equal(sansChoix.joueur("j1").role, "pretre");
});

test("Prêtre impur et Fou vivant : le Fou gagne seul", () => {
  const p = partieAvec(["loup", "fou", "pretre", "villageois"]);
  p.jouer({ id: "impur", cibles: [] });
  donnerTag(p, p.joueur("j3"), "mort", { cause: "vote" });
  assert.equal(verifierVictoire(p), "Le fou");
});

test("Prêtre impur, Faux Parleur, Rat-garou : distribuables seuls, sans leur carte du village", () => {
  const p = partieAvec(["loup", "pretre-impur", "faux-parleur", "rat-garou", "villageois", "villageois", "villageois"]);
  donnerTag(p, p.joueur("j2"), "mort", { cause: "mordu" });            // le Faux Parleur a deux vies
  assert.equal(p.joueur("j2").vivant, true);
});

/* ---------- Option « Hybrides » ---------- */

const TABLE_HYBRIDES = ["loup", "pretre-impur", "faux-parleur", "rat-garou", "alux", "villageois", "villageois", "villageois"];

test("Hybrides : masqués, ils ne se réveillent pas ; sinon, toute la meute les voit, et seuls les éveillés n'ont pas voix", () => {
  const masques = partieAvec(TABLE_HYBRIDES, { hybrides: "masques" });
  assert.deepEqual(masques.porteursDe("loup").map(j => j.id), ["j0"]);

  for (const mode of ["eveilles", "cannibales", "freres"] as const) {
    const p = partieAvec(TABLE_HYBRIDES, { hybrides: mode });
    assert.deepEqual(p.porteursDe("loup").map(j => j.id), ["j0", "j1", "j2", "j3", "j4"], mode);
  }
  const eveilles = partieAvec(TABLE_HYBRIDES, { hybrides: "eveilles" });
  jouerJusqua(eveilles, "loup");
  assert.ok((eveilles.decisionCourante()!.decision.message ?? "").includes("J1, J2, J3, J4 se réveillent avec la meute mais ne votent pas"));
  const cannibales = partieAvec(TABLE_HYBRIDES, { hybrides: "cannibales" });
  jouerJusqua(cannibales, "loup");
  assert.ok(!(cannibales.decisionCourante()!.decision.message ?? "").includes("ne vote"), "les cannibales votent");
});

test("Hybrides : sans vrai loup, ils meurent à l'aube et ne comptent plus ; frères de meute, ils survivent et chassent", () => {
  const p = partieAvec([...TABLE_HYBRIDES, "aberration"]); // l'Aberration empêche la victoire immédiate
  donnerTag(p, p.joueur("j0"), "mort", { cause: "poison" });
  aube(p);
  assert.deepEqual([1, 2, 3, 4].map(i => p.joueur(`j${i}`).vivant), [false, false, false, false]);
  assert.equal(p.journal.find(e => e.type === "recu" && e.tag === "mort" && e.joueur === "j3")?.cause, "isole");

  const seul = partieAvec(["loup", "rat-garou", "villageois"]);
  donnerTag(seul, seul.joueur("j0"), "mort", { cause: "vote" });
  assert.equal(verifierVictoire(seul), "Le village", "sans vrai loup, le Rat-garou ne fait plus gagner personne");

  const freres = partieAvec(["loup", "rat-garou", "villageois", "villageois"], { hybrides: "freres" });
  donnerTag(freres, freres.joueur("j0"), "mort", { cause: "poison" });
  aube(freres);
  assert.equal(freres.joueur("j1").vivant, true);
  assert.deepEqual(freres.porteursDe("loup").map(j => j.id), ["j1"], "il chasse seul");
  donnerTag(freres, freres.joueur("j2"), "mort", { cause: "vote" });
  assert.equal(verifierVictoire(freres), "Les loups-garous", "1 frère de meute contre 1 : les loups gagnent");
});

test("Fée : la nuit 1, elle choisit en secret de rester Fée ou de devenir Alux, du camp des loups", () => {
  const p = partieAvec(["loup", "fee", "villageois", "villageois", "villageois"]);
  jouerJusqua(p, "fee");
  assert.deepEqual(p.decisionCourante()?.decision.choix.map(c => c.id), ["rester", "devenir"]);
  p.jouer({ id: "devenir", cibles: [] });
  assert.equal(p.joueur("j1").role, "alux");
  assert.equal(p.roleDe(p.joueur("j1")).camp, "loups");

  allerALaNuit(p, 2);
  jouerJusqua(p, "alux");
  p.jouer({ id: "enchanter", cibles: ["j2"] });
  assert.ok(p.aTag(p.joueur("j2"), "enchante"));
});

/* ---------- Loup amoureux, Loup succube, victoire des amoureux ---------- */

test("Loup amoureux : se lie la nuit 1, après le Salvateur, et le partenaire est prévenu", () => {
  const p = partieAvec(["loup-amoureux", "cupidon", "villageois", "villageois", "villageois"]);
  assert.deepEqual(p.file, ["conciliabule", "cupidon", "reunion-amoureux", "loup-amoureux", "loup"]);

  p.jouer({ id: "lier", cibles: ["j3", "j4"] }); // Cupidon
  p.passer();                                    // Réunion
  p.jouer({ id: "lier", cibles: ["j2"] });
  assert.deepEqual(p.partenairesDe(p.joueur("j0")).map(j => j.id), ["j2"]);
  assert.deepEqual(p.partenairesDe(p.joueur("j2")).map(j => j.id), ["j0"]);
  assert.ok(p.infos.some(i => i.pour === "j2" && i.texte.includes("J0")));

  // Chagrin dans les deux sens.
  donnerTag(p, p.joueur("j2"), "mort", { cause: "poison" });
  assert.equal(p.joueur("j0").vivant, false);
});

test("Réseau : Cupidon ajoute un lien au Loup amoureux, et la mort se propage en cascade", () => {
  const p = partieAvec(["loup-amoureux", "cupidon", "villageois", "villageois", "villageois", "villageois"]);
  p.jouer({ id: "lier", cibles: ["j2", "j3"] }); // Cupidon : j2 ↔ j3
  p.passer();                                    // Réunion de la nuit 1 : j2 et j3
  p.jouer({ id: "lier", cibles: ["j2"] });       // Loup amoureux : j0 ↔ j2
  assert.deepEqual(p.partenairesDe(p.joueur("j2")).map(j => j.id), ["j3", "j0"]);

  // Nuit 2 : les trois amoureux se réveillent ensemble, avec un minuteur de 60 s.
  p.passer(); // loups
  p.leverLeJour();
  p.tour = 2;
  p.commencerNuit();
  const reunion = p.decisionCourante();
  assert.equal(reunion?.alias, "reunion-amoureux");
  assert.deepEqual(reunion?.porteurs.map(j => j.id), ["j0", "j2", "j3"]);
  assert.equal(reunion?.decision.minuteur, 60);
  p.passer();

  // j3 meurt → j2 de chagrin → j0 de chagrin.
  donnerTag(p, p.joueur("j3"), "mort", { cause: "poison" });
  assert.deepEqual(p.morts(0).map(m => [m.joueur.id, m.cause]), [["j3", "poison"], ["j2", "chagrin"], ["j0", "chagrin"]]);
});

test("Réunion des amoureux : sans le Loup succube, et sautée s'il reste moins de 2 amoureux", () => {
  const p = partieAvec(["loup-succube", "cupidon", "villageois", "villageois", "villageois"]);
  p.jouer({ id: "lier", cibles: ["j3", "j4"] }); // Cupidon : j3 ↔ j4
  p.passer();                                    // Réunion : j3 et j4
  p.jouer({ id: "lier", cibles: ["j2"] });       // Succube → j2, APRÈS la réunion de cette nuit

  // Nuit suivante : son compagnon vient à la réunion, le Succube non.
  p.tour = 2;
  p.commencerNuit();
  assert.deepEqual(p.decisionCourante()?.porteurs.map(j => j.id), ["j2", "j3", "j4"]);
  // Une étape de la nuit n'est pas une carte distribuable.
  assert.ok(!LISTE_ROLES.some(r => r.alias === "reunion-amoureux"));

  // Un seul amoureux hors Succube (son compagnon) : la réunion est sautée.
  const seul = partieAvec(["loup-succube", "villageois", "villageois"]);
  seul.jouer({ id: "lier", cibles: ["j1"] });
  seul.tour = 2;
  seul.commencerNuit();
  assert.equal(seul.decisionCourante()?.alias, "loup-succube");
});

test("Loup succube : un compagnon protégé par le Salvateur fait échouer le lien jusqu'à la nuit suivante", () => {
  const p = partieAvec(["loup-succube", "salvateur", "villageois", "villageois"]);
  p.jouer({ id: "proteger", cibles: ["j2"] });
  p.jouer({ id: "lier", cibles: ["j2"] });
  assert.ok(!p.aTag(p.joueur("j2"), "amoureux"));
  assert.ok(!p.aTag(p.joueur("j0"), "amoureux"));

  // Pendant le jour, il n'est lié à personne : sa mort n'emporte personne.
  p.passer(); // loups
  p.leverLeJour();
  assert.deepEqual(p.partenairesDe(p.joueur("j0")), []);

  p.tour = 2;
  p.commencerNuit();
  p.jouer({ id: "proteger", cibles: ["j3"] });
  assert.deepEqual(p.decisionCourante()?.decision.choix.map(c => c.id), ["lier"]);
});

test("Loup succube : lien à sens unique, puis nouveau compagnon la nuit suivante", () => {
  const p = partieAvec(["loup-succube", "villageois", "villageois", "villageois", "villageois"]);
  p.jouer({ id: "lier", cibles: ["j1"] });

  // Le compagnon meurt : le Succube survit.
  donnerTag(p, p.joueur("j1"), "mort", { cause: "poison" });
  assert.equal(p.joueur("j0").vivant, true);

  p.tour = 2;
  p.commencerNuit();
  assert.deepEqual(p.decisionCourante()?.decision.choix.map(c => c.id), ["lier"]);
  p.jouer({ id: "lier", cibles: ["j2"] });

  // Le Succube meurt : son nouveau compagnon le suit.
  donnerTag(p, p.joueur("j0"), "mort", { cause: "vote" });
  assert.equal(p.joueur("j2").vivant, false);
  assert.deepEqual(p.morts(0).map(m => m.cause), ["poison", "vote", "chagrin"]);
});

test("Loup succube : avec un compagnon vivant, il ne fait que passer", () => {
  const p = partieAvec(["loup-succube", "villageois", "villageois", "villageois"]);
  p.jouer({ id: "lier", cibles: ["j1"] });
  p.tour = 2;
  p.commencerNuit();
  assert.deepEqual(p.decisionCourante()?.decision.choix, []);
});

test("Victoire des amoureux : majorité stricte, liés ou pas, quel que soit le camp", () => {
  const p = partieAvec(["loup", "villageois", "villageois", "villageois"]);
  lierAmoureux(p, "j0", "j1");
  assert.equal(verifierVictoire(p), undefined); // 2 contre 2 : pas encore

  donnerTag(p, p.joueur("j3"), "mort", { cause: "vote" });
  assert.equal(verifierVictoire(p), "Les amoureux"); // 2 contre 1
});

/* ---------- Loup hypnotiseur ---------- */

/** Hypnotiseur j0, Salvateur j1, villageois j2 à j4. */
function tableAvecHypnotiseur(): Partie {
  return partieAvec(["loup-hypnotiseur", "salvateur", "villageois", "villageois", "villageois"]);
}

test("Loup hypnotiseur : appelé après le Salvateur, chaque médaillon ne sert qu'une fois", () => {
  const p = tableAvecHypnotiseur();
  assert.deepEqual(p.file, ["conciliabule", "reunion-amoureux", "salvateur", "loup-hypnotiseur", "loup"]);

  p.jouer({ id: "proteger", cibles: ["j4"] });
  assert.deepEqual(p.decisionCourante()?.decision.choix.map(c => c.id), ["silence", "suggestion", "rien"]);
  p.jouer({ id: "silence", cibles: ["j2"] });
  assert.ok(p.aTag(p.joueur("j2"), "silence"));

  p.passer(); // loups
  p.leverLeJour();
  p.tour = 2;
  p.commencerNuit();
  p.jouer({ id: "proteger", cibles: ["j3"] });
  assert.deepEqual(p.decisionCourante()?.decision.choix.map(c => c.id), ["suggestion", "rien"]);
});

test("Loup hypnotiseur : le tag dure tout le vote du jour, puis disparaît à l'aube suivante", () => {
  const p = tableAvecHypnotiseur();
  p.jouer({ id: "proteger", cibles: ["j4"] });
  p.jouer({ id: "suggestion", cibles: ["j2"] });
  p.passer(); // loups
  p.leverLeJour();

  // Au vote : l'oracle est prévenu, pas avant (le débat n'affiche rien).
  assert.deepEqual(p.rappelsDuVote(), ["Faire pointer J2 vers le même joueur que J0 : il est dirigé."]);

  p.tour = 2;
  p.commencerNuit();
  p.jouer({ id: "proteger", cibles: ["j3"] });
  p.jouer({ id: "rien", cibles: [] });
  p.passer(); // loups
  p.leverLeJour();
  assert.ok(!p.aTag(p.joueur("j2"), "dirige"));
  assert.deepEqual(p.rappelsDuVote(), []);
});

test("Loup hypnotiseur : silence et dirigé au vote ; un dirigé vote librement si l'hypnotiseur est mort", () => {
  const p = tableAvecHypnotiseur();
  donnerTag(p, p.joueur("j2"), "silence", { par: "j0" });
  donnerTag(p, p.joueur("j3"), "dirige", { par: "j0" });
  assert.deepEqual(p.rappelsDuVote(), [
    "Ne pas compter le vote de J2 : il est réduit au silence.",
    "Faire pointer J3 vers le même joueur que J0 : il est dirigé."
  ]);

  donnerTag(p, p.joueur("j0"), "mort", { cause: "vote" });
  assert.deepEqual(p.rappelsDuVote(), ["Ne pas compter le vote de J2 : il est réduit au silence."]);
});

test("Loup hypnotiseur : bloqué par le Salvateur, le médaillon est perdu, sans annonce", () => {
  const p = tableAvecHypnotiseur();
  p.jouer({ id: "proteger", cibles: ["j2"] });
  p.jouer({ id: "silence", cibles: ["j2"] });
  assert.ok(!p.aTag(p.joueur("j2"), "silence"));
  assert.equal(p.joueur("j0").memoire.silence, false);

  p.passer(); // loups
  p.leverLeJour();
  assert.deepEqual(p.infosPubliques(), []);
});

test("Loup amoureux : une cible protégée fait échouer le lien, sans seconde chance", () => {
  const p = partieAvec(["loup-amoureux", "salvateur", "villageois", "villageois"]);
  p.jouer({ id: "proteger", cibles: ["j2"] });
  p.jouer({ id: "lier", cibles: ["j2"] });
  assert.ok(!p.aTag(p.joueur("j0"), "amoureux") && !p.aTag(p.joueur("j2"), "amoureux"));
  assert.ok(!p.infos.some(i => i.pour === "j2"));

  p.tour = 2;
  p.commencerNuit();
  assert.ok(!p.file.includes("loup-amoureux"));
});

test("Loup voyante : la vision d'un joueur protégé échoue", () => {
  const p = partieAvec(["loup-voyante", "salvateur", "voyante", "villageois"]);
  p.jouer({ id: "sonder", cibles: ["j3"] });    // Voyante
  p.jouer({ id: "proteger", cibles: ["j2"] });  // Salvateur
  p.jouer({ id: "sonder", cibles: ["j2"] });    // Loup voyante
  assert.ok(p.infos.some(i => i.pour === "j0" && i.texte === "La vision échoue : la carte de J2 reste cachée."));
  assert.ok(!p.infos.some(i => i.pour === "j0" && i.texte.includes("est Voyante")));
});

/* ---------- Pleureuse et Conciliabule ---------- */

/** Pleureuse j0, Chasseur j1, Voyante j2, loup j3, villageois j4. */
function tableAvecPleureuse(): Partie {
  return partieAvec(["pleureuse", "chasseur", "voyante", "loup", "villageois"]);
}

/** Passe directement à la nuit n (on ne rejoue pas le jour). */
function allerALaNuit(p: Partie, n: number) {
  p.tour = n;
  p.commencerNuit();
}

test("Pleureuse : rien la nuit 1 ; nuit 2, Conciliabule sauté puis malédiction", () => {
  const p = tableAvecPleureuse();
  assert.ok(!p.file.includes("pleureuse"));

  allerALaNuit(p, 2);
  // Personne n'est maudit : le Conciliabule est sauté, la Pleureuse joue la première.
  assert.equal(p.decisionCourante()?.alias, "pleureuse");
  p.jouer({ id: "maudire", cibles: ["j2"] });
  assert.ok(p.aTag(p.joueur("j2"), "maudit"));

  // La Voyante maudite ne fait pas son rôle, dès cette nuit.
  const voyante = p.decisionCourante();
  assert.equal(voyante?.alias, "voyante");
  assert.deepEqual(voyante?.decision.choix, []);
});

test("Pleureuse : un maudit ne réagit plus (le Chasseur ne tire pas)", () => {
  const p = tableAvecPleureuse();
  donnerTag(p, p.joueur("j1"), "maudit");
  p.voter("j1");
  assert.equal(p.decisionCourante(), undefined);
});

test("Conciliabule : mauvais vote, puis bon vote sur la Pleureuse morte", () => {
  const p = tableAvecPleureuse();
  donnerTag(p, p.joueur("j2"), "maudit");
  donnerTag(p, p.joueur("j4"), "maudit");
  donnerTag(p, p.joueur("j0"), "mort", { cause: "vote" }); // la Pleureuse meurt

  allerALaNuit(p, 3);
  const conciliabule = p.decisionCourante();
  assert.equal(conciliabule?.alias, "conciliabule");
  assert.deepEqual(conciliabule?.porteurs.map(j => j.id), ["j2", "j4"]);
  assert.equal(conciliabule?.decision.minuteur, 60);
  // Les morts sont désignables.
  assert.ok(p.ciblesPossibles("n_importe_qui", conciliabule?.moi, conciliabule?.porteurs).some(j => j.id === "j0"));

  p.jouer({ id: "designer", cibles: ["j1"] }); // mauvais choix
  assert.ok(p.aTag(p.joueur("j2"), "maudit"));

  allerALaNuit(p, 4);
  p.jouer({ id: "designer", cibles: ["j0"] }); // la Pleureuse, morte
  assert.ok(!p.aTag(p.joueur("j2"), "maudit") && !p.aTag(p.joueur("j4"), "maudit"));
  assert.ok(p.aTag(p.joueur("j0"), "apaisee"));
});

test("Pleureuse démasquée : elle ne marque plus personne", () => {
  const p = tableAvecPleureuse();
  donnerTag(p, p.joueur("j0"), "apaisee");
  allerALaNuit(p, 2);
  assert.equal(p.decisionCourante()?.alias, "pleureuse");
  assert.deepEqual(p.decisionCourante()?.decision.choix, []);
});

test("Loup voyante : sonde comme la Voyante, avant les loups, et vote avec eux", () => {
  const p = partieAvec(["loup-voyante", "voyante", "villageois", "villageois"]);
  assert.deepEqual(p.file, ["conciliabule", "reunion-amoureux", "voyante", "loup-voyante", "loup"]); // 80, 107, 120
  assert.deepEqual(p.porteursDe("loup").map(j => j.id), ["j0"]);

  p.jouer({ id: "sonder", cibles: ["j0"] });  // Voyante
  p.jouer({ id: "sonder", cibles: ["j1"] });  // Loup voyante
  assert.ok(p.infos.some(i => i.pour === "j0" && i.texte === "J1 est Voyante."));
});

/* ---------- Fêtard ---------- */

test("Fêtard : il a voté contre le loup éliminé, les loups ne peuvent pas le mordre cette nuit", () => {
  const p = partieAvec(["loup", "loup", "fetard", "villageois", "villageois"]);
  p.voter("j0");

  const question = p.decisionCourante();
  assert.equal(question?.alias, "fetard");
  assert.equal(question?.urgente, true);
  p.jouer({ id: "feter", cibles: [] });
  assert.ok(p.aTag(p.joueur("j2"), "fete"));

  p.nuitSuivante();
  p.jouer({ id: "devorer", cibles: ["j2"] });
  assert.ok(p.journal.some(e => e.type === "bloque" && e.tag === "mordu" && e.joueur === "j2"));
  p.leverLeJour();
  assert.equal(p.joueur("j2").vivant, true);
  assert.ok(!p.aTag(p.joueur("j2"), "fete")); // la fête ne dure qu'une nuit
});

test("Fêtard : rien si l'éliminé n'est pas un loup, ou s'il n'a pas voté contre lui", () => {
  const p = partieAvec(["loup", "loup", "fetard", "villageois", "villageois"]);
  p.voter("j3");
  assert.equal(p.decisionCourante(), undefined);

  p.voter("j0");
  p.jouer({ id: "non", cibles: [] });
  assert.ok(!p.aTag(p.joueur("j2"), "fete"));
});

/* ---------- Stratège ---------- */

test("Stratège : rappel au vote, question après le vote, réponse la nuit suivante", () => {
  const p = partieAvec(["loup", "stratege", "villageois", "villageois", "villageois"]);
  assert.ok(p.rappelsDuVote().some(r => r.includes("J1 (stratège)")));

  p.voter("j3");
  const question = p.decisionCourante();
  assert.equal(question?.alias, "stratege");
  assert.equal(question?.urgente, true);
  p.jouer({ id: "oui", cibles: [] });

  p.nuitSuivante(); // nuit 2 : le Stratège (85) joue avant les loups (120)
  const nuit = p.decisionCourante();
  assert.equal(nuit?.alias, "stratege");
  assert.match(nuit?.decision.message ?? "", /OUI/);
});

test("Stratège : questionné même si personne n'est éliminé ; pas appelé la nuit 1", () => {
  const p = partieAvec(["loup", "loup", "stratege", "villageois", "villageois"]);
  assert.ok(!p.file.includes("stratege"));
  p.voter(null);
  assert.equal(p.decisionCourante()?.alias, "stratege");
  p.jouer({ id: "non", cibles: [] });
  assert.equal(p.joueur("j2").memoire.loupAvecLui, false);
});

/* ---------- Skinwalker ---------- */

/** Joue la nuit en cours jusqu'à la carte demandée, en passant les autres. */
function jouerJusqua(p: Partie, alias: string) {
  while (p.decisionCourante() && p.decisionCourante()?.alias !== alias) p.passer();
}

test("Skinwalker : nuit 2, il tue, prend la carte, la joue, et la Voyante la voit", () => {
  const p = partieAvec(["loup", "skinwalker", "sorciere", "voyante", "villageois", "villageois", "villageois"]);
  assert.ok(!p.file.includes("skinwalker"));

  allerALaNuit(p, 2);
  jouerJusqua(p, "skinwalker");
  p.jouer({ id: "tuer", cibles: ["j2"] });
  assert.equal(p.joueur("j2").vivant, false);
  assert.equal(p.carteImitee(p.joueur("j1")), "sorciere");
  // La Sorcière (130) joue après lui : c'est lui qui la joue, potions neuves.
  assert.equal(p.decisionCourante()?.porteurs[0].id, "j1");
  assert.equal(p.joueur("j1").memoire.potionMort, true);

  allerALaNuit(p, 3);
  jouerJusqua(p, "voyante");
  p.jouer({ id: "sonder", cibles: ["j1"] });
  assert.ok(p.infos.some(i => i.texte === "J1 est Sorcière."));
});

test("Skinwalker : victime protégée par le Salvateur, rien cette nuit ni la suivante", () => {
  const p = partieAvec(["loup", "skinwalker", "salvateur", "villageois", "villageois", "villageois"]);
  allerALaNuit(p, 2);
  jouerJusqua(p, "salvateur");
  p.jouer({ id: "proteger", cibles: ["j3"] });
  jouerJusqua(p, "skinwalker");
  p.jouer({ id: "tuer", cibles: ["j3"] });
  assert.equal(p.joueur("j3").vivant, true);

  allerALaNuit(p, 3);
  jouerJusqua(p, "skinwalker");
  assert.deepEqual(p.decisionCourante()?.decision.choix, []);
});

test("Skinwalker : vivant, il vole la victoire du village", () => {
  const p = partieAvec(["loup", "skinwalker", "villageois"]);
  donnerTag(p, p.joueur("j0"), "mort", { cause: "vote" });
  assert.equal(verifierVictoire(p), "Le skinwalker (il vole la victoire du village)");
  donnerTag(p, p.joueur("j1"), "mort", { cause: "vote" });
  assert.equal(verifierVictoire(p), "Le village");
});

test("Skinwalker : il vole aussi la victoire du Bâtisseur, raison affichée, même Bâtisseur mort", () => {
  // La partie d'essai : un Stratège à la maison renforcée, un loup et le Skinwalker survivent.
  const p = partieAvec(["stratege", "loup", "skinwalker", "batisseur"]);
  donnerTag(p, p.joueur("j0"), "renforce");
  donnerTag(p, p.joueur("j3"), "mort", { cause: "vote" });
  assert.equal(verifierVictoire(p), "Le skinwalker (il vole la victoire du village : toutes les maisons sont renforcées)");
});

/* ---------- Conquistador ---------- */

test("Conquistador : une seule balle, qui tue même un joueur protégé", () => {
  const p = partieAvec(["loup", "conquistador", "salvateur", "villageois", "villageois", "villageois"]);
  jouerJusqua(p, "salvateur");
  p.jouer({ id: "proteger", cibles: ["j3"] });
  jouerJusqua(p, "conquistador");
  p.jouer({ id: "tirer", cibles: ["j3"] });
  assert.equal(p.joueur("j3").vivant, false); // une balle n'est pas une morsure

  allerALaNuit(p, 2);
  jouerJusqua(p, "conquistador");
  assert.deepEqual(p.decisionCourante()?.decision.choix, []); // plus de balle
});

test("Conquistador : la victime avait des fèves de cacao, il les récupère, mais pas sa balle", () => {
  const p = partieAvec(["loup", "conquistador", "marchand", "villageois", "villageois", "villageois"]);
  jouerJusqua(p, "conquistador");
  p.jouer({ id: "tirer", cibles: ["j2"] });
  assert.equal(p.joueur("j2").vivant, false);
  assert.ok(p.aTag(p.joueur("j1"), "or"), "les fèves passent à son tueur, comme pour tout le monde");

  allerALaNuit(p, 2);
  jouerJusqua(p, "conquistador");
  assert.deepEqual(p.decisionCourante()?.decision.choix, [], "la balle ne revient plus");
});

const TABLE_CONQUISTADOR = ["loup", "conquistador", "villageois", "villageois", "villageois", "villageois"];

/** Le premier jour, `maire` élu, jusqu'à l'écran du vote. */
function voteDuPremierJour(roles: string[], maire: string): Partie {
  const p = partieAvec(roles);
  while (p.decisionCourante()) p.passer();
  p.leverLeJour();
  p.suiteDeLAube();
  p.elire(maire);
  p.ouvrirEvenement("soleil");
  p.appliquerEvenement();
  p.ouvrirDebat();
  p.ouvrirVote();
  return p;
}

/** La nuit suivante, les loups mordent `cible`. */
function loupsMordent(p: Partie, cible: string) {
  p.nuitSuivante();
  jouerJusqua(p, "loup");
  p.jouer({ id: "devorer", cibles: [cible] });
}

test("Conquistador voté avec sa balle : il prend le maire en otage, et personne ne peut plus les voter", () => {
  const p = voteDuPremierJour(TABLE_CONQUISTADOR, "j2");
  p.voter("j1");
  assert.equal(p.joueur("j1").vivant, true, "il ne meurt pas");
  assert.deepEqual(p.joueursAvecTag("garde").map(j => j.id), ["j1", "j2"]);
  assert.ok(p.aTag(p.joueur("j2"), "otage"));
  assert.ok(infosDe(p).some(t => t.includes("prend J2, le maire, en otage")));
  assert.throws(() => p.voter("j2"), /garde du conquistador/);
  // Rien ne les atteint, même ce qui ne vient pas d'une carte (chagrin, poison d'un événement…).
  donnerTag(p, p.joueur("j2"), "mort", { cause: "chagrin", source: "j5" });
  assert.equal(p.joueur("j2").vivant, true);
  assert.equal(p.joueur("j1").memoire.balle, true, "ce n'est pas une carte : il ne tire pas");
});

test("Conquistador otage : le maire pris en otage ne fait pas son rôle", () => {
  const p = voteDuPremierJour(["loup", "conquistador", "voyante", "villageois", "villageois", "villageois"], "j2");
  p.voter("j1");
  p.nuitSuivante();
  jouerJusqua(p, "voyante");
  const voyante = p.decisionCourante()!;
  assert.deepEqual(voyante.decision.choix, [], "aucune option : il passe");
  assert.match(voyante.decision.message ?? "", /pris en otage/);
});

test("Conquistador otage : la première carte qui attaque fait tonner le bâton de foudre, puis il est emprisonné", () => {
  const p = voteDuPremierJour(TABLE_CONQUISTADOR, "j2");
  p.voter("j1");
  loupsMordent(p, "j2");
  assert.ok(!p.aTag(p.joueur("j2"), "mordu"), "la morsure échoue");
  assert.equal(p.joueur("j1").memoire.balle, false, "la balle est partie");
  assert.deepEqual(p.joueursAvecTag("tonnerre").map(j => j.id), ["j1", "j2"]);
  assert.ok(p.infos.some(i => i.pour === "j1" && i.texte.includes("bâton de foudre")), "l'oracle l'annonce tout de suite");
  assert.ok(!p.ciblesPossibles("un_joueur").some(j => ["j1", "j2"].includes(j.id)), "intouchables jusqu'à l'aube");

  while (p.decisionCourante()) p.passer();
  p.leverLeJour();
  assert.equal(p.joueur("j2").vivant, true);
  assert.deepEqual(p.joueursAvecTag("garde"), [], "la garde est terminée");
  assert.deepEqual(p.joueursAvecTag("prisonnier").map(j => j.id), ["j1"]);
  assert.ok(p.aTag(p.joueur("j2"), "maire"), "l'otage libéré reste maire");
  assert.ok(p.rappelsDuVote().some(r => r.includes("J1 est en prison")));
});

test("Conquistador maire voté : il s'enferme seul dans son palais, puis, emprisonné, perd son écharpe", () => {
  const p = voteDuPremierJour(TABLE_CONQUISTADOR, "j1");
  p.voter("j1");
  assert.deepEqual(p.joueursAvecTag("garde").map(j => j.id), ["j1"]);
  assert.deepEqual(p.joueursAvecTag("otage"), []);
  loupsMordent(p, "j1");
  while (p.decisionCourante()) p.passer();
  p.leverLeJour();
  assert.equal(p.joueur("j1").vivant, true);
  assert.ok(p.aTag(p.joueur("j1"), "prisonnier"));
  assert.equal(p.aBesoinDUnMaire(), true, "le village élira un nouveau maire");
});

/* ---------- Sourcier ---------- */

/** Message du Sourcier la nuit n (nuit paire : celle du résultat). */
function resultatDuSourcier(p: Partie, n: number): string {
  allerALaNuit(p, n);
  jouerJusqua(p, "sourcier");
  const courante = p.decisionCourante();
  assert.deepEqual(courante?.decision.choix, []); // nuit paire : aucun test, seulement le résultat
  return courante?.decision.message ?? "";
}

/** Teste un joueur la nuit n (nuit impaire). */
function testerAvecLeSourcier(p: Partie, n: number, id: string) {
  allerALaNuit(p, n);
  jouerJusqua(p, "sourcier");
  p.jouer({ id: "tester", cibles: [id] });
}

test("Sourcier : résultat la nuit suivante, sur la table des vivants, par le plus court côté", () => {
  // Sièges : j0 sourcier, j4 loup, j7 skinwalker. De j1 : loup à 3, skinwalker à 2 en passant par j0.
  const p = partieAvec(["sourcier", "villageois", "villageois", "villageois", "loup", "villageois", "villageois", "skinwalker"]);
  p.jouer({ id: "tester", cibles: ["j1"] }); // nuit 1
  assert.ok(!p.infos.some(i => i.pour === "j0")); // rien cette nuit

  // J2 et J3 meurent : leurs sièges ne comptent plus, le loup devient voisin de J1.
  donnerTag(p, p.joueur("j2"), "mort", { cause: "vote" });
  donnerTag(p, p.joueur("j3"), "mort", { cause: "vote" });
  assert.match(resultatDuSourcier(p, 2), /J1 est à 1 place du non-villageois/);
});

test("Sourcier : 0 si le testé est le dernier non-villageois ; rien s'il est mort entre-temps", () => {
  const p = partieAvec(["sourcier", "villageois", "villageois", "villageois", "loup", "villageois", "villageois", "skinwalker"]);
  testerAvecLeSourcier(p, 3, "j4"); // le loup : il ne compte pas pour lui-même
  donnerTag(p, p.joueur("j7"), "mort", { cause: "vote" });
  assert.match(resultatDuSourcier(p, 4), /J4 est à 0 place du non-villageois/);

  testerAvecLeSourcier(p, 5, "j5");
  donnerTag(p, p.joueur("j5"), "mort", { cause: "vote" });
  assert.match(resultatDuSourcier(p, 6), /J5 est mort : le sourcier n'apprend rien/);
});

/* ---------- Hurleur ---------- */

test("Hurleur : chaque carte qui le vise la nuit est annoncée à l'aube, regard compris", () => {
  const p = partieAvec(["loup", "hurleur", "voyante", "salvateur", "villageois", "villageois"]);
  jouerJusqua(p, "voyante");
  p.jouer({ id: "sonder", cibles: ["j1"] });
  p.jouer({ id: "proteger", cibles: ["j1"] });
  p.jouer({ id: "devorer", cibles: ["j4"] }); // pas lui : pas de hurlement
  const hurlements = p.infosPubliques(["nuit"]);
  assert.equal(hurlements.length, 2);
  assert.equal(hurlements[0], "Un hurlement dans la nuit : le Hurleur a été visé par Voyante (« Sonder »).");
  assert.equal(hurlements[1], "Un hurlement dans la nuit : le Hurleur a été visé par Salvateur (« Protéger »).");
});

/* ---------- Événements : tirage, remplacement, validation, minuteur ---------- */

/** Une partie au jour 1, maire élu (j1), prête pour l'événement. */
function jourAvecMaire(): Partie {
  const p = partieAvec(["loup", "villageois", "villageois", "villageois", "villageois"]);
  p.passer(); // loups
  p.leverLeJour();
  p.suiteDeLAube();
  assert.equal(p.phase, "election");
  p.elire("j1");
  assert.equal(p.phase, "evenement");
  return p;
}

test("Événement : aucun effet au tirage ; « Un autre » ne laisse rien derrière lui", () => {
  const p = jourAvecMaire();
  p.ouvrirEvenement("benediction");
  assert.deepEqual(p.joueursAvecTag("protege"), []); // tirée, pas encore appliquée

  p.autreEvenement();
  assert.notEqual(p.evenement?.alias, "benediction");
  assert.deepEqual(p.joueursAvecTag("protege"), []);
});

test("Événement : « Passer » force Soleil, et le débat attend la validation", () => {
  const p = jourAvecMaire();
  p.passerEvenement();
  assert.equal(p.evenement?.alias, "soleil");
  assert.throws(() => p.ouvrirDebat(), /Validez d'abord/);

  p.appliquerEvenement();
  assert.throws(() => p.autreEvenement(), /déjà eu lieu/);
  p.ouvrirDebat();
  assert.equal(p.phase, "debat");
});

test("Sablier : 8 min, le temps restant devient le débat du lendemain, sans autre événement", () => {
  const p = jourAvecMaire();
  p.ouvrirEvenement("sablier");
  assert.equal(p.dureeDuDebat(5), 8);
  p.appliquerEvenement();
  p.ouvrirDebat();
  p.ouvrirVote(125); // 2 min 05 restantes
  p.voter("j2");     // élimine un villageois (le loup j0 reste : la partie continue)
  p.nuitSuivante();
  p.passer();        // loups
  p.leverLeJour();
  p.suiteDeLAube();

  assert.equal(p.evenement?.alias, "sablier-suite");
  assert.equal(Math.round(p.dureeDuDebat(5)! * 60), 125);
  assert.throws(() => p.autreEvenement(), /ni remplacé ni passé/);
  assert.throws(() => p.passerEvenement(), /ni remplacé ni passé/);
});

test("Sablier : le second débat d'une plaidoirie ne change pas le report", () => {
  const p = jourAvecMaire();
  donnerTag(p, p.joueur("j2"), "or");
  p.ouvrirEvenement("sablier");
  p.appliquerEvenement();
  p.ouvrirDebat();
  p.ouvrirVote(300);
  p.voter("j2");          // il paie : nouveau débat
  assert.equal(p.phase, "debat");
  p.ouvrirVote(10);
  assert.equal(p.reportDuSablier, 300);
});

test("Soleil : le débat garde la durée réglée par l'oracle", () => {
  const p = jourAvecMaire();
  p.passerEvenement();
  assert.equal(p.dureeDuDebat(5), 5); // Soleil : le réglage de l'oracle
});

/* ---------- Les événements un par un ---------- */

/** Jour 1 avec un maire, puis l'événement demandé, désigné sur cible si fourni. */
function jourAvecEvenement(roles: string[], alias: string, cible?: string): Partie {
  const p = partieAvec(roles);
  while (p.decisionCourante()) p.passer(); // toute la nuit 1
  p.leverLeJour();
  p.suiteDeLAube();
  p.elire("j1");
  p.ouvrirEvenement(alias);
  p.appliquerEvenement(); // avec choix : ses options apparaissent ; sans choix : son effet a lieu
  if (cible) p.jouer({ id: "designer", cibles: [cible] });
  return p;
}

const SIMPLE = ["loup", "villageois", "villageois", "villageois", "villageois"];

test("Événement avec choix : le maire désigne, mais jamais lui-même", () => {
  const p = partieAvec(SIMPLE);
  while (p.decisionCourante()) p.passer();
  p.leverLeJour();
  p.suiteDeLAube();
  p.elire("j1");
  p.ouvrirEvenement("sauf-conduit");
  assert.equal(p.decisionCourante(), undefined, "ses choix n'apparaissent qu'une fois l'événement validé");
  p.appliquerEvenement();

  const courante = p.decisionCourante();
  assert.equal(courante?.evenement, true);
  assert.equal(courante?.titre, "Asile du temple");
  assert.equal(courante?.moi?.id, "j1");
  const cibles = p.ciblesPossibles("un_autre", courante?.moi, courante?.porteurs).map(j => j.id);
  assert.ok(!cibles.includes("j1"));

  // Validé, il ne se remplace plus : « Un autre » et « Passer (Inti rayonne) » sont avant la validation.
  assert.throws(() => p.autreEvenement(), /commencé/);
});

test("Événement : l'oracle peut choisir lui-même l'événement du jour, parmi ceux possibles", () => {
  const p = jourAvecMaire();
  p.ouvrirEvenement("benediction");
  p.choisirLEvenement("sauf-conduit");
  assert.equal(p.evenement?.alias, "sauf-conduit");
  assert.ok(!p.evenementsPossibles().some(e => e.alias === "roulotte-malefique"), "sans loup mort, pas de roulotte maléfique");
  assert.throws(() => p.choisirLEvenement("roulotte-malefique"), /impossible/);
});

test("Sauf-conduit : refusé au vote, même pour le second vote d'une plaidoirie", () => {
  const p = jourAvecEvenement(SIMPLE, "sauf-conduit", "j2");
  p.ouvrirDebat();
  p.ouvrirVote();
  assert.ok(p.rappelsDuVote().some(r => r.includes("J2 a trouvé asile au temple")));
  assert.throws(() => p.voter("j2"), /asile au temple/);
  assert.equal(p.phase, "vote"); // rien n'a changé, l'oracle peut recliquer
  p.voter("j3");
  assert.equal(p.joueur("j3").vivant, false);
});

test("Soupçon : rappel au vote, avec le nom du maire", () => {
  const p = jourAvecEvenement(SIMPLE, "soupcon", "j2");
  assert.ok(p.rappelsDuVote().includes("J2 part avec 2 voix contre lui ; le maire (J1) ne vote pas."));
});

test("Bénédiction : protégé comme par le Salvateur, même s'il l'avait été la veille", () => {
  const p = partieAvec(["loup", "villageois", "villageois", "salvateur", "villageois"]);
  // Nuit 1 : le Salvateur protège j2.
  while (p.decisionCourante()?.alias !== "salvateur") p.passer();
  p.jouer({ id: "proteger", cibles: ["j2"] });
  while (p.decisionCourante()) p.passer();
  p.leverLeJour();
  assert.ok(p.aTag(p.joueur("j2"), "protege_hier"));

  p.suiteDeLAube();
  p.elire("j1");
  p.ouvrirEvenement("benediction");
  p.appliquerEvenement();
  p.jouer({ id: "designer", cibles: ["j2"] });
  assert.ok(p.aTagDe(p.joueur("j2"), "protege", "salvateur"));
  assert.ok(!p.aTag(p.joueur("j2"), "protege_hier"));

  // La nuit suivante, les loups ne peuvent pas le dévorer.
  p.ouvrirDebat();
  p.ouvrirVote();
  p.voter(null);
  p.nuitSuivante();
  while (p.decisionCourante()?.alias !== "loup") p.passer();
  p.jouer({ id: "devorer", cibles: ["j2"] });
  while (p.decisionCourante()) p.passer();
  p.leverLeJour();
  assert.equal(p.joueur("j2").vivant, true);
  assert.ok(p.aTag(p.joueur("j2"), "protege_hier")); // comme après une vraie protection
});

test("Passation : un seul maire", () => {
  const p = jourAvecEvenement(SIMPLE, "passation", "j3");
  assert.deepEqual(p.joueursAvecTag("maire").map(j => j.id), ["j3"]);
});

test("Contagion : la personne désignée meurt à la 2e aube", () => {
  const p = jourAvecEvenement(SIMPLE, "contagion", "j2");
  aube(p);
  assert.equal(p.joueur("j2").vivant, true);
  aube(p);
  assert.equal(p.joueur("j2").vivant, false);
  assert.ok(p.morts(0).some(m => m.joueur.id === "j2" && m.cause === "peste"));
});

test("Clair de lune : la Voyante et le Loup voyante ne voient que le joueur éclairé", () => {
  const p = jourAvecEvenement(["loup-voyante", "villageois", "voyante", "villageois", "villageois"], "clair-de-lune", "j3");
  p.ouvrirDebat();
  p.ouvrirVote();
  p.voter(null);
  p.nuitSuivante();

  while (p.decisionCourante()?.alias !== "voyante") p.passer();
  assert.deepEqual(p.decisionCourante()?.decision.choix.map(c => c.id), ["sonder-eclaire"]);
  p.jouer({ id: "sonder-eclaire", cibles: [] });
  assert.ok(p.infos.some(i => i.pour === "j2" && i.texte === "J3 est Villageois."));

  assert.equal(p.decisionCourante()?.alias, "loup-voyante");
  p.jouer({ id: "sonder-eclaire", cibles: [] });
  assert.ok(p.infos.some(i => i.pour === "j0" && i.texte === "J3 est Villageois."));
});

test("Clair de lune : le Hurleur éclairé hurle quand la Voyante le sonde", () => {
  const p = jourAvecEvenement(["loup", "villageois", "voyante", "hurleur", "villageois"], "clair-de-lune", "j3");
  p.joueur("j3").nom = "Sonde"; // le bouton dira « Sonder Sonde » : seul le dernier « Sonde » doit partir
  p.ouvrirDebat();
  p.ouvrirVote();
  p.voter(null);
  p.nuitSuivante();

  while (p.decisionCourante()?.alias !== "voyante") p.passer();
  p.jouer({ id: "sonder-eclaire", cibles: [] });
  assert.ok(p.infos.some(i => i.pour === "j2" && i.texte === "Sonde est Hurleur."));
  // Jamais de nom, même si le Clair de lune permet de deviner qui est le Hurleur.
  assert.deepEqual(p.infosPubliques(["nuit"]), ["Un hurlement dans la nuit : le Hurleur a été visé par Voyante (« Sonder »)."]);
});

test("Marché noir : la Sorcière retrouve ses potions, le tag ne traîne chez personne", () => {
  const p = partieAvec(["loup", "villageois", "sorciere", "villageois", "villageois"]);
  p.joueur("j2").memoire.potionVie = false;
  p.joueur("j2").memoire.potionMort = false;
  while (p.decisionCourante()) p.passer();
  p.leverLeJour();
  p.suiteDeLAube();
  p.elire("j1");
  p.ouvrirEvenement("marche-noir");
  p.appliquerEvenement();

  assert.equal(p.joueur("j2").memoire.potionVie, true);
  assert.equal(p.joueur("j2").memoire.potionMort, true);
  assert.deepEqual(p.joueursAvecTag("recharge"), []);
});

test("Urgence et Trêve : 2 minutes, puis pas de minuteur", () => {
  assert.equal(jourAvecEvenement(SIMPLE, "urgence").dureeDuDebat(5), 2);
  assert.equal(jourAvecEvenement(SIMPLE, "treve").dureeDuDebat(5), null);
});

test("Animations : aucun effet, la validation suffit", () => {
  for (const alias of ["baillon", "tenebres", "carnaval", "baton-de-parole", "murmures", "bouche-cousue"]) {
    const p = jourAvecEvenement(SIMPLE, alias);
    assert.equal(p.evenementApplique, true, alias);
    assert.equal(p.dureeDuDebat(5), 5, alias);
  }
});

/* ---------- Ancien éliminé par le village ---------- */

test("Ancien voté : les villageois perdent leurs pouvoirs jusqu'à la fin de la partie, pas le Fou", () => {
  const p = partieAvec(["loup", "ancien", "voyante", "chasseur", "villageois", "fou"]);
  p.voter("j1");
  assert.deepEqual(p.joueursAvecTag("impuissant").map(j => j.id), ["j2", "j3", "j4"]);
  assert.ok(!p.aTag(p.joueur("j0"), "impuissant"));
  assert.ok(!p.aTag(p.joueur("j5"), "impuissant"), "le Fou n'est pas villageois");

  // Le Chasseur, éliminé ensuite, ne tire pas.
  p.voter("j3");
  assert.equal(p.decisionCourante(), undefined);

  // Nuit suivante : la Voyante ne peut que passer, les loups dévorent normalement.
  p.nuitSuivante();
  assert.equal(p.decisionCourante()?.alias, "voyante");
  assert.deepEqual(p.decisionCourante()?.decision.choix, []);
  p.passer();
  assert.deepEqual(p.decisionCourante()?.decision.choix.map(c => c.id), ["devorer"]);

  // Le tag ne s'en va pas à l'aube.
  p.passer();
  p.leverLeJour();
  assert.ok(p.aTag(p.joueur("j2"), "impuissant"));
});

test("Ancien voté : les hybrides perdent leurs pouvoirs même côté loups ; Aberration et Skinwalker les gardent", () => {
  const p = partieAvec(["loup", "ancien", "faux-parleur", "pretre-impur", "rat-garou", "aberration", "skinwalker", "villageois"]);
  p.voter("j1");
  assert.deepEqual(p.joueursAvecTag("impuissant").map(j => j.id), ["j2", "j3", "j4", "j7"]);
});

test("Ancien voté : le Faux Parleur perd sa seconde vie", () => {
  const p = partieAvec(["loup", "ancien", "faux-parleur", "villageois", "villageois", "villageois"]);
  p.voter("j1");
  donnerTag(p, p.joueur("j2"), "mort", { cause: "mordu" });
  assert.equal(p.joueur("j2").vivant, false);
});

test("Ancien voté : un Prêtre déjà mort ne peut plus chuchoter (il reçoit aussi « sans pouvoir »)", () => {
  const p = partieAvec(["loup", "ancien", "pretre", "villageois", "villageois", "villageois"]);
  donnerTag(p, p.joueur("j2"), "mort", { cause: "poison" });
  p.voter("j1");
  assert.ok(p.aTag(p.joueur("j2"), "impuissant"));
});

/* Sans pouvoir, les pouvoirs qui agissent tout de suite (sans file d'attente) sont bloqués aussi. */

test("Sans pouvoir : le Rat éliminé par le village ne donne pas la peste au maire", () => {
  const p = partieAvec(["loup", "rat", "villageois", "villageois", "villageois"]);
  donnerTag(p, p.joueur("j2"), "maire");
  donnerTag(p, p.joueur("j1"), "impuissant");
  p.voter("j1");
  assert.equal(p.joueur("j1").vivant, false);
  assert.ok(!p.aTag(p.joueur("j2"), "peste"));
});

test("Sans pouvoir : le Hurleur ne hurle plus", () => {
  const p = partieAvec(["loup", "hurleur", "voyante", "villageois", "villageois", "villageois"]);
  donnerTag(p, p.joueur("j1"), "impuissant");
  jouerJusqua(p, "voyante");
  p.jouer({ id: "sonder", cibles: ["j1"] });
  assert.deepEqual(p.infosPubliques(["nuit"]), []);
});

test("Sans pouvoir : le Paysan dévoré ne blesse pas les loups", () => {
  const p = partieAvec(["loup", "loup", "paysan", "villageois", "villageois", "villageois"]);
  donnerTag(p, p.joueur("j2"), "impuissant");
  p.jouer({ id: "devorer", cibles: ["j2"] });
  p.leverLeJour();
  assert.equal(p.joueur("j2").vivant, false);
  assert.deepEqual(p.joueursAvecTag("blesse"), []);
});

test("Sans pouvoir : plus de rappel du Stratège au vote", () => {
  const p = partieAvec(["loup", "stratege", "villageois", "villageois", "villageois"]);
  donnerTag(p, p.joueur("j1"), "impuissant");
  assert.ok(!p.rappelsDuVote().some(r => r.includes("stratège")));
});

test("Ancien tué autrement que par le vote : personne ne perd ses pouvoirs", () => {
  const p = partieAvec(["loup", "ancien", "voyante", "villageois"]);
  donnerTag(p, p.joueur("j1"), "mort", { cause: "poison" });
  assert.equal(p.joueur("j1").vivant, false);
  assert.deepEqual(p.joueursAvecTag("impuissant"), []);
});

/* ---------- Ultimatum et Coup double ---------- */

/** Deux loups (j0, j2), maire j1 ; l'événement est validé et le vote ouvert. */
function voteAvecEvenement(alias: string): Partie {
  const p = jourAvecEvenement(["loup", "villageois", "loup", "villageois", "villageois", "villageois"], alias);
  p.ouvrirDebat();
  p.ouvrirVote();
  return p;
}

test("Ultimatum : un villageois éliminé, le maire meurt ; un loup éliminé, il vit", () => {
  const p = voteAvecEvenement("ultimatum");
  assert.ok(p.rappelsDuVote()[0].startsWith("Jugement d'Inti"));
  p.voter("j3");
  assert.deepEqual(p.morts().map(m => [m.joueur.id, m.cause]), [["j3", "vote"], ["j1", "ultimatum"]]);
  assert.ok(p.infosPubliques(["resultat_vote"])[0].includes("J1, le maire"));

  const q = voteAvecEvenement("ultimatum");
  q.voter("j0");
  assert.equal(q.joueur("j1").vivant, true);
});

test("Ultimatum : personne n'est éliminé, le maire meurt aussi", () => {
  const p = voteAvecEvenement("ultimatum");
  p.voter(null);
  assert.equal(p.joueur("j1").vivant, false);
});

test("Ultimatum : le vote racheté par l'or ne compte pas, seul le second vote décide", () => {
  const p = voteAvecEvenement("ultimatum");
  donnerTag(p, p.joueur("j3"), "or");
  p.voter("j3");                 // il paie : plaidoirie
  assert.equal(p.joueur("j1").vivant, true);
  p.ouvrirVote();
  p.voter("j2");                 // un loup
  assert.equal(p.joueur("j1").vivant, true);
});

test("Coup double : un loup éliminé ouvre UN second vote", () => {
  const p = voteAvecEvenement("coup-double");
  p.voter("j3");                 // un villageois : rien
  assert.equal(p.peutRevoter, false);

  const q = voteAvecEvenement("coup-double");
  q.voter("j0");                 // un loup
  assert.equal(q.peutRevoter, true);
  q.revoter();
  assert.equal(q.phase, "vote");
  q.voter("j2");                 // encore un loup : pas de troisième vote
  assert.equal(q.peutRevoter, false);
  assert.throws(() => q.revoter(), /Aucun second vote/);
});

/* ---------- Aberration ---------- */

test("Aberration : elle horrifie, et des loups tous horrifiés ne mangent plus", () => {
  const p = partieAvec(["aberration", "loup", "villageois", "villageois"]);
  assert.equal(p.decisionCourante()?.alias, "aberration");
  p.jouer({ id: "horrifier", cibles: ["j1"] });
  assert.ok(p.aTag(p.joueur("j1"), "horrifie"));

  assert.equal(p.decisionCourante()?.alias, "loup");
  assert.deepEqual(p.decisionCourante()?.decision.choix, []);
});

test("Aberration : villageois tous horrifiés, le village ne peut pas voter", () => {
  const p = partieAvec(["aberration", "loup", "villageois", "villageois"]);
  donnerTag(p, p.joueur("j2"), "horrifie");
  assert.equal(p.voteImpossible(), undefined); // j3 n'est pas horrifié
  donnerTag(p, p.joueur("j3"), "horrifie");

  assert.ok(p.rappelsDuVote().some(r => r.includes("ne peut pas voter")));
  assert.throws(() => p.voter("j1"), /ne peut pas voter/);
  p.voter(null); // « Personne n'est éliminé » reste possible
  assert.equal(p.phase, "resultat_vote");
});

test("Aberration : la Voyante qui voit sa carte devient catatonique, puis meurt à l'aube", () => {
  const p = partieAvec(["aberration", "loup", "voyante", "villageois", "villageois"]);
  p.passer(); // Aberration
  p.jouer({ id: "sonder", cibles: ["j0"] });
  assert.ok(p.aTag(p.joueur("j2"), "catatonique"));
  assert.ok(!p.infos.some(i => i.pour === "j2"));

  // Catatonique : elle ne réagit plus à rien cette nuit (tag bloquant).
  p.mettreEnAttente("voyante", p.joueur("j2"));
  assert.deepEqual(p.attente, []);

  p.passer(); // loups
  p.leverLeJour();
  assert.deepEqual(p.morts().map(m => [m.joueur.id, m.cause]), [["j2", "horreur"]]);
});

test("Aberration morte : plus personne n'est horrifié", () => {
  const p = partieAvec(["aberration", "loup", "villageois", "villageois"]);
  donnerTag(p, p.joueur("j1"), "horrifie");
  donnerTag(p, p.joueur("j2"), "horrifie");
  donnerTag(p, p.joueur("j0"), "mort", { cause: "vote" });
  assert.deepEqual(p.joueurs.filter(j => p.aTag(j, "horrifie")), []);
});

test("Aberration : protégée par le Salvateur, la vision du Loup voyante échoue sans le tuer", () => {
  const p = partieAvec(["aberration", "loup-voyante", "salvateur", "villageois"]);
  p.passer(); // Aberration
  p.jouer({ id: "proteger", cibles: ["j0"] });
  p.jouer({ id: "sonder", cibles: ["j0"] });
  assert.equal(p.joueur("j1").vivant, true);
});

test("Aberration : vivante, personne d'autre ne gagne ; tous horrifiés, elle gagne", () => {
  const p = partieAvec(["aberration", "loup", "loup", "villageois"]);
  assert.equal(verifierVictoire(p), undefined); // 2 loups contre 1 : les loups auraient gagné

  for (const id of ["j1", "j2", "j3"]) donnerTag(p, p.joueur(id), "horrifie");
  assert.equal(verifierVictoire(p), "L'aberration");

  // Morte, les règles habituelles reprennent.
  donnerTag(p, p.joueur("j0"), "mort", { cause: "vote" });
  assert.equal(verifierVictoire(p), "Les loups-garous");
});

/* ---------- Loup-démon ---------- */

test("Loup-démon : brûlé au vote, il possède un villageois qui devient Loup-Garou", () => {
  const p = partieAvec(["loup-demon", "loup", "villageois", "voyante", "fou"], { aleatoire: () => 0 });
  p.voter("j0");
  // Seuls les villageois (camp village) peuvent être possédés : ni le loup, ni le Fou.
  const possedes = p.joueurs.filter(j => p.aTag(j, "possede"));
  assert.deepEqual(possedes.map(j => j.id), ["j2"]);
  assert.equal(p.joueur("j2").role, "loup");
  assert.ok(p.porteursDe("loup").some(j => j.id === "j2"));
  assert.ok(p.infos.some(i => i.pour === "j2" && i.texte.includes("possédé")));
});

test("Loup-démon : dernier loup brûlé par le village, la possession empêche la victoire du village", () => {
  const p = partieAvec(["loup-demon", "villageois", "voyante", "chasseur"], { aleatoire: () => 0 });
  p.voter("j0");
  // Un villageois est devenu Loup-Garou AVANT la vérification de victoire (nuitSuivante).
  assert.equal(p.joueur("j1").role, "loup");
  assert.equal(verifierVictoire(p), undefined);
  p.nuitSuivante();
  assert.equal(p.vainqueur, undefined);
  assert.equal(p.phase, "nuit");
});

test("Loup-démon : dernier loup, mais plus aucun villageois à posséder, le village gagne", () => {
  // Le Fou n'est pas du camp du village : il ne peut pas être possédé.
  const p = partieAvec(["loup-demon", "fou"], { aleatoire: () => 0 });
  p.voter("j0");
  assert.deepEqual(p.joueurs.filter(j => p.aTag(j, "possede")), []);
  assert.equal(verifierVictoire(p), "Le village");
});

test("Loup-démon : tué autrement que par le vote, personne n'est possédé", () => {
  const p = partieAvec(["loup-demon", "loup", "villageois", "voyante"]);
  donnerTag(p, p.joueur("j0"), "mort", { cause: "poison" });
  assert.equal(p.joueur("j0").vivant, false);
  assert.deepEqual(p.joueurs.filter(j => p.aTag(j, "possede")), []);
  assert.equal(p.joueur("j2").role, "villageois");
});

test("Loup-démon : rachète son vote avec l'or, personne n'est possédé", () => {
  const p = partieAvec(["loup-demon", "loup", "villageois", "voyante"]);
  donnerTag(p, p.joueur("j0"), "or");
  p.voter("j0");
  assert.equal(p.phase, "debat");
  assert.deepEqual(p.joueurs.filter(j => p.aTag(j, "possede")), []);
});

/* ---------- Loup barbare ---------- */

test("Loup barbare : il ne se réveille pas avec la meute, et reste caché sans erreur du village", () => {
  const p = partieAvec(["loup", "loup-barbare", "villageois", "villageois", "villageois"]);
  assert.deepEqual(p.porteursDe("loup").map(j => j.id), ["j0"]);
  assert.deepEqual(p.file.filter(a => a === "loup" || a === "loup-barbare"), ["loup", "loup-barbare"]);
  p.passer(); // loups
  assert.equal(p.decisionCourante()?.alias, "loup-barbare");
  assert.deepEqual(p.decisionCourante()?.decision.choix, []);
});

test("Loup barbare : le village élimine un innocent, il mord la nuit suivante, une seule fois", () => {
  // 6 villageois : la partie ne doit pas finir avant la 3e nuit.
  const p = partieAvec(["loup", "loup-barbare", "villageois", "villageois", "villageois", "villageois", "villageois", "villageois"]);
  p.voter("j2"); // un villageois
  p.nuitSuivante();
  p.jouer({ id: "devorer", cibles: ["j3"] }); // la meute
  assert.equal(p.decisionCourante()?.alias, "loup-barbare");
  p.jouer({ id: "mordre", cibles: ["j4"] });
  p.leverLeJour();
  assert.deepEqual(p.morts().map(m => m.joueur.id).sort(), ["j3", "j4"]);

  // La nuit d'après, sans nouvelle erreur du village : plus de morsure.
  p.voter(null);
  p.nuitSuivante();
  p.passer(); // loups
  assert.deepEqual(p.decisionCourante()?.decision.choix, []);
});

test("Loup barbare : un loup éliminé par le village ne lui donne rien", () => {
  const p = partieAvec(["loup", "loup", "loup-barbare", "villageois", "villageois", "villageois"]);
  p.voter("j0");
  p.nuitSuivante();
  p.passer(); // loups
  assert.equal(p.decisionCourante()?.alias, "loup-barbare");
  assert.deepEqual(p.decisionCourante()?.decision.choix, []);
});

/* ---------- Loup salamandre ---------- */

test("Loup salamandre : l'ignifuge ressort indemne des flammes, et le village apprend qu'un loup l'a protégé", () => {
  const p = partieAvec(["loup-salamandre", "villageois", "villageois", "villageois", "villageois"]);
  p.jouer({ id: "ignifuger", cibles: ["j2"] });
  p.passer(); // loups
  p.leverLeJour();
  assert.ok(p.aTag(p.joueur("j2"), "ignifuge")); // a survécu à l'aube

  p.voter("j2");
  assert.equal(p.joueur("j2").vivant, true);
  assert.equal(p.phase, "resultat_vote");
  assert.ok(p.infosPubliques(["resultat_vote"])[0].includes("J2 entre dans les flammes et en ressort indemne"));
});

test("Loup salamandre : l'or se rachète d'abord ; la salamandre n'agit qu'au vote final", () => {
  const p = partieAvec(["loup-salamandre", "villageois", "villageois", "villageois", "villageois"]);
  donnerTag(p, p.joueur("j2"), "ignifuge");
  donnerTag(p, p.joueur("j2"), "or");

  p.voter("j2");                          // premier vote : il paie avec son or
  assert.equal(p.phase, "debat");
  assert.ok(!p.aTag(p.joueur("j2"), "or"));

  p.ouvrirVote();
  p.voter("j2");                          // vote final : les flammes ne le tuent pas
  assert.equal(p.joueur("j2").vivant, true);
  assert.equal(p.phase, "resultat_vote");
});

test("Loup salamandre : jamais le même deux nuits de suite, et la protection s'arrête à l'aube suivante", () => {
  const p = partieAvec(["loup-salamandre", "villageois", "villageois", "villageois", "villageois"]);
  p.jouer({ id: "ignifuger", cibles: ["j2"] });
  p.passer(); // loups
  p.leverLeJour();
  p.voter(null);
  p.nuitSuivante();

  assert.ok(p.decisionCourante()?.decision.message?.includes("impossible : J2"));
  p.jouer({ id: "ignifuger", cibles: ["j2"] }); // refusé : rien n'est donné
  p.passer(); // loups
  p.leverLeJour();
  assert.ok(!p.aTag(p.joueur("j2"), "ignifuge"));
});

test("Loup salamandre : un vote bloqué compte comme « personne n'est éliminé » pour l'Ultimatum", () => {
  const p = jourAvecEvenement(["loup", "villageois", "villageois", "villageois", "villageois"], "ultimatum");
  donnerTag(p, p.joueur("j2"), "ignifuge");
  p.ouvrirDebat();
  p.ouvrirVote();
  p.voter("j2");
  assert.equal(p.joueur("j2").vivant, true);
  assert.equal(p.joueur("j1").vivant, false); // le maire paie l'ultimatum
});

/* ---------- Beau Parleur ---------- */

test("Beau Parleur : devenir Faux Parleur change sa carte, et il se réveille avec la meute dès la nuit 1", () => {
  const p = partieAvec(["beau-parleur", "loup", "villageois", "villageois"]);
  assert.equal(p.decisionCourante()?.alias, "beau-parleur");
  p.jouer({ id: "devenir", cibles: [] });
  assert.equal(p.joueur("j0").role, "faux-parleur");
  assert.equal(p.roleDe(p.joueur("j0")).camp, "loups");
  assert.equal(p.decisionCourante()?.alias, "loup");
  assert.deepEqual(p.decisionCourante()?.porteurs.map(j => j.id), ["j0", "j1"]);
});

test("Beau Parleur : deux vies face aux loups, une seule face au poison", () => {
  const p = partieAvec(["beau-parleur", "loup", "villageois", "villageois"]);
  donnerTag(p, p.joueur("j0"), "mort", { cause: "mordu" });
  assert.equal(p.joueur("j0").vivant, true);
  donnerTag(p, p.joueur("j0"), "mort", { cause: "mordu" });
  assert.equal(p.joueur("j0").vivant, false);

  const q = partieAvec(["beau-parleur", "loup", "villageois", "villageois"]);
  donnerTag(q, q.joueur("j0"), "mort", { cause: "poison" });
  assert.equal(q.joueur("j0").vivant, false);
});

test("Beau Parleur maire : il voit la carte de l'accusé, et relance le vote une seule fois", () => {
  const p = partieAvec(["beau-parleur", "loup", "voyante", "villageois", "villageois"]);
  donnerTag(p, p.joueur("j0"), "maire");

  p.voter("j2");                                   // suspendu : la voyante est encore en vie
  assert.equal(p.joueur("j2").vivant, true);
  const regard = p.decisionCourante();
  assert.ok(regard?.urgente && regard.decision.message?.includes("Voyante"));
  p.jouer({ id: "relancer", cibles: [] });
  assert.equal(p.phase, "vote");
  assert.equal(p.joueur("j2").vivant, true);

  p.voter("j2");                                   // second vote : il regarde, mais ne peut plus relancer
  assert.deepEqual(p.decisionCourante()?.decision.choix.map(c => c.id), ["executer"]);
  p.jouer({ id: "executer", cibles: [] });
  assert.equal(p.joueur("j2").vivant, false);
  assert.equal(p.phase, "resultat_vote");
});

test("Beau Parleur : pas maire, ou privé de pouvoir, le vote tue tout de suite", () => {
  const p = partieAvec(["beau-parleur", "loup", "villageois", "villageois", "villageois"]);
  p.voter("j2");
  assert.equal(p.joueur("j2").vivant, false);

  const q = partieAvec(["beau-parleur", "loup", "villageois", "villageois", "villageois"]);
  donnerTag(q, q.joueur("j0"), "maire");
  donnerTag(q, q.joueur("j0"), "impuissant");
  q.voter("j2");
  assert.equal(q.joueur("j2").vivant, false);
  assert.equal(q.decisionCourante(), undefined);
});

/* ---------- Reliques ---------- */

/** Une partie avec une relique, et un hasard qui tire toujours le premier élément. */
function partieAvecRelique(relique: string, roles: string[]): Partie {
  return partieAvec(roles, { relique, aleatoire: () => 0 });
}

const infosDe = (p: Partie) => p.infos.filter(i => i.pour === "tous").map(i => i.texte);

test("Relique : sans choix, la Pyramide de Chichén Itzá ne change rien ; un alias inconnu retombe dessus", () => {
  assert.equal(partieAvec(["loup", "villageois", "villageois"]).relique.alias, "temple-divin");
  assert.equal(partieAvec(["loup", "villageois", "villageois"], { relique: "inconnue" }).relique.alias, "temple-divin");
  const p = partieAvec(["loup", "villageois", "villageois"], { relique: "temple-divin" });
  assert.deepEqual(p.journal.filter(e => e.texte?.startsWith("Relique en jeu")), []);
});

test("Fontaine de fée : le premier villageois voté survit en simple villageois, une seule fois", () => {
  const p = partieAvecRelique("fontaine-de-fee", ["chasseur", "voyante", "loup", "villageois"]);
  p.voter("j0");
  assert.equal(p.joueur("j0").vivant, true);
  assert.equal(p.joueur("j0").role, "villageois");
  assert.equal(p.attente.length, 0, "le Chasseur réincarné ne tire pas");
  assert.ok(infosDe(p).some(t => t.includes("fontaine de fée réincarne J0")));
  // Une seule fois : le villageois suivant meurt normalement.
  p.voter("j1");
  assert.equal(p.joueur("j1").vivant, false);
});

test("Fontaine de fée : un loup voté meurt, et la fontaine reste disponible", () => {
  const p = partieAvecRelique("fontaine-de-fee", ["loup", "loup", "villageois", "voyante"]);
  p.voter("j0");
  assert.equal(p.joueur("j0").vivant, false);
  p.voter("j2");
  assert.equal(p.joueur("j2").vivant, true);
});

test("Copal d'Itzamná : un loup est révélé et invincible tant qu'il reste un autre loup", () => {
  const p = partieAvecRelique("encens-de-verite", ["loup", "loup", "villageois", "voyante"]);
  const revele = p.joueur("j0");
  assert.ok(p.aTag(revele, "encens"));
  assert.ok(infosDe(p).some(t => t.includes("J0 est du camp des loups")));

  donnerTag(p, revele, "mort", { cause: "poison" });
  assert.equal(revele.vivant, true, "poison bloqué");
  p.voter("j0");
  assert.equal(revele.vivant, true, "vote bloqué");
  assert.ok(infosDe(p).some(t => t.includes("Le copal d'Itzamná protège J0")));

  // L'autre loup tombe : le révélé devient mortel.
  p.voter("j1");
  assert.equal(p.joueur("j1").vivant, false);
  p.voter("j0");
  assert.equal(revele.vivant, false);
});

test("Copal d'Itzamná : le révélé peut être un loup caché (Prêtre impur), mortel s'il est le dernier", () => {
  const p = partieAvecRelique("encens-de-verite", ["pretre-impur", "villageois", "voyante"]);
  assert.ok(p.aTag(p.joueur("j0"), "encens"));
  donnerTag(p, p.joueur("j0"), "mort", { cause: "poison" });
  assert.equal(p.joueur("j0").vivant, false);
});

test("Écaille de Kukulkan : la première victime des loups survit, immunisée contre eux", () => {
  const p = partieAvecRelique("ecaille-de-quetzalcoatl", ["loup", "villageois", "villageois", "villageois"]);
  p.jouer({ id: "devorer", cibles: ["j1"] });
  p.leverLeJour();
  const victime = p.joueur("j1");
  assert.equal(victime.vivant, true);
  assert.ok(p.aTag(victime, "ecaille"));
  assert.ok(p.infos.some(i => i.pour === "j1"));

  // Plus aucune morsure ne passe, et les loups qui lient ou regardent croient à une protection du Salvateur.
  donnerTag(p, victime, "mordu", { source: "loup" });
  assert.ok(!p.aTag(victime, "mordu"));
  assert.equal(p.aTagDe(victime, "protege", "salvateur"), true);
  // Mais le reste le tue.
  donnerTag(p, victime, "mort", { cause: "poison" });
  assert.equal(victime.vivant, false);
});

test("Écaille de Kukulkan : une seule écaille, et le Loup barbare compte comme un loup", () => {
  const p = partieAvecRelique("ecaille-de-quetzalcoatl", ["loup-barbare", "villageois", "villageois"]);
  donnerTag(p, p.joueur("j1"), "mort", { source: "loup-barbare", cause: "mordu" });
  assert.ok(p.aTag(p.joueur("j1"), "ecaille"));
  donnerTag(p, p.joueur("j2"), "mort", { source: "loup-barbare", cause: "mordu" });
  assert.equal(p.joueur("j2").vivant, false, "la seconde victime meurt");
});

test("Écaille de Kukulkan : une morsure du Rat n'est pas une victime des loups", () => {
  const p = partieAvecRelique("ecaille-de-quetzalcoatl", ["loup", "villageois", "villageois"]);
  donnerTag(p, p.joueur("j1"), "mort", { source: "rat", cause: "mordu" });
  assert.equal(p.joueur("j1").vivant, false);
  assert.ok(!p.aTag(p.joueur("j1"), "ecaille"));
});

test("Hache d'Ek Chuah : tant que le village élimine un loup, il revote, sans limite", () => {
  const p = partieAvecRelique("hache-de-guerre", ["loup", "loup", "loup", "villageois", "villageois", "villageois", "villageois"]);
  p.voter("j0");
  assert.equal(p.peutRevoter, true);
  p.revoter();
  p.voter("j1");
  assert.equal(p.peutRevoter, true, "un troisième vote : pas de limite par jour");
  p.revoter();
  p.voter("j3"); // un villageois : la chaîne s'arrête
  assert.equal(p.peutRevoter, false);
});

test("Hache d'Ek Chuah : tous les loups éliminés le même jour, le village gagne au tour 1", () => {
  const p = partieAvecRelique("hache-de-guerre", ["loup", "loup", "villageois", "villageois", "villageois"]);
  p.voter("j0");
  assert.equal(p.peutRevoter, true);
  p.revoter();
  p.voter("j1");
  assert.equal(p.peutRevoter, false, "plus rien à rejouer : le village a gagné");
  p.nuitSuivante();
  assert.equal(p.vainqueur, "Le village");
  assert.equal(p.tour, 1);
});

test("Hache d'Ek Chuah : sans relique, un loup voté ne propose aucun revote", () => {
  const p = partieAvec(["loup", "loup", "villageois", "villageois"]);
  p.voter("j0");
  assert.equal(p.peutRevoter, false);
});

test("Œil du Chilam : le camp d'une carte hybride et la carte exacte d'une carte partagée", () => {
  const p = partieAvecRelique("oeil-de-l-oracle", ["rat", "pretre-impur", "pleureuse", "villageois", "loup"]);
  donnerTag(p, p.joueur("j0"), "mort", { cause: "vote" });
  donnerTag(p, p.joueur("j1"), "mort", { cause: "poison" });
  donnerTag(p, p.joueur("j2"), "mort", { cause: "poison" });
  donnerTag(p, p.joueur("j3"), "mort", { cause: "poison" });
  const infos = infosDe(p);
  assert.ok(infos.some(t => t.includes("J0, carte hybride, était du camp du village")));
  assert.ok(infos.some(t => t.includes("J1, carte hybride, était du camp des loups")));
  assert.ok(infos.some(t => t.includes("J2 était Pleureuse")));
  assert.ok(!infos.some(t => t.includes("J3")), "un simple villageois n'est pas révélé");
});

test("Œil du Chilam : le nom de l'événement du jour est révélé à sa validation", () => {
  const p = partieAvecRelique("oeil-de-l-oracle", ["loup", "villageois", "villageois"]);
  p.ouvrirEvenement("soleil");
  assert.deepEqual(p.infosPubliques(["evenement"]), []);
  p.appliquerEvenement();
  assert.ok(p.infosPubliques(["evenement"]).some(t => t.includes("Inti rayonne")));
});

test("Sifflet d'Ah Puch : les voisins vivants des deux premières victimes sont muets au vote", () => {
  const p = partieAvecRelique("sifflet-de-la-mort", ["loup", "villageois", "villageois", "villageois", "villageois", "villageois"]);
  const muets = () => p.joueursAvecTag("muet").map(j => j.id).sort();

  p.jouer({ id: "devorer", cibles: ["j2"] });
  p.leverLeJour();
  assert.equal(p.joueur("j2").vivant, false);
  assert.deepEqual(muets(), ["j1", "j3"]);
  assert.ok(infosDe(p).some(t => t.includes("J1 et J3 ne pourront pas parler")));
  p.ouvrirVote();
  assert.ok(p.rappelsDuVote().some(r => r.includes("J1 ne peut pas parler")));

  // Nuit suivante : 2e victime, j4. Ses voisins sont j3 et j5 ; j1 n'est plus muet (le tag a expiré).
  p.nuitSuivante();
  p.jouer({ id: "devorer", cibles: ["j4"] });
  p.leverLeJour();
  assert.deepEqual(muets(), ["j3", "j5"]);

  // 3e victime : le sifflet se tait, et les anciens muets ont retrouvé la voix.
  p.nuitSuivante();
  p.jouer({ id: "devorer", cibles: ["j1"] });
  p.leverLeJour();
  assert.equal(p.joueur("j1").vivant, false);
  assert.deepEqual(muets(), []);
});

test("Voisins vivants : un voisin déjà mort est sauté, et la table se referme en cercle", () => {
  const p = partieAvec(["villageois", "villageois", "villageois", "villageois", "villageois"]);
  donnerTag(p, p.joueur("j1"), "mort", { cause: "poison" });
  assert.deepEqual(p.voisinsVivants(p.joueur("j2")).map(j => j.id), ["j0", "j3"]);
  assert.deepEqual(p.voisinsVivants(p.joueur("j0")).map(j => j.id), ["j4", "j2"]);
});

test("Coupe de Camazotz : la première victime des loups devient Loup-Garou au lieu de mourir", () => {
  const p = partieAvecRelique("graal-de-sang", ["loup", "villageois", "villageois", "villageois"]);
  p.jouer({ id: "devorer", cibles: ["j1"] });
  p.leverLeJour();
  const converti = p.joueur("j1");
  assert.equal(converti.vivant, true);
  assert.equal(converti.role, "loup");
  assert.deepEqual(p.morts().map(m => m.joueur.id), [], "personne n'est mort pour le village");
  assert.ok(p.infos.some(i => i.pour === "j1" && i.texte.includes("coupe de Camazotz")));
  assert.deepEqual(p.porteursDe("loup").map(j => j.id).sort(), ["j0", "j1"]);

  // Une seule fois : la victime suivante meurt.
  donnerTag(p, p.joueur("j2"), "mort", { source: "loup", cause: "mordu" });
  assert.equal(p.joueur("j2").vivant, false);
});

test("Coupe de Camazotz : une morsure bloquée par le Salvateur ne consomme pas la relique", () => {
  const p = partieAvecRelique("graal-de-sang", ["loup", "salvateur", "villageois", "villageois"]);
  donnerTag(p, p.joueur("j2"), "protege", { source: "salvateur" });
  donnerTag(p, p.joueur("j2"), "mordu", { source: "loup" });
  assert.ok(!p.aTag(p.joueur("j2"), "mordu"), "morsure bloquée");
  donnerTag(p, p.joueur("j3"), "mort", { source: "loup", cause: "mordu" });
  assert.equal(p.joueur("j3").role, "loup", "le Graal est toujours disponible");
});

test("Peau de Balam : les loups sont immortels jusqu'à ce que le village en vote un", () => {
  const p = partieAvecRelique("toison-d-or", ["loup", "loup", "villageois", "villageois"]);
  for (const cause of ["poison", "chasseur", "chagrin", "mordu"]) {
    donnerTag(p, p.joueur("j0"), "mort", { cause });
  }
  assert.equal(p.joueur("j0").vivant, true);

  p.voter("j2"); // un villageois voté ne brise rien
  donnerTag(p, p.joueur("j1"), "mort", { cause: "poison" });
  assert.equal(p.joueur("j1").vivant, true);

  p.voter("j0");  // le village vote un loup : il meurt, la toison se brise
  assert.equal(p.joueur("j0").vivant, false);
  assert.ok(infosDe(p).some(t => t.includes("peau de Balam est déchirée")));
  donnerTag(p, p.joueur("j1"), "mort", { cause: "poison" });
  assert.equal(p.joueur("j1").vivant, false, "les loups sont mortels");
});

test("Larme d'Ixchel : après la morsure, les loups décident ; la victime est dévorée, le jour est sauté", () => {
  const p = partieAvecRelique("larme-de-lune", ["loup", "villageois", "villageois", "villageois"]);
  // La décision des loups n'a que leurs options habituelles : la larme n'est PAS un choix à la place de la morsure.
  assert.deepEqual(p.decisionCourante()!.decision.choix.map(c => c.id), ["devorer"]);

  p.jouer({ id: "devorer", cibles: ["j1"] });
  const apres = p.decisionCourante()!;
  assert.equal(apres.alias, "relique");
  assert.equal(apres.urgente, true);
  assert.equal(apres.titre, "Larme d'Ixchel");
  assert.deepEqual(apres.decision.choix.map(c => c.id), ["larme", "non"]);
  assert.ok(p.aTag(p.joueur("j1"), "mordu"), "la victime est bien mordue");

  p.jouer({ id: "larme", cibles: [] });
  assert.equal(p.decisionCourante(), undefined, "plus aucune carte à jouer");
  p.leverLeJour();
  assert.equal(p.joueur("j1").vivant, false, "la victime est dévorée");
  assert.ok(infosDe(p).some(t => t.includes("larme d'Ixchel")));
  assert.equal(p.jourEstSaute(), true);

  p.suiteDeLAube();
  assert.equal(p.phase, "nuit", "pas d'élection, d'événement, de débat ni de vote");
  assert.equal(p.tour, 2);
  // Une seule fois : la nuit suivante, la décision n'est plus posée.
  p.jouer({ id: "devorer", cibles: ["j2"] });
  assert.equal(p.decisionCourante(), undefined);
});

test("Larme d'Ixchel : répondre « non » ne saute rien, et la question revient la nuit suivante", () => {
  const p = partieAvecRelique("larme-de-lune", ["loup", "villageois", "villageois", "villageois"]);
  p.jouer({ id: "devorer", cibles: ["j1"] });
  p.jouer({ id: "non", cibles: [] });
  p.leverLeJour();
  assert.equal(p.jourEstSaute(), false);
  p.suiteDeLAube();
  assert.equal(p.phase, "election", "le jour a lieu normalement");

  p.nuitSuivante();
  p.jouer({ id: "devorer", cibles: ["j2"] });
  assert.equal(p.decisionCourante()!.alias, "relique", "la larme n'est pas consommée");
});

test("Larme d'Ixchel : les loups qui n'ont rien dévoré (« Passer ») ne reçoivent pas la décision", () => {
  const p = partieAvecRelique("larme-de-lune", ["loup", "villageois", "villageois"]);
  p.passer();
  assert.equal(p.decisionCourante(), undefined);
});

test("Larme d'Ixchel : les autres morts de la nuit ont lieu, et la victoire est vérifiée avant de sauter", () => {
  const p = partieAvecRelique("larme-de-lune", ["loup", "villageois", "villageois"]);
  p.jouer({ id: "devorer", cibles: ["j1"] });
  p.jouer({ id: "larme", cibles: [] });
  donnerTag(p, p.joueur("j2"), "empoisonne", { source: "sorciere" });
  p.leverLeJour();
  assert.equal(p.joueur("j1").vivant, false);
  assert.equal(p.joueur("j2").vivant, false);
  p.suiteDeLAube();
  assert.equal(p.vainqueur, "Les loups-garous");
  assert.equal(p.phase, "fin");
});

test("Relique : l'état d'une partie n'est pas partagé avec la suivante", () => {
  const a = partieAvecRelique("graal-de-sang", ["loup", "villageois", "villageois"]);
  donnerTag(a, a.joueur("j1"), "mort", { source: "loup", cause: "mordu" });
  assert.equal(a.etatRelique.graalUtilise, true);
  const b = partieAvecRelique("graal-de-sang", ["loup", "villageois", "villageois"]);
  assert.deepEqual(b.etatRelique, {});
});

test("Masque de Hun Batz : les cartes hors du village et leur nombre, jamais qui les porte", () => {
  const p = partieAvecRelique("masque-de-rumeurs", ["loup", "loup", "fou", "villageois", "voyante", "pretre", "rat"]);
  const [annonce] = infosDe(p);
  assert.ok(annonce.includes("2 × Loup-Garou"), annonce);
  assert.ok(annonce.includes("Fou"), annonce);
  assert.ok(annonce.includes("3 joueurs ne sont pas villageois"), annonce);
  // Aucune carte du village n'est citée, et aucun nom de joueur.
  for (const interdit of ["Villageois", "Voyante", "Prêtre", "Rat", "J0", "J1", "J2"]) {
    assert.ok(!annonce.includes(interdit), `« ${interdit} » ne doit pas apparaître : ${annonce}`);
  }
});

test("Masque de Hun Batz : un Prêtre impur distribué tel quel est révélé, un seul joueur au singulier", () => {
  const p = partieAvecRelique("masque-de-rumeurs", ["pretre-impur", "villageois", "voyante"]);
  const [annonce] = infosDe(p);
  assert.ok(annonce.includes("Prêtre impur") && annonce.includes("1 joueur n'est pas villageois"), annonce);
});

test("Masque de Hun Batz : sans aucune carte hors du village", () => {
  const p = partieAvecRelique("masque-de-rumeurs", ["villageois", "voyante", "sorciere"]);
  assert.ok(infosDe(p)[0].includes("tous les joueurs sont du village"));
});

/** Une partie de 6 joueurs avec la Boussole : j0 (loup) et j2 (villageois) morts, nuit 2 ouverte. */
function nuitDeLaBoussole(): Partie {
  const p = partieAvecRelique("boussole-des-morts", ["loup", "loup", "villageois", "voyante", "villageois", "villageois"]);
  assert.equal(p.decisionCourante()?.alias === "relique", false, "rien la nuit 1 : personne n'est mort");
  donnerTag(p, p.joueur("j0"), "mort", { cause: "poison" });
  donnerTag(p, p.joueur("j2"), "mort", { cause: "poison" });
  p.nuitSuivante();
  return p;
}

test("Boussole de Xibalba : nuit 2, un mort de chaque camp s'affrontent, le gagnant désigne un vivant", () => {
  const p = nuitDeLaBoussole();
  assert.equal(p.tour, 2);

  // TEMPS 1 : le duel. Les deux morts sont surlignés, la décision passe avant toutes les cartes.
  const duel = p.decisionCourante()!;
  assert.equal(duel.alias, "relique");
  assert.equal(duel.titre, "Boussole de Xibalba");
  assert.deepEqual(duel.porteurs.map(j => j.id), ["j0", "j2"]);
  assert.deepEqual(duel.decision.choix.map(c => c.id), ["j0", "j2"]);
  assert.ok(duel.decision.message!.includes("camp des loups") && duel.decision.message!.includes("camp du village"));

  // TEMPS 2 : le gagnant (le mort du village) désigne un vivant.
  p.jouer({ id: "j2", cibles: [] });
  const designation = p.decisionCourante()!;
  assert.equal(designation.alias, "relique");
  assert.deepEqual(designation.porteurs.map(j => j.id), ["j2"]);
  assert.deepEqual(p.ciblesPossibles("un_joueur", designation.moi, designation.porteurs).map(j => j.id), ["j1", "j3", "j4", "j5"]);
  p.jouer({ id: "designer", cibles: ["j3"] });

  // Annonce publique, sans le camp du gagnant ; puis la nuit continue avec les cartes.
  const annonce = infosDe(p).find(t => t.includes("boussole de Xibalba"))!;
  assert.ok(annonce.includes("J3"), annonce);
  assert.ok(!/loup|village/i.test(annonce), `le camp du gagnant ne doit pas fuiter : ${annonce}`);
  assert.notEqual(p.decisionCourante()?.alias, "relique");
});

test("Boussole de Xibalba : une nuit sur deux seulement, et pas sans les deux camps parmi les morts", () => {
  const p = nuitDeLaBoussole();
  p.jouer({ id: "j0", cibles: [] });
  p.jouer({ id: "designer", cibles: ["j4"] });
  while (p.decisionCourante()) p.passer();
  p.leverLeJour();

  p.nuitSuivante(); // nuit 3 : impaire
  assert.notEqual(p.decisionCourante()?.alias, "relique");
  while (p.decisionCourante()) p.passer();
  p.leverLeJour();

  p.nuitSuivante(); // nuit 4 : les mêmes morts, le duel revient
  assert.equal(p.tour, 4);
  assert.equal(p.decisionCourante()?.alias, "relique");
});

test("Boussole de Xibalba : un seul camp parmi les morts, ou un Fou mort, ne déclenche rien", () => {
  const seulsLesLoups = partieAvecRelique("boussole-des-morts", ["loup", "loup", "villageois", "villageois", "villageois"]);
  donnerTag(seulsLesLoups, seulsLesLoups.joueur("j0"), "mort", { cause: "poison" });
  seulsLesLoups.nuitSuivante();
  assert.notEqual(seulsLesLoups.decisionCourante()?.alias, "relique");

  const avecUnFou = partieAvecRelique("boussole-des-morts", ["loup", "fou", "villageois", "villageois", "villageois"]);
  donnerTag(avecUnFou, avecUnFou.joueur("j1"), "mort", { cause: "poison" }); // le Fou n'est ni loup ni village
  donnerTag(avecUnFou, avecUnFou.joueur("j2"), "mort", { cause: "poison" });
  avecUnFou.nuitSuivante();
  assert.notEqual(avecUnFou.decisionCourante()?.alias, "relique");
});

test("Bâton d'or : le Loup voyante voit l'écran de l'oracle au lieu de sonder ; il n'agit pas", () => {
  const p = partieAvecRelique("baton-de-manco-capac", ["loup-voyante", "aberration", "villageois", "villageois"]);
  jouerJusqua(p, "loup-voyante");
  const courante = p.decisionCourante()!;
  assert.deepEqual(courante.decision.choix, [], "aucune option : l'oracle tend l'écran puis passe");
  assert.match(courante.decision.message ?? "", /Bâton d'or/);
  p.passer();
  assert.ok(!p.aTag(p.joueur("j0"), "catatonique"));
  assert.equal(p.decisionCourante()?.alias, "loup", "puis la meute joue normalement");
});

test("Bâton d'or : un Loup voyante enchanté ne voit rien (le blocage passe avant la relique)", () => {
  const p = partieAvecRelique("baton-de-manco-capac", ["loup-voyante", "villageois", "villageois", "villageois"]);
  donnerTag(p, p.joueur("j0"), "enchante", { source: "fee" });
  jouerJusqua(p, "loup-voyante");
  assert.doesNotMatch(p.decisionCourante()!.decision.message ?? "", /Bâton d'or/);
});

test("Bâton d'or : la distribution met d'office le Loup voyante parmi les loups, même non activé", () => {
  for (const hasard of [() => 0, () => 0.99]) {
    const cartes = composer(8, 2, ["loup", "loup-barbare", "villageois"], hasard, ["loup-voyante"]);
    assert.equal(cartes.filter(c => c === "loup-voyante").length, 1);
    assert.equal(cartes.filter(c => ROLES[c].camp === "loups").length, 2, "il compte dans le nombre de loups");
  }
  assert.equal(RELIQUES["baton-de-manco-capac"].loupsImposes?.[0], "loup-voyante");
});

test("Codex de Maní : ni fête du Fêtard après un loup éliminé, ni morsure du Loup barbare après un innocent", () => {
  const fete = partieAvecRelique("codex-de-mani", ["loup", "loup", "fetard", "villageois", "villageois"]);
  fete.voter("j0");
  assert.equal(fete.decisionCourante(), undefined, "le Fêtard n'est pas interrogé");

  const barbare = partieAvecRelique("codex-de-mani", ["loup", "loup-barbare", "villageois", "villageois", "villageois", "villageois"]);
  barbare.voter("j2");
  barbare.nuitSuivante();
  barbare.jouer({ id: "devorer", cibles: ["j3"] });
  assert.deepEqual(barbare.decisionCourante()?.decision.choix, [], "le Loup barbare reste caché");
});

test("Codex de Maní : les trois événements qui dépendent du camp de l'éliminé ne sont plus tirés", () => {
  const RETIRES = ["coup-double", "esprit-de-la-justice", "ultimatum"];
  /** Tous les événements que le tirage peut donner, en balayant le hasard de 0 à 1. */
  const tirables = (relique: string) => {
    const p = partieAvecRelique(relique, ["loup", "villageois", "villageois", "villageois"]);
    const tirer = () => (p as unknown as { tirerEvenement(): { alias: string } | undefined }).tirerEvenement()?.alias;
    return new Set(Array.from({ length: 200 }, (_, k) => { p.aleatoire = () => k / 200; return tirer(); }));
  };
  assert.ok(RETIRES.every(alias => tirables("temple-divin").has(alias)), "sans le codex, ils sont tirables");
  assert.ok(RETIRES.every(alias => !tirables("codex-de-mani").has(alias)));
});

/** 8 joueurs : j0 est un loup, les autres des villageois. */
const HUIT = ["loup", "villageois", "villageois", "villageois", "villageois", "villageois", "villageois", "villageois"];

test("Quena de Wayra : à 8 joueurs, deux par zone ; le vent choisi protège sa zone au vote du jour", () => {
  const p = partieAvecRelique("quena-de-wayra", HUIT);
  p.jouer({ id: "devorer", cibles: ["j3"] });
  const flute = p.decisionCourante()!;
  assert.equal(flute.alias, "relique");
  assert.equal(flute.urgente, true);
  assert.deepEqual(flute.decision.choix.map(c => c.label), [
    "Le vent du nord : J0, J7", "Le vent d'est : J1, J2", "Le vent du sud : J3, J4", "Le vent d'ouest : J5, J6"
  ], "les sièges pile sur un axe (j1, j3, j5, j7) comptent dans la zone suivante, sens horaire");

  p.jouer({ id: "est", cibles: [] });
  p.leverLeJour();
  assert.ok(p.aTag(p.joueur("j1"), "vent"), "le tag tient après l'aube");
  assert.throws(() => p.voter("j2"), /vent de Wayra/);
  assert.ok(p.rappelsDuVote().some(r => r.includes("vent d'est souffle") && r.includes("J1, J2")));
  p.voter("j5");

  p.nuitSuivante();
  p.jouer({ id: "devorer", cibles: ["j6"] });
  assert.deepEqual(p.decisionCourante()!.decision.choix.map(c => c.id), ["nord", "sud", "ouest"], "chaque vent ne souffle qu'une fois");
  p.jouer({ id: "sud", cibles: [] });
  p.leverLeJour();
  assert.ok(!p.aTag(p.joueur("j1"), "vent"), "le vent d'hier est retombé à l'aube");
  assert.ok(p.aTag(p.joueur("j4"), "vent"));
});

test("Quena de Wayra : obligatoire chaque nuit, et brisée après le quatrième vent", () => {
  const p = partieAvecRelique("quena-de-wayra", HUIT);
  const unVillageois = () => p.vivants().find(j => j.role === "villageois")!.id;
  for (const vent of ["nord", "est", "sud", "ouest"]) {
    p.jouer({ id: "devorer", cibles: [unVillageois()] });
    assert.ok(!p.decisionCourante()!.decision.choix.some(c => c.id === "non"), "pas de « non »");
    p.jouer({ id: vent, cibles: [] });
    p.leverLeJour();
    if (vent === "ouest") assert.ok(p.rappelsDuVote().some(r => r.includes("se brise")));
    p.voter(null);
    p.nuitSuivante();
  }
  p.jouer({ id: "devorer", cibles: [unVillageois()] });
  assert.equal(p.decisionCourante(), undefined, "plus de vent : la flûte est brisée");
});

test("Relique : les alias sont stables (les réglages enregistrés les citent) et tous ont un nom maya ou celui de la Fontaine", () => {
  assert.deepEqual(
    LISTE_RELIQUES.map(r => r.alias).sort(),
    ["baton-de-manco-capac", "boussole-des-morts", "codex-de-mani", "domaine-des-ombres", "ecaille-de-quetzalcoatl", "encens-de-verite", "fontaine-de-fee",
      "graal-de-sang", "hache-de-guerre", "larme-de-lune", "masque-de-rumeurs", "oeil-de-l-oracle", "quena-de-wayra", "sifflet-de-la-mort", "temple-divin",
      "toison-d-or"]
  );
  assert.equal(RELIQUES["fontaine-de-fee"].titre, "Fontaine de fée", "la Fontaine de fée garde son nom");
});

test("Domaine des ombres : nombre impair, un joueur est scindé (premier siège), le reste est réparti de part et d'autre", () => {
  const p = partieAvecRelique("domaine-des-ombres", ["loup", "villageois", "villageois", "villageois", "villageois"]);
  assert.deepEqual(p.separationDeTable(), { j0: "scinde", j1: "droite", j2: "droite", j3: "gauche", j4: "gauche" });
});

test("Domaine des ombres : nombre pair, personne n'est scindé, moitié à droite, moitié à gauche", () => {
  const p = partieAvecRelique("domaine-des-ombres", ["loup", "villageois", "villageois", "villageois", "villageois", "villageois"]);
  assert.deepEqual(p.separationDeTable(), { j0: "droite", j1: "droite", j2: "droite", j3: "gauche", j4: "gauche", j5: "gauche" });
});

test("Domaine des ombres : jour impair la gauche parle et la droite vote ; jour pair, l'inverse ; le scindé fait les deux", () => {
  const p = partieAvecRelique("domaine-des-ombres", ["loup", "villageois", "villageois", "villageois", "villageois"]);
  const droits = (id: string) => p.droitsDuJour(p.joueur(id));
  // Jour 1 (tour 1) : j3, j4 à gauche parlent ; j1, j2 à droite votent.
  assert.deepEqual(droits("j3"), { parole: true, vote: false });
  assert.deepEqual(droits("j1"), { parole: false, vote: true });
  assert.deepEqual(droits("j0"), { parole: true, vote: true });
  // Jour 2 : l'inverse.
  p.nuitSuivante();
  assert.equal(p.tour, 2);
  assert.deepEqual(droits("j3"), { parole: false, vote: true });
  assert.deepEqual(droits("j1"), { parole: true, vote: false });
  assert.deepEqual(droits("j0"), { parole: true, vote: true });
  // Jour 3 : comme le jour 1.
  p.nuitSuivante();
  assert.deepEqual(droits("j3"), { parole: true, vote: false });
});

test("Domaine des ombres : les rappels du débat et du vote ne citent que les vivants, et marquent le scindé", () => {
  const p = partieAvecRelique("domaine-des-ombres", ["loup", "villageois", "villageois", "villageois", "villageois"]);
  donnerTag(p, p.joueur("j3"), "mort", { cause: "poison" });
  const [debat] = p.rappelsDuDebat();
  assert.ok(debat.includes("jour 1") && debat.includes("J4") && debat.includes("J0 (scindé)"), debat);
  assert.ok(!debat.includes("J3"), "un mort ne parle pas");
  assert.ok(!debat.includes("J1") && !debat.includes("J2"), "la droite ne parle pas le jour 1");
  const vote = p.rappelsDuVote().find(r => r.includes("Domaine des ombres"))!;
  assert.ok(vote.includes("J1") && vote.includes("J2") && vote.includes("J0 (scindé)"), vote);
});

test("Domaine des ombres : sans cette relique, aucune séparation ni droit du jour", () => {
  const p = partieAvec(["loup", "villageois", "villageois"]);
  assert.equal(p.separationDeTable(), undefined);
  assert.equal(p.droitsDuJour(p.joueur("j1")), undefined);
  assert.deepEqual(p.rappelsDuDebat(), []);
});

test("Pantomime : un seul votant tiré au hasard, rappelé au débat, et seul son vote compte au vote", () => {
  const p = partieAvecRelique("temple-divin", ["loup", "villageois", "villageois", "villageois"]);
  p.ouvrirEvenement("pantomime");
  assert.deepEqual(p.joueursAvecTag("votant"), [], "aucun effet avant la validation");
  p.appliquerEvenement();
  const votants = p.joueursAvecTag("votant");
  assert.deepEqual(votants.map(j => j.id), ["j0"], "hasard figé à 0 : le premier vivant");

  assert.ok(p.rappelsDuDebat().some(r => r.includes("Pantomime") && r.includes("J0") && r.includes("fin du débat")));
  const vote = p.rappelsDuVote().find(r => r.includes("Pantomime"))!;
  assert.ok(vote.includes("pouvoirs des loups") && vote.includes("seul le vote de J0 compte"), vote);
});

test("Pantomime : un votant réduit au silence, personne n'est éliminé ; le tag disparaît à l'aube", () => {
  const p = partieAvecRelique("temple-divin", ["loup", "villageois", "villageois", "villageois"]);
  p.ouvrirEvenement("pantomime");
  p.appliquerEvenement();
  donnerTag(p, p.joueur("j0"), "silence", { par: "j1" });
  const vote = p.rappelsDuVote().find(r => r.includes("Pantomime"))!;
  assert.ok(vote.includes("réduit au silence") && vote.includes("personne n'est éliminé"), vote);

  aube(p);
  assert.deepEqual(p.joueursAvecTag("votant"), []);
});

test("Œil du Chilam + Pantomime : le nom du votant est révélé dès la validation de l'événement", () => {
  const avec = partieAvecRelique("oeil-de-l-oracle", ["loup", "villageois", "villageois", "villageois"]);
  avec.ouvrirEvenement("pantomime");
  avec.appliquerEvenement();
  const infos = avec.infosPubliques(["evenement"]);
  assert.ok(infos.some(t => t.includes("Pantomime")), "le nom de l'événement");
  assert.ok(infos.some(t => t.includes("J0 sera le seul à voter")), "le nom du votant");

  const sans = partieAvecRelique("temple-divin", ["loup", "villageois", "villageois", "villageois"]);
  sans.ouvrirEvenement("pantomime");
  sans.appliquerEvenement();
  assert.deepEqual(sans.infosPubliques(["evenement"]), [], "sans relique, rien n'est révélé");
});

test("Fêtes des saisons : rappels du débat et du vote, et vague sans minuteur", () => {
  const rappels = (alias: string) => {
    const p = jourAvecEvenement(SIMPLE, alias);
    return { debat: p.rappelsDuDebat().join(" "), vote: p.rappelsDuVote().join(" "), duree: p.dureeDuDebat(5) };
  };
  const hiver = rappels("fete-hiver");
  assert.ok(hiver.debat.includes("sauf le maire") && hiver.duree === 5);
  assert.ok(rappels("fete-automne").debat.includes("onomatopées"));
  const ete = rappels("fete-ete");
  assert.ok(ete.debat.includes("vague") && ete.duree === null, "la vague remplace le minuteur");
  const printemps = rappels("fete-printemps");
  assert.ok(printemps.vote.includes("bras") && printemps.debat === "");
  const quatre = rappels("fete-quatre-saisons");
  assert.ok(quatre.debat.includes("vague") && quatre.debat.includes("onomatopées") && quatre.vote.includes("jambes"));
  assert.equal(quatre.duree, null);
});

/* ---------- Roulotte (Pok-ta-pok), roulotte maléfique, totem d'immunité ---------- */

// Le tirage tombe sur la case i quand aleatoire() vaut (i + 0,5) / 5. Cases : 0 rouge, 1 noir, 2 rouge, 3 noir, 4 vert.
const BALLE = { rouge: 0.1, noir: 0.3, vert: 0.9 };

/** Un jour de partie à l'événement donné, le maire étant j1, SANS jouer l'événement. */
function jourSurLEvenement(alias: string, aleatoire: () => number, roles = SIMPLE, avant?: (p: Partie) => void): Partie {
  const p = partieAvec(roles, { aleatoire });
  while (p.decisionCourante()) p.passer();
  avant?.(p);
  p.leverLeJour();
  p.suiteDeLAube();
  p.elire("j1");
  p.ouvrirEvenement(alias);
  p.appliquerEvenement(); // la roulotte a des choix : ils apparaissent
  return p;
}

test("Roulotte : la roue a 5 cases, 2 rouges, 2 noires, 1 verte, soit 2/5, 2/5, 1/5", () => {
  const tirees = [0, 1, 2, 3, 4].map(i => {
    const p = jourSurLEvenement("roulotte", () => (i + 0.5) / 5);
    p.jouer({ id: "rouge", cibles: [] });
    return (p.etatDuJour.roulotte as any).tombee;
  });
  assert.deepEqual(tirees, ["rouge", "noir", "rouge", "noir", "vert"]);
});

test("Roulotte : la balle tombe sur la couleur choisie, le maire reste en vie", () => {
  const p = jourSurLEvenement("roulotte", () => BALLE.noir);
  assert.equal(p.decisionCourante()?.moi?.id, "j1");
  p.jouer({ id: "noir", cibles: [] });
  p.jouer({ id: "accepter", cibles: [] });
  assert.equal(p.joueur("j1").vivant, true);
  assert.equal(p.evenementApplique, true);
  assert.ok(infosDe(p).some(t => t.includes("a vu juste")));
});

test("Roulotte : la balle tombe ailleurs, le maire meurt de la roulotte", () => {
  const p = jourSurLEvenement("roulotte", () => BALLE.rouge);
  p.jouer({ id: "noir", cibles: [] });
  p.jouer({ id: "accepter", cibles: [] });
  assert.equal(p.joueur("j1").vivant, false);
  assert.equal(p.journal.find(e => e.type === "recu" && e.tag === "mort" && e.joueur === "j1")?.cause, "roulotte");
  assert.ok(infosDe(p).some(t => t.includes("est éliminé")));
});

test("Roulotte : l'oracle peut relancer autant qu'il veut, rien ne s'applique avant « accepter »", () => {
  // La 1re balle tombe sur le rouge (perdu), la relance sur le noir (gagné).
  let balle = BALLE.rouge;
  const p = jourSurLEvenement("roulotte", () => balle);
  p.jouer({ id: "noir", cibles: [] });
  assert.equal((p.etatDuJour.roulotte as any).tombee, "rouge");
  assert.equal(p.joueur("j1").vivant, true, "perdu, mais pas encore accepté");
  assert.deepEqual(p.decisionCourante()?.decision.choix.map(c => c.id), ["accepter", "relancer"]);
  balle = BALLE.noir;
  p.jouer({ id: "relancer", cibles: [] });
  assert.equal((p.etatDuJour.roulotte as any).tombee, "noir");
  assert.equal((p.etatDuJour.roulotte as any).lancers, 2);
  p.jouer({ id: "accepter", cibles: [] });
  assert.equal(p.joueur("j1").vivant, true);
  assert.equal(p.evenementApplique, true);
});

test("Roulotte : vert gagné, le maire apprend la distance au non-villageois le plus proche", () => {
  // Le maire j1 est voisin du loup j0 : 1 place.
  const p = jourSurLEvenement("roulotte", () => BALLE.vert);
  p.jouer({ id: "vert", cibles: [] });
  p.jouer({ id: "accepter", cibles: [] });
  assert.equal(p.joueur("j1").vivant, true);
  const balle = p.etatDuJour.roulotte as any;
  assert.ok(balle.notesOracle.some((n: string) => n.includes("à 1 place de lui")), balle.notesOracle.join(" "));
  // Même gagnée sur le rouge, aucune information.
  const rouge = jourSurLEvenement("roulotte", () => BALLE.rouge);
  rouge.jouer({ id: "rouge", cibles: [] });
  assert.deepEqual((rouge.etatDuJour.roulotte as any).notesOracle, []);
});

test("Roulotte : un maire protégé de la mort survit, et l'annonce ne ment pas", () => {
  // Un maire invulnérable (Loup vampire) survit : « il en réchappe de justesse ».
  const p = jourSurLEvenement("roulotte", () => BALLE.rouge);
  donnerTag(p, p.joueur("j1"), "invulnerable");
  p.jouer({ id: "noir", cibles: [] });
  p.jouer({ id: "accepter", cibles: [] });
  assert.equal(p.joueur("j1").vivant, true);
  assert.ok(infosDe(p).some(t => t.includes("réchappe")), infosDe(p).join(" | "));
});

test("Roulotte maléfique : seulement tirée avec un loup mort, jouée par ce loup", () => {
  const evenement = EVENEMENTS["roulotte-malefique"];
  const sans = partieAvec(["loup", "loup", "villageois", "villageois"]);
  assert.equal(evenement.possible!(sans), false);
  const p = jourSurLEvenement("roulotte-malefique", () => BALLE.rouge, ["loup", "loup", "villageois", "villageois", "villageois"],
    q => donnerTag(q, q.joueur("j0"), "mort", { cause: "poison" }));
  assert.equal(evenement.possible!(p), true);
  assert.equal(p.decisionCourante()?.moi?.id, "j0", "le loup mort joue, pas le maire");
});

test("Roulotte maléfique gagnée : le loup mort enchante un joueur, rien d'autre", () => {
  const p = jourSurLEvenement("roulotte-malefique", () => BALLE.rouge, ["loup", "loup", "villageois", "villageois", "villageois"],
    q => donnerTag(q, q.joueur("j0"), "mort", { cause: "poison" }));
  p.jouer({ id: "rouge", cibles: [] });
  p.jouer({ id: "accepter", cibles: [] });
  assert.equal(p.evenementApplique, false, "il reste à désigner l'enchanté");
  assert.throws(() => p.autreEvenement(), /commencé/);
  const suite = p.decisionCourante()!;
  assert.equal(suite.decision.choix[0].id, "enchanter");
  p.jouer({ id: "enchanter", cibles: ["j3"] });
  assert.equal(p.evenementApplique, true);
  assert.ok(p.aTag(p.joueur("j3"), "enchante"));
  assert.equal(p.loupsBrides(), false);
  p.nuitSuivante();
  assert.equal(p.loupsBrides(), false, "les loups gardent leurs pouvoirs");
});

test("Roulotte maléfique ratée : la nuit suivante, les loups ne peuvent que manger", () => {
  const p = jourSurLEvenement("roulotte-malefique", () => BALLE.rouge, ["loup", "loup", "loup-hypnotiseur", "villageois", "villageois", "villageois"],
    q => donnerTag(q, q.joueur("j0"), "mort", { cause: "poison" }));
  p.jouer({ id: "noir", cibles: [] });
  p.jouer({ id: "accepter", cibles: [] });
  assert.equal(p.evenementApplique, true, "perdu : plus rien à décider");
  p.nuitSuivante();
  assert.equal(p.loupsBrides(), true);
  const vues: Record<string, number> = {};
  while (p.decisionCourante()) {
    const d = p.decisionCourante()!;
    vues[d.alias] = d.decision.choix.length;
    p.passer();
  }
  assert.ok((vues["loup"] ?? 0) > 0, "la meute peut toujours choisir sa victime");
  assert.equal(vues["loup-hypnotiseur"], 0, "l'hypnotiseur ne peut rien faire");
  // La nuit d'après, tout redevient normal.
  p.leverLeJour();
  p.nuitSuivante();
  assert.equal(p.loupsBrides(), false);
});

/** Roulotte maléfique gagnée sur le vert, jusqu'au choix du vote à passer. */
function vertGagne(): Partie {
  const p = jourSurLEvenement("roulotte-malefique", () => BALLE.vert, ["loup", "loup", "villageois", "villageois", "villageois"],
    q => donnerTag(q, q.joueur("j0"), "mort", { cause: "poison" }));
  p.jouer({ id: "vert", cibles: [] });
  p.jouer({ id: "accepter", cibles: [] });
  p.jouer({ id: "enchanter", cibles: ["j3"] });
  assert.equal(p.evenementApplique, false, "il reste le vote à passer");
  assert.deepEqual(p.decisionCourante()!.decision.choix.map(c => c.id), ["oui", "non"]);
  return p;
}

test("Roulotte maléfique, vert gagné : le loup mort fait passer le vote tout de suite", () => {
  const p = vertGagne();
  p.jouer({ id: "oui", cibles: [] });
  assert.equal(p.evenementApplique, true);
  assert.equal(p.jourEstSaute(), true);
  assert.ok(infosDe(p).some(t => t.includes("fait passer le vote")));
  p.nuitSuivante();
  assert.equal(p.tour, 2);
  assert.equal(p.jourEstSaute(), false, "le jour sauté était celui du tour 1");
});

test("Roulotte maléfique, vert gagné : pas aujourd'hui, mais la question revient chaque matin, une seule fois utilisée", () => {
  const p = vertGagne();
  p.jouer({ id: "non", cibles: [] });
  assert.equal(p.jourEstSaute(), false);
  p.ouvrirDebat();
  p.nuitSuivante();

  // Matin suivant : la question est posée avant la suite de l'aube.
  while (p.decisionCourante()) p.passer();
  p.leverLeJour();
  p.suiteDeLAube();
  assert.equal(p.decisionCourante()?.alias, "pouvoir-du-vote");
  assert.equal(p.decisionCourante()?.moi?.id, "j0");
  p.jouer({ id: "non", cibles: [] });
  p.suiteDeLAube();
  assert.equal(p.phase, "evenement", "il ne le fait pas : la journée suit son cours");

  // Le lendemain, on lui redemande ; il accepte, et le jour est sauté.
  p.appliquerEvenement();
  p.ouvrirDebat();
  p.nuitSuivante();
  while (p.decisionCourante()) p.passer();
  p.leverLeJour();
  p.suiteDeLAube();
  assert.equal(p.decisionCourante()?.alias, "pouvoir-du-vote");
  p.jouer({ id: "oui", cibles: [] });
  assert.equal(p.jourEstSaute(), true);
  p.suiteDeLAube();
  assert.equal(p.phase, "nuit", "ni événement ni débat ni vote : la nuit suivante");

  // Pouvoir à usage unique : plus jamais redemandé.
  while (p.decisionCourante()) p.passer();
  p.leverLeJour();
  p.suiteDeLAube();
  assert.equal(p.decisionCourante(), undefined);
});

test("Totem d'immunité : sans l'option, aucune décision ; avec, l'oracle le donne la nuit 1", () => {
  const sans = partieAvec(SIMPLE);
  assert.notEqual(sans.decisionCourante()?.alias, "totem-don");
  const p = partieAvec(SIMPLE, { totem: true });
  const don = p.decisionCourante()!;
  assert.equal(don.alias, "totem-don");
  assert.equal(don.urgente, true);
  p.jouer({ id: "donner", cibles: ["j2"] });
  assert.ok(p.aTag(p.joueur("j2"), "totem"));
  assert.notEqual(p.decisionCourante()?.alias, "totem-don", "la nuit continue normalement");
});

/** Partie avec totem chez j2, au moment où le vote s'ouvre. */
function voteAvecTotem(): Partie {
  const p = partieAvec(SIMPLE, { totem: true });
  p.jouer({ id: "donner", cibles: ["j2"] });
  while (p.decisionCourante()) p.passer();
  p.leverLeJour();
  p.suiteDeLAube();
  p.elire("j1");
  p.ouvrirEvenement("soleil");
  p.appliquerEvenement();
  p.ouvrirDebat();
  p.ouvrirVote();
  return p;
}

test("Totem d'immunité : avant le vote, le détenteur est consulté ; utilisé, plus aucune voix ne compte contre lui", () => {
  const p = voteAvecTotem();
  const question = p.decisionCourante()!;
  assert.equal(question.alias, "totem");
  assert.equal(question.moi?.id, "j2");
  p.jouer({ id: "utiliser", cibles: [] });
  assert.equal(p.aTag(p.joueur("j2"), "totem"), false, "le totem est consommé");
  assert.ok(p.aTag(p.joueur("j2"), "immunise"));
  assert.ok(p.infosPubliques(["vote"]).some(t => t.includes("a utilisé son totem")), "tout le monde le sait");
  assert.ok(p.rappelsDuVote().some(r => r.includes("ne comptez aucune voix contre lui")));
  assert.throws(() => p.voter("j2"), /totem/);
  p.voter("j3");
  assert.equal(p.joueur("j3").vivant, false);
});

test("Totem d'immunité : non utilisé, il reste, et le détenteur peut être voté ; on lui redemande au vote suivant", () => {
  const p = voteAvecTotem();
  p.jouer({ id: "non", cibles: [] });
  assert.ok(p.aTag(p.joueur("j2"), "totem"));
  assert.equal(p.aTag(p.joueur("j2"), "immunise"), false);
  p.voter(null);
  p.nuitSuivante();
  while (p.decisionCourante()) p.passer();
  p.leverLeJour();
  p.suiteDeLAube();
  p.ouvrirEvenement("soleil");
  p.appliquerEvenement();
  p.ouvrirDebat();
  p.ouvrirVote();
  assert.equal(p.decisionCourante()?.alias, "totem");
});

/* ---------- Jeux de la mort et braise sacrée (patate chaude) ---------- */

/** Un débat à l'événement donné, validé, avec le hasard fixé à 0. */
function debatAvecEvenement(alias: string, roles = SIMPLE): Partie {
  const p = partieAvec(roles, { aleatoire: () => 0 });
  while (p.decisionCourante()) p.passer();
  p.leverLeJour();
  p.suiteDeLAube();
  p.elire("j1");
  p.ouvrirEvenement(alias);
  p.appliquerEvenement();
  p.ouvrirDebat();
  return p;
}

test("Jeux de la mort : « Passer au vote » lance le jeu, chaque joueur à son tour, l'oracle en dernier", () => {
  const p = debatAvecEvenement("jeux-de-la-mort");
  assert.equal(p.evenement?.remplaceLeVote?.bouton, "Lancer les jeux de la mort");
  p.ouvrirVote();
  const vus: (string | undefined)[] = [];
  for (let i = 0; i < 7; i++) {
    const d = p.decisionCourante()!;
    assert.equal(d.alias, "jeux-de-la-mort");
    assert.equal(d.urgente, true);
    assert.deepEqual(d.decision.choix.map(c => c.id), ["1", "2", "3"]);
    assert.ok(!/\b50\b/.test(d.decision.message ?? ""), "le nombre restant n'est jamais affiché");
    vus.push(d.moi?.id);
    assert.deepEqual(d.porteurs.map(j => j.id), d.moi ? [d.moi.id] : [], "le siège du joueur est en surbrillance");
    p.jouer({ id: "1", cibles: [] });
  }
  assert.deepEqual(vus, ["j0", "j1", "j2", "j3", "j4", undefined, "j0"], "l'oracle joue après le dernier joueur");
  assert.equal(p.journal.some(e => e.source === "jeux-de-la-mort" && e.type === "action"), false, "les choix ne sont pas journalisés");
});

test("Jeux de la mort : celui qui fait tomber le compteur à 0 meurt du vote, et rien d'autre ne change", () => {
  const p = debatAvecEvenement("jeux-de-la-mort", ["loup", "voyante", "villageois", "fou", "skinwalker", "villageois"]);
  p.ouvrirVote();
  // 6 joueurs + l'oracle = 7 tours par cycle. 17 tours de 3 = 51 : le 17e tour (index 16 mod 7 = 2) perd.
  let tours = 0;
  while (p.phase === "vote") { p.jouer({ id: "3", cibles: [] }); tours++; }
  assert.equal(tours, 17);
  assert.equal(p.phase, "resultat_vote");
  assert.equal(p.joueur("j2").vivant, false, "le perdant meurt");
  assert.equal(p.journal.find(e => e.type === "recu" && e.tag === "mort")?.cause, "vote");
  // Un JOUEUR qui perd meurt simplement : pas d'apocalypse.
  p.nuitSuivante();
  assert.deepEqual(p.vivants().map(j => j.role), ["loup", "voyante", "fou", "skinwalker", "villageois"]);
  assert.ok(p.file.includes("voyante"), "la nuit est normale");
  assert.equal(p.etatEvenements.apocalypse, undefined);
});

test("Jeux de la mort : si l'oracle retire le dernier nombre, personne n'est éliminé, mais c'est l'apocalypse", () => {
  const p = debatAvecEvenement("jeux-de-la-mort", ["loup", "voyante", "villageois", "villageois", "villageois"]);
  p.ouvrirVote();
  // 5 joueurs + l'oracle = 6 tours par cycle : 17 tours (15 fois 3 et 2 fois 1 = 47), le 18e est l'oracle.
  for (let i = 1; i <= 17; i++) p.jouer({ id: i <= 15 ? "3" : "1", cibles: [] });
  assert.equal(p.decisionCourante()?.moi, undefined, "c'est à l'oracle");
  p.jouer({ id: "3", cibles: [] });
  assert.equal(p.phase, "resultat_vote");
  assert.equal(p.vivants().length, 5, "personne ne meurt");
  assert.ok(infosDe(p).some(t => t.includes("apocalypse")));
  p.nuitSuivante();
  assert.equal(p.joueur("j1").role, "villageois", "la Voyante a perdu son pouvoir");
  // Plus que le Soleil, et la nuit ne demande que les loups.
  assert.deepEqual(p.file, ["loup"]);
  p.nuitSuivante();
  p.ouvrirEvenement();
  assert.equal(p.evenement?.alias, "soleil");
  p.autreEvenement();
  assert.equal(p.evenement?.alias, "soleil");
});

test("Jeux de la mort : le perdant qui a de l'or le dépense, le compteur repart de 50", () => {
  const p = debatAvecEvenement("jeux-de-la-mort", ["loup", "voyante", "villageois", "villageois", "villageois", "villageois"]);
  donnerTag(p, p.joueur("j2"), "or");
  p.ouvrirVote();
  while (p.phase === "vote" && p.joueur("j2").tags.some(t => t.type === "or")) p.jouer({ id: "3", cibles: [] });
  assert.equal(p.phase, "vote", "la mort est payée : le jeu continue");
  assert.equal(p.joueur("j2").vivant, true);
  assert.equal(p.joueur("j1").role, "voyante", "les pouvoirs ne sont pas encore perdus");
  // Le compteur est reparti de 50 : un nouveau jeu complet, qui finit cette fois par une mort.
  let tours = 0;
  while (p.phase === "vote") { p.jouer({ id: "3", cibles: [] }); tours++; }
  assert.ok(tours >= 17 && tours <= 18, `un nouveau jeu de 50 (tours : ${tours})`);
  p.nuitSuivante();
  assert.equal(p.joueur("j1").role, "voyante", "un joueur qui perd ne déclenche pas l'apocalypse");
});

test("Braise sacrée : un porteur au hasard, débat de 5 minutes, seuils secrets", () => {
  const p = debatAvecEvenement("patate-chaude");
  assert.equal(p.dureeDuDebat(3), 5);
  assert.ok(p.aTag(p.joueur("j0"), "braise"));
  assert.equal(p.braise()!.detenteur!.id, "j0");
  assert.equal(p.braise()!.depuis, 0);
  assert.deepEqual(Object.keys(p.braise()!).sort(), ["chezLOracle", "depuis", "detenteur"], "ni le nombre de passages ni le temps ne sortent du moteur");
});

test("Braise sacrée : elle explose au passage prévu entre les mains de celui qui la passe, et le vote saute", () => {
  const p = debatAvecEvenement("patate-chaude"); // hasard à 0 : explose au 4e passage
  p.passerLaBraise("j1", 10);
  p.passerLaBraise("j2", 20);
  p.passerLaBraise("j3", 30);
  assert.equal(p.braise()!.detenteur!.id, "j3");
  assert.equal(p.aTag(p.joueur("j0"), "braise"), false, "le tag suit la braise");
  assert.ok(p.aTag(p.joueur("j3"), "braise"));
  p.passerLaBraise("j4", 40); // 4e passage, gardée 10 s : explose
  assert.equal(p.joueur("j3").vivant, false, "celui qui passait meurt");
  assert.equal(p.phase, "resultat_vote", "le débat s'arrête, le vote saute");
  assert.ok(infosDe(p).some(t => t.includes("explose entre les mains de J3")));
  p.nuitSuivante();
  assert.equal(p.tour, 2);
});

test("Braise sacrée : qui la garde plus de 20 secondes ne risque rien au passage, et le nombre est retiré", () => {
  const p = debatAvecEvenement("patate-chaude");
  p.passerLaBraise("j1", 10);
  p.passerLaBraise("j2", 20);
  p.passerLaBraise("j3", 30);
  p.passerLaBraise("j4", 60); // 4e passage prévu, mais gardée 30 s : il a lieu sans exploser
  assert.equal(p.phase, "debat");
  assert.equal(p.braise()!.detenteur!.id, "j4");
  // Nouveau nombre entre 5 et 20 : avec le hasard à 0, le 5e passage.
  p.passerLaBraise("j0", 70);
  assert.equal(p.joueur("j4").vivant, false);
});

test("Braise sacrée : au 20e passage, elle explose quoi qu'il arrive", () => {
  const p = debatAvecEvenement("patate-chaude");
  p.etatDuJour.braise.passes = 19;
  p.etatDuJour.braise.cible = 20;
  p.passerLaBraise("j1", 500); // gardée très longtemps : le plafond l'emporte
  assert.equal(p.joueur("j0").vivant, false);
  assert.equal(p.phase, "resultat_vote");
});

test("Braise sacrée : elle explose aussi par le temps, chez celui qui la tient", () => {
  const p = debatAvecEvenement("patate-chaude");
  assert.equal(p.braiseDoitExploser(179), false);
  assert.equal(p.braiseDoitExploser(180), true);
  p.exploserLaBraise(180);
  assert.equal(p.joueur("j0").vivant, false);
  assert.equal(p.phase, "resultat_vote");
  assert.equal(p.braiseDoitExploser(500), false, "plus de débat, plus d'explosion");
});

test("Braise sacrée : l'or paie la mort, la braise est rechargée et le débat continue", () => {
  const p = debatAvecEvenement("patate-chaude");
  donnerTag(p, p.joueur("j0"), "or");
  p.exploserLaBraise(180);
  assert.equal(p.joueur("j0").vivant, true);
  assert.equal(p.phase, "debat");
  assert.equal(p.braiseDoitExploser(180), false, "un nouveau temps d'explosion, plus tard");
  assert.equal(p.braise()!.detenteur!.id, "j0");
});

test("Braise sacrée : on ne la passe pas à soi-même, ni à un mort, ni hors du débat", () => {
  const p = debatAvecEvenement("patate-chaude");
  assert.throws(() => p.passerLaBraise("j0", 10), /autre joueur/);
  donnerTag(p, p.joueur("j2"), "mort", { cause: "poison" });
  assert.throws(() => p.passerLaBraise("j2", 10), /autre joueur/);
  p.ouvrirVote();
  assert.throws(() => p.passerLaBraise("j1", 10), /débat/);
});

test("Braise sacrée : n'importe qui peut la passer à l'oracle, qui ne la repasse qu'au maire", () => {
  const p = debatAvecEvenement("patate-chaude"); // j0 la tient, le maire est j1
  p.passerLaBraise("oracle", 10);
  assert.equal(p.braise()!.chezLOracle, true);
  assert.equal(p.braise()!.detenteur, undefined);
  assert.equal(p.aTag(p.joueur("j0"), "braise"), false, "le tag a quitté le joueur");
  p.passerLaBraise(undefined, 20); // l'oracle la passe : au maire
  assert.equal(p.braise()!.detenteur!.id, "j1");
  assert.ok(p.aTag(p.joueur("j1"), "braise"));
});

test("Braise sacrée : sans maire, l'oracle la passe à un joueur vivant au hasard", () => {
  const p = debatAvecEvenement("patate-chaude");
  p.passerLaBraise("oracle", 10);
  donnerTag(p, p.joueur("j1"), "mort", { cause: "poison" }); // le maire meurt
  p.passerLaBraise(undefined, 20);
  assert.equal(p.braise()!.detenteur!.id, "j0", "hasard figé à 0 : le premier vivant");
});

test("Braise sacrée : si elle explose chez l'oracle, il « meurt » : personne n'est éliminé, mais c'est l'apocalypse", () => {
  const p = debatAvecEvenement("patate-chaude", ["loup", "voyante", "villageois", "villageois", "villageois"]);
  p.passerLaBraise("oracle", 10);
  p.exploserLaBraise(180);
  assert.equal(p.phase, "resultat_vote");
  assert.equal(p.vivants().length, 5);
  assert.ok(infosDe(p).some(t => t.includes("entre les mains de l'oracle")));
  p.nuitSuivante();
  assert.equal(p.joueur("j1").role, "villageois");
  assert.deepEqual(p.file, ["loup"]);
});

test("Braise sacrée : un joueur qui meurt de la braise ne déclenche pas l'apocalypse", () => {
  const p = debatAvecEvenement("patate-chaude", ["loup", "voyante", "villageois", "villageois", "villageois"]);
  p.exploserLaBraise(180);
  assert.equal(p.joueur("j0").vivant, false);
  p.nuitSuivante();
  assert.equal(p.joueur("j1").role, "voyante");
  assert.equal(p.etatEvenements.apocalypse, undefined);
});

/* ---------- Balance de Pachacámac, Khipu maudit, Coupe de kakaw ---------- */

/** Le jour de la Balance de Pachacámac : on vote `elimine`, puis on fait tomber la nuit. Renvoie les choix vus par carte. */
function nuitApresLaBalance(roles: string[], elimine: string): { p: Partie; vues: Record<string, number> } {
  const p = jourAvecEvenement(roles, "esprit-de-la-justice");
  p.ouvrirDebat();
  p.ouvrirVote();
  p.voter(elimine);
  p.nuitSuivante();
  const vues: Record<string, number> = {};
  while (p.decisionCourante()) {
    const d = p.decisionCourante()!;
    vues[d.alias] = d.decision.choix.length;
    p.passer();
  }
  return { p, vues };
}

const TABLE_BALANCE = ["loup", "villageois", "loup", "voyante", "villageois", "villageois"];

test("Balance de Pachacámac : un loup éliminé, les loups ne font rien la nuit suivante, pas même manger", () => {
  const { p, vues } = nuitApresLaBalance(TABLE_BALANCE, "j0");
  assert.equal(vues["loup"], 0, "la meute ne mange pas");
  assert.ok(vues["voyante"] > 0, "le village agit");
  assert.ok(infosDe(p).some(t => t.includes("un loup est tombé")));
});

test("Balance de Pachacámac : un villageois éliminé, les villageois ne font rien ; un hybride compte comme villageois", () => {
  const { vues } = nuitApresLaBalance(TABLE_BALANCE, "j4");
  assert.equal(vues["voyante"], 0, "la Voyante ne fait rien");
  assert.ok(vues["loup"] > 0, "les loups mangent");
  const hybride = nuitApresLaBalance(["loup", "villageois", "loup", "voyante", "rat-garou", "villageois"], "j4");
  assert.equal(hybride.vues["voyante"], 0, "un Rat-garou voté ne trahit pas son camp : c'est le village qui est puni");
});

test("Khipu maudit : entre 2 et 3,5 nombres par vivant ; une erreur de récitation, pas de vote", () => {
  const p = jourAvecEvenement(SIMPLE, "demon-des-nombres");
  const nombres: number[] = p.etatDuJour.khipu;
  assert.ok(nombres.length >= 10 && nombres.length <= 17, `5 vivants : de 10 à 17 nombres (${nombres.length})`);
  assert.ok(nombres.every(n => Number.isInteger(n) && n >= 0 && n <= 99));
  assert.ok(p.infosPubliques(["evenement"])[0].includes(nombres.join(" · ")), "l'oracle lit la liste avant le débat");

  p.ouvrirDebat();
  p.ouvrirVote();
  assert.equal(p.decisionCourante()?.alias, "khipu");
  p.jouer({ id: "faux", cibles: [] });
  assert.equal(p.phase, "resultat_vote");
  assert.equal(p.morts().length, 0, "personne n'est éliminé");
});

test("Khipu maudit : récité dans l'ordre, le vote a lieu", () => {
  const p = jourAvecEvenement(SIMPLE, "demon-des-nombres");
  p.ouvrirDebat();
  p.ouvrirVote();
  p.jouer({ id: "juste", cibles: [] });
  assert.equal(p.phase, "vote");
  assert.equal(p.decisionCourante(), undefined, "plus rien à décider : l'écran du vote s'affiche");
  p.voter("j3");
  assert.equal(p.joueur("j3").vivant, false);
});

test("Coupe de kakaw : le maire et la personne qu'il désigne deviennent amoureux, devant tout le village", () => {
  const p = partieAvec(SIMPLE);
  while (p.decisionCourante()) p.passer();
  p.leverLeJour();
  p.suiteDeLAube();
  p.elire("j1");
  p.ouvrirEvenement("coupe-de-chocolat");
  p.appliquerEvenement();
  p.jouer({ id: "offrir", cibles: ["j3"] });
  assert.deepEqual(p.joueursAvecTag("amoureux").map(j => j.id), ["j1", "j3"]);
  assert.ok(infosDe(p).some(t => t.includes("J1 et J3 partagent la coupe")));
  donnerTag(p, p.joueur("j3"), "mort", { cause: "poison" });
  assert.equal(p.joueur("j1").vivant, false, "le maire meurt de chagrin");
});

/* ---------- Annuler (copie de la partie) et suite de la nuit ---------- */

test("Annuler : copie() donne une partie indépendante, qu'on peut reprendre là où elle était", () => {
  const p = partieAvec(["voyante", "loup", "villageois", "villageois", "villageois"], { relique: "temple-divin" });
  assert.equal(p.decisionCourante()?.alias, "voyante");
  const avant = p.copie();

  // L'original avance : la voyante passe, les loups dévorent j2.
  p.passer();
  p.jouer({ id: "devorer", cibles: ["j2"] });
  p.leverLeJour();
  assert.equal(p.joueur("j2").vivant, false);

  // La copie n'a pas bougé : même carte à jouer, j2 en vie, journal intact.
  assert.ok(avant instanceof Partie, "une vraie Partie, avec ses méthodes");
  assert.equal(avant.decisionCourante()?.alias, "voyante");
  assert.equal(avant.joueur("j2").vivant, true);
  assert.ok(avant.journal.length < p.journal.length);
  assert.equal(avant.relique, p.relique, "les règles du registre sont partagées, pas copiées");

  // Reprise depuis la copie : un autre choix, une autre histoire.
  avant.passer();
  avant.jouer({ id: "devorer", cibles: ["j3"] });
  avant.leverLeJour();
  assert.equal(avant.joueur("j3").vivant, false);
  assert.equal(avant.joueur("j2").vivant, true);
});

test("Annuler : une copie prise en plein événement (roulotte) se reprend aussi", () => {
  const p = jourSurLEvenement("roulotte", () => BALLE.noir);
  p.jouer({ id: "noir", cibles: [] });
  const avant = p.copie();
  p.jouer({ id: "accepter", cibles: [] });
  assert.equal(avant.etatDuJour.roulotte.etape, "accepter", "l'état de l'événement est copié, pas partagé");
  assert.equal(avant.evenement, p.evenement);
  avant.jouer({ id: "accepter", cibles: [] });
  assert.equal(avant.evenementApplique, true);
});

test("Suite de la nuit : les cartes à appeler après celle en cours, sans celles qui n'ont plus de porteur", () => {
  const p = partieAvec(["voyante", "loup", "salvateur", "villageois", "villageois"]);
  const enCours = p.decisionCourante()?.alias;
  const suite = p.aVenirCetteNuit();
  assert.deepEqual(suite, p.file.slice(1), "tout le monde est vivant : toute la file, sauf la carte en cours");
  assert.ok(!suite.includes(enCours!));
  assert.equal(suite.length, 2);
  // Le porteur de la dernière carte meurt avant son tour : elle disparaît de la suite.
  const derniere = suite[suite.length - 1];
  p.porteursDe(derniere).forEach(j => { j.vivant = false; });
  assert.deepEqual(p.aVenirCetteNuit(), suite.slice(0, -1));
  // Le jour, rien n'est à venir.
  while (p.decisionCourante()) p.passer();
  p.leverLeJour();
  assert.deepEqual(p.aVenirCetteNuit(), []);
});

/* ---------- Corrections de l'oracle (fiche d'un joueur) ---------- */

test("Corrections : retirer un joueur ne déclenche rien, et il revient avec sa carte et ses tags", () => {
  const p = partieAvec(["loup", "villageois", "villageois", "villageois", "villageois"]);
  // j1 et j2 amoureux : une vraie mort de j1 emporterait j2 de chagrin.
  donnerTag(p, p.joueur("j1"), "amoureux", { partenaires: ["j2"] });
  donnerTag(p, p.joueur("j2"), "amoureux", { partenaires: ["j1"] });
  p.retirerDuJeu("j1");
  assert.equal(p.joueur("j1").vivant, false);
  assert.equal(p.joueur("j2").vivant, true, "pas de chagrin : c'est une correction, pas une mort");
  assert.ok(p.journal.some(e => e.source === "oracle" && e.joueur === "j1"), "tracé dans le journal");

  p.ramenerEnJeu("j1");
  assert.equal(p.joueur("j1").vivant, true);
  assert.equal(p.joueur("j1").role, "villageois");
  assert.ok(p.aTag(p.joueur("j1"), "amoureux"), "ses tags sont restés");
});

test("Corrections : nommer maire enlève l'écharpe à l'ancien ; un mort ne peut pas être nommé", () => {
  const p = partieAvec(SIMPLE);
  while (p.decisionCourante()) p.passer();
  p.leverLeJour();
  p.suiteDeLAube();
  p.elire("j1");
  p.nommerMaire("j3");
  assert.deepEqual(p.joueursAvecTag("maire").map(j => j.id), ["j3"]);
  p.retirerDuJeu("j4");
  assert.throws(() => p.nommerMaire("j4"), /mort/);
});

/* ---------- Page Manip : les corrections à la main ---------- */

const tableDeManip = (roles: string[], options = {}) =>
  new Partie(roles.map((role, i) => ({ id: `j${i}`, nom: `J${i}`, image: "", role })), options);

test("Manip : changer de carte donne une mémoire neuve, les fèves du Marchand, et oublie les décisions de l'ancienne", () => {
  const p = tableDeManip(["loup", "chasseur", "villageois", "villageois"]);
  p.mettreEnAttente("chasseur", p.joueur("j1"));
  manipulation.changerCarte(p, "j1", "marchand");
  assert.equal(p.joueur("j1").role, "marchand");
  assert.ok(p.aTag(p.joueur("j1"), "or"));
  assert.deepEqual(p.attente, []);
});

test("Manip : un tag posé à la main contourne les règles et dure comme celui d'une carte", () => {
  const p = tableDeManip(["loup", "villageois", "villageois", "villageois"]);
  manipulation.ajouterTag(p, "j1", "protege");
  manipulation.ajouterTag(p, "j1", "mordu"); // le moteur l'aurait bloqué : la main passe
  assert.ok(p.aTag(p.joueur("j1"), "mordu"));
  assert.ok(p.aTagDe(p.joueur("j1"), "protege", "salvateur"));
  manipulation.ajouterTag(p, "j2", "enchante");
  assert.equal(p.joueur("j2").tags[0].expire, "aube");
  manipulation.retirerTag(p, "j2", "enchante");
  assert.equal(p.joueur("j2").tags.length, 0);
  assert.throws(() => manipulation.ajouterTag(p, "j2", "mort"));
});

test("Manip : les tags à deux, et un seul maire", () => {
  const p = tableDeManip(["loup", "villageois", "villageois", "villageois"]);
  assert.throws(() => manipulation.ajouterTag(p, "j1", "amoureux"), /autre joueur/);
  manipulation.ajouterTag(p, "j1", "amoureux", "j2");
  assert.deepEqual(p.partenairesDe(p.joueur("j1")).map(j => j.id), ["j2"]);
  assert.deepEqual(p.partenairesDe(p.joueur("j2")).map(j => j.id), ["j1"]);
  manipulation.ajouterTag(p, "j1", "maire");
  manipulation.ajouterTag(p, "j3", "maire");
  assert.deepEqual(p.joueursAvecTag("maire").map(j => j.id), ["j3"]);
});

test("Manip : sortir du jeu ne déclenche rien, tuer suit les règles, ramener enlève le tag mort", () => {
  const p = tableDeManip(["loup", "villageois", "villageois", "villageois"]);
  manipulation.ajouterTag(p, "j1", "amoureux", "j2");
  manipulation.sortirDuJeu(p, "j1");
  assert.equal(p.joueur("j1").vivant, false);
  assert.equal(p.joueur("j2").vivant, true, "aucun chagrin");
  manipulation.ramener(p, "j1");
  manipulation.tuer(p, "j1");
  assert.equal(p.joueur("j2").vivant, false, "le chagrin s'applique");
  manipulation.ramener(p, "j1");
  assert.equal(p.joueur("j1").vivant, true);
  assert.equal(p.aTag(p.joueur("j1"), "mort"), false);
});

/* ---------- Options : choix de camp des hybrides, prise d'otage ---------- */

test("Hybrides sans choix : Fée, Prêtre et Beau Parleur ne sont pas appelés la nuit 1, le Rat ne peut que mordre", () => {
  const roles = ["loup", "fee", "pretre", "beau-parleur", "rat", "villageois"];
  const avec = tableDeManip(roles);
  const sans = tableDeManip(roles, { choixHybride: false });
  for (const alias of ["fee", "pretre", "beau-parleur"]) {
    assert.ok(avec.file.includes(alias), `${alias} choisit`);
    assert.equal(sans.file.includes(alias), false, `${alias} ne choisit pas`);
  }
  sans.mettreEnAttente("rat", sans.joueur("j4"));
  assert.deepEqual(sans.decisionCourante()!.decision.choix.map(c => c.id), ["mordre"]);
  // Dès la nuit 2, la Fée enchante comme d'habitude.
  sans.tour = 2;
  sans.attente = [];
  sans.commencerNuit();
  assert.ok(sans.file.includes("fee"));
});

test("Prise d'otage désactivée : le Conquistador voté meurt comme un autre", () => {
  const roles = ["loup", "conquistador", "villageois", "villageois", "villageois"];
  const avec = tableDeManip(roles);
  donnerTag(avec, avec.joueur("j1"), "mort", { cause: "vote" });
  assert.equal(avec.joueur("j1").vivant, true);
  const sans = tableDeManip(roles, { priseDOtage: false });
  donnerTag(sans, sans.joueur("j1"), "mort", { cause: "vote" });
  assert.equal(sans.joueur("j1").vivant, false);
});

/* ---------- Outils du meneur : braise, cascade, places, arrivée, événements, égalité, sauvegarde ---------- */

const tableOutils = (roles: string[], options = {}) =>
  new Partie(roles.map((role, i) => ({ id: `j${i}`, nom: `J${i}`, image: `img${i}`, role })), { aleatoire: () => 0, ...options });

/** Le débat d'une braise : j0 la tient. */
function debatDeBraise(): Partie {
  const p = tableOutils(["loup", "villageois", "villageois", "villageois", "villageois"]);
  while (p.decisionCourante()) p.passer();
  p.leverLeJour(); p.suiteDeLAube(); p.elire("j2");
  p.ouvrirEvenement("patate-chaude"); p.appliquerEvenement(); p.ouvrirDebat();
  return p;
}

test("Manip et braise : donner la braise à la main déplace la VRAIE braise, sans compter de passage", () => {
  const p = debatDeBraise();
  manipulation.ajouterTag(p, "j3", "braise");
  assert.equal(p.braise()!.detenteur!.id, "j3");
  assert.equal(p.aTag(p.joueur("j0"), "braise"), false);
  assert.ok(p.aTag(p.joueur("j3"), "braise"));
  p.exploserLaBraise(180);
  assert.equal(p.joueur("j3").vivant, false, "c'est le bon porteur qui meurt");
  assert.equal(p.joueur("j0").vivant, true);
});

test("Manip et braise : on ne retire pas la braise à son porteur, même avec « Tout retirer »", () => {
  const p = debatDeBraise();
  assert.throws(() => manipulation.retirerTag(p, "j0", "braise"), /donnez-la/);
  manipulation.retirerTousLesTags(p, "j0");
  assert.ok(p.aTag(p.joueur("j0"), "braise"));
  const sans = tableOutils(["loup", "villageois", "villageois"]);
  assert.throws(() => manipulation.ajouterTag(sans, "j1", "braise"), /Aucune braise/);
});

test("Ramener en cascade : l'amoureux mort de chagrin revient avec lui", () => {
  const p = tableOutils(["loup", "villageois", "villageois", "villageois", "villageois"]);
  manipulation.ajouterTag(p, "j1", "amoureux", "j2");
  manipulation.tuer(p, "j1");
  assert.deepEqual(manipulation.mortsLiees(p, "j1").map(j => j.id), ["j2"]);
  manipulation.ramener(p, "j1");
  assert.equal(p.joueur("j1").vivant, true);
  assert.equal(p.joueur("j2").vivant, true);
  assert.equal(p.aTag(p.joueur("j2"), "mort"), false);
});

test("Ramener en cascade : la victime du tir du Chasseur revient avec lui, et l'amoureux de cette victime aussi", () => {
  const p = tableOutils(["loup", "chasseur", "villageois", "villageois", "villageois"]);
  manipulation.ajouterTag(p, "j3", "amoureux", "j4");
  manipulation.tuer(p, "j1");
  assert.equal(p.decisionCourante()?.alias, "chasseur");
  p.jouer({ id: "tirer", cibles: ["j3"] });
  assert.equal(p.joueur("j4").vivant, false, "j4 meurt de chagrin");
  assert.deepEqual(manipulation.mortsLiees(p, "j1").map(j => j.id).sort(), ["j3", "j4"]);
  manipulation.ramener(p, "j1");
  assert.deepEqual(p.joueurs.filter(j => !j.vivant).map(j => j.id), []);
});

test("Ramener : un joueur mort d'autre chose n'est pas ramené avec lui", () => {
  const p = tableOutils(["loup", "villageois", "villageois", "villageois"]);
  manipulation.tuer(p, "j1");
  manipulation.tuer(p, "j2");
  assert.deepEqual(manipulation.mortsLiees(p, "j1"), []);
});

test("Changer de place : deux joueurs échangent leur siège, et les voisins suivent", () => {
  const p = tableOutils(["loup", "villageois", "villageois", "villageois", "villageois"]);
  manipulation.echangerPlaces(p, "j1", "j3");
  assert.deepEqual(p.joueurs.map(j => j.id), ["j0", "j3", "j2", "j1", "j4"]);
  assert.deepEqual(p.voisinsVivants(p.joueur("j0")).map(j => j.id), ["j4", "j3"]);
  assert.throws(() => manipulation.echangerPlaces(p, "j1", "j1"));
});

test("Arrivée en cours de partie : il s'assoit en dernier, vivant, avec ce que sa carte possède au départ", () => {
  const p = tableOutils(["loup", "villageois", "villageois"]);
  p.ajouterJoueur({ id: "nouveau", nom: "Zoé", image: "", role: "marchand" });
  const zoe = p.joueur("nouveau");
  assert.equal(p.joueurs[p.joueurs.length - 1].id, "nouveau");
  assert.equal(zoe.vivant, true);
  assert.ok(p.aTag(zoe, "or"));
  assert.throws(() => p.ajouterJoueur({ id: "nouveau", nom: "Zoé", image: "", role: "villageois" }), /déjà/);
});

test("Événements désactivés : jamais tirés ni proposés ; le Soleil reste", () => {
  const p = tableOutils(["loup", "villageois", "villageois"], { evenementsDesactives: ["pantomime", "jeux-de-la-mort", "soleil"] });
  const possibles = p.evenementsPossibles().map(e => e.alias);
  assert.equal(possibles.includes("pantomime"), false);
  assert.equal(possibles.includes("jeux-de-la-mort"), false);
  assert.ok(possibles.includes("soleil"));
});

test("Égalité au vote : le rappel dit que le maire décide", () => {
  const p = tableOutils(["loup", "villageois", "villageois", "villageois"]);
  while (p.decisionCourante()) p.passer();
  p.leverLeJour(); p.suiteDeLAube(); p.elire("j2");
  p.ouvrirEvenement("soleil"); p.appliquerEvenement(); p.ouvrirDebat(); p.ouvrirVote();
  assert.ok(p.rappelsDuVote().some(r => r.includes("égalité") && r.includes("J2")));
});

test("Sauvegarde : la partie passe par du texte (JSON) et revient identique, images remises", () => {
  const p = tableOutils(["loup", "sorciere", "villageois", "villageois"], { relique: "fontaine-de-fee", evenementsDesactives: ["pantomime"] });
  p.jouer({ id: "devorer", cibles: ["j2"] });
  const texte = JSON.stringify(p.sauvegarde());
  assert.equal(texte.includes("img1"), false, "les images ne sont pas dans la sauvegarde");
  const q = Partie.restaurer(JSON.parse(texte), { joueurs: { j0: "img0", j1: "img1", j2: "img2", j3: "img3" }, apparence: {} });
  assert.equal(q.joueur("j1").image, "img1");
  assert.equal(q.relique.alias, "fontaine-de-fee");
  assert.deepEqual(q.evenementsDesactives, ["pantomime"]);
  assert.equal(q.decisionCourante()?.alias, p.decisionCourante()?.alias, "la nuit reprend à la même carte");
  assert.ok(q.aTag(q.joueur("j2"), "mordu"));
  // Et elle continue de jouer : la suite de la nuit, l'aube, la victime.
  while (q.decisionCourante()) q.passer();
  q.leverLeJour();
  assert.equal(q.joueur("j2").vivant, false);
});

test("Sauvegarde : un événement en cours est retrouvé par son alias", () => {
  const p = debatDeBraise();
  const q = Partie.restaurer(JSON.parse(JSON.stringify(p.sauvegarde())), { joueurs: {}, apparence: {} });
  assert.equal(q.evenement?.alias, "patate-chaude");
  assert.equal(q.braise()!.detenteur!.id, "j0");
});

/* ---------- Troisième série de simulations : les suites ---------- */

const OPTIONS_PAR_DEFAUT = {
  cartesFantomes: false, totem: false, hybrides: "eveilles" as const, choixHybride: true, priseDOtage: true, evenementsDesactives: []
};

test("Manip : le porteur de la braise sort du jeu, elle revient à l'oracle, qui la donne au maire", () => {
  const p = debatAvecEvenement("patate-chaude"); // porteur j0, maire j1
  manipulation.sortirDuJeu(p, "j0");
  assert.equal(p.braise()!.chezLOracle, true);
  assert.equal(p.aTag(p.joueur("j0"), "braise"), false);
  p.passerLaBraise(undefined, 10);
  assert.equal(p.braise()!.detenteur!.id, "j1", "l'oracle ne choisit pas : le maire");
});

test("Manip : tuer l'amoureux du porteur de la braise la rend aussi à l'oracle (chagrin)", () => {
  const p = debatAvecEvenement("patate-chaude");
  lierAmoureux(p, "j0", "j3");
  manipulation.tuer(p, "j3");
  assert.equal(p.joueur("j0").vivant, false);
  assert.equal(p.braise()!.chezLOracle, true);
});

test("Manip : le dernier loup sort en plein débat, la partie se termine tout de suite", () => {
  const p = debatAvecEvenement("soleil");
  manipulation.sortirDuJeu(p, "j0");
  assert.equal(p.verifierApresCorrection(), true);
  assert.equal(p.phase, "fin");
  assert.equal(p.vainqueur, "Le village");
});

test("Manip : en pleine nuit, la victoire vide la file ; une décision urgente la fait attendre", () => {
  const p = partieAvec(["loup", "villageois", "villageois", "voyante", "villageois"]);
  manipulation.sortirDuJeu(p, "j0");
  assert.equal(p.verifierApresCorrection(), true);
  assert.deepEqual(p.file, []);
  assert.equal(p.decisionCourante(), undefined);

  const q = partieAvec(SIMPLE, { totem: true }); // le don du totem attend
  manipulation.sortirDuJeu(q, "j0");
  assert.equal(q.verifierApresCorrection(), false);
  assert.notEqual(q.phase, "fin");
  // Une correction sans vainqueur ne change rien.
  assert.equal(debatAvecEvenement("soleil").verifierApresCorrection(), false);
});

test("Options en cours de partie : la prise d'otage décochée au jour 1 vaut pour ce vote", () => {
  const p = voteDuPremierJour(TABLE_CONQUISTADOR, "j2");
  assert.equal(p.reglerOptions({ ...OPTIONS_PAR_DEFAUT, priseDOtage: false }), true);
  assert.ok(p.journal.at(-1)!.texte!.includes("options"));
  p.voter("j1");
  assert.equal(p.joueur("j1").vivant, false, "il meurt comme un autre");
  assert.equal(p.reglerOptions({ ...OPTIONS_PAR_DEFAUT, priseDOtage: false }), false, "rien de changé, rien au journal");
});

test("Options en cours de partie : décoché, le totem n'est plus proposé avant le vote", () => {
  const p = partieAvec(SIMPLE, { totem: true });
  p.jouer({ id: "donner", cibles: ["j2"] });
  p.reglerOptions({ ...OPTIONS_PAR_DEFAUT, totem: false });
  while (p.decisionCourante()) p.passer();
  p.leverLeJour(); p.suiteDeLAube(); p.elire("j1");
  p.ouvrirEvenement("soleil"); p.appliquerEvenement(); p.ouvrirDebat(); p.ouvrirVote();
  assert.equal(p.decisionCourante(), undefined, "pas de question du totem");
  assert.equal(p.aTag(p.joueur("j2"), "totem"), false, "décoché, le détenteur le rend (sixième série, partie 63)");
});

test("Options en cours de partie : un événement décoché n'est plus tiré", () => {
  const p = jourAvecMaire();
  const tous = p.evenementsPossibles().map(e => e.alias).filter(a => a !== "soleil");
  p.reglerOptions({ ...OPTIONS_PAR_DEFAUT, evenementsDesactives: tous });
  assert.deepEqual(p.evenementsPossibles().map(e => e.alias), ["soleil"]);
});

test("Rapport de l'aube : un joueur ramené par l'oracle n'est plus annoncé mort", () => {
  const p = partieAvec(["loup", "villageois", "villageois", "villageois", "villageois"]);
  p.jouer({ id: "devorer", cibles: ["j2"] });
  p.leverLeJour();
  assert.deepEqual(p.morts().map(m => m.joueur.id), ["j2"]);
  manipulation.ramener(p, "j2");
  assert.deepEqual(p.morts(), []);
  manipulation.tuer(p, "j2");
  assert.deepEqual(p.morts().map(m => [m.joueur.id, m.cause]), [["j2", "oracle"]], "une seule fois, avec la dernière cause");
});

/* ---------- Quatrième série de simulations : les suites ---------- */

test("Préparer : trop de loups pour la table, l'oracle est prévenu", () => {
  assert.match(partieJoueeDAvance(4, 2)!, /première aube/);
  assert.match(partieJoueeDAvance(5, 2)!, /première victime/);
  assert.match(partieJoueeDAvance(7, 3)!, /première victime/);
  assert.equal(partieJoueeDAvance(6, 2), undefined);
  assert.equal(partieJoueeDAvance(8, 2), undefined);
});

test("Options : le journal nomme ce qui change ; un réalignement (Annuler) n'écrit rien", () => {
  const p = partieAvec(SIMPLE);
  p.reglerOptions({ ...OPTIONS_PAR_DEFAUT, priseDOtage: false, evenementsDesactives: ["sauf-conduit"] });
  const ligne = p.journal.at(-1)!.texte!;
  assert.ok(ligne.includes("prise d'otage : non"), ligne);
  assert.ok(ligne.includes("événements retirés : Asile du temple"), ligne);
  const copie = partieAvec(SIMPLE);
  const n = copie.journal.length;
  assert.equal(copie.reglerOptions({ ...OPTIONS_PAR_DEFAUT, priseDOtage: false }, false), true);
  assert.equal(copie.journal.length, n, "aucune ligne");
  assert.equal(copie.priseDOtage, false);
});

test("Options : choix de camp décoché pendant la question de la Fée, nuit 1 : elle n'est plus appelée", () => {
  const p = partieAvec(["loup", "fee", "villageois", "villageois", "villageois"]);
  jouerJusqua(p, "fee");
  p.reglerOptions({ ...OPTIONS_PAR_DEFAUT, choixHybride: false });
  assert.notEqual(p.decisionCourante()?.alias, "fee");
  assert.ok(!p.file.includes("fee"));
});

test("Options : passer les hybrides en « Éveillés » fait perdre une meute sans vrai loup", () => {
  const p = partieAvec(["loup", "fee", "villageois", "villageois", "villageois", "villageois"], { hybrides: "freres" });
  jouerJusqua(p, "fee");
  p.jouer({ id: "devenir", cibles: [] });
  manipulation.tuer(p, "j0");
  assert.equal(p.verifierApresCorrection(), false, "en frères de meute, la Fée chasse encore");
  p.reglerOptions({ ...OPTIONS_PAR_DEFAUT, hybrides: "eveilles" });
  assert.equal(p.verifierApresCorrection(), true);
  assert.match(p.vainqueur!, /village/);
});

/** Nuit 1 avec totem donné à `detenteur`, puis le jour jusqu'à la nuit 2 (sans vote). */
function totemJusquALaNuitDeux(detenteur: string, avantLaNuit?: (p: Partie) => void): Partie {
  const p = partieAvec(SIMPLE, { totem: true });
  p.jouer({ id: "donner", cibles: [detenteur] });
  while (p.decisionCourante()) p.passer();
  p.leverLeJour(); p.suiteDeLAube(); p.elire("j1");
  p.ouvrirEvenement("soleil"); p.appliquerEvenement(); p.ouvrirDebat(); p.ouvrirVote();
  avantLaNuit?.(p);
  while (p.decisionCourante()) p.passer();
  p.voter(null);
  p.nuitSuivante();
  return p;
}

test("Totem : son détenteur part sans l'utiliser, l'oracle le redonne à la nuit suivante", () => {
  const p = totemJusquALaNuitDeux("j2", q => manipulation.sortirDuJeu(q, "j2"));
  assert.equal(p.decisionCourante()?.alias, "totem-don");
  assert.match(p.decisionCourante()!.decision.message ?? "", /entre les mains de l'oracle/);
  assert.equal(p.aTag(p.joueur("j2"), "totem"), false, "l'absent ne le garde pas");
  p.jouer({ id: "donner", cibles: ["j3"] });
  assert.ok(p.aTag(p.joueur("j3"), "totem"));
});

test("Totem : utilisé, il est détruit et jamais redonné ; gardé, il n'est pas redonné", () => {
  const p = totemJusquALaNuitDeux("j2", q => q.jouer({ id: "utiliser", cibles: [] }));
  assert.notEqual(p.decisionCourante()?.alias, "totem-don");
  const q = totemJusquALaNuitDeux("j2");
  assert.notEqual(q.decisionCourante()?.alias, "totem-don", "j2 l'a toujours");
});

test("Totem : coché en cours de partie, il est donné à la nuit suivante", () => {
  const p = partieAvec(SIMPLE);
  p.reglerOptions({ ...OPTIONS_PAR_DEFAUT, totem: true });
  while (p.decisionCourante()) p.passer();
  p.leverLeJour(); p.suiteDeLAube(); p.elire("j1");
  p.ouvrirEvenement("soleil"); p.appliquerEvenement(); p.ouvrirDebat(); p.ouvrirVote();
  p.voter(null);
  p.nuitSuivante();
  assert.equal(p.decisionCourante()?.alias, "totem-don");
});

/* ---------- Cinquième série de simulations : les suites ---------- */

test("Préparer : 6 joueurs, 2 loups et une Fée, l'avertissement le dit au conditionnel", () => {
  const hybrides = hybridesQuiPeuventBasculer(["loup", "loup", "fee", "villageois", "villageois", "villageois"], true);
  assert.deepEqual(hybrides, ["fee"]);
  assert.equal(partieJoueeDAvance(6, 2), undefined);
  assert.equal(partieJoueeDAvance(6, 2, ["Fée"]), "Si Fée rejoint les loups, ils gagnent à la première aube, sans même tuer.");
  assert.match(partieJoueeDAvance(9, 2, ["Fée", "Rat"])!, /^Si Fée et Rat rejoignent les loups, ils gagnent dès leur première victime/);
  assert.equal(partieJoueeDAvance(10, 2, ["Fée"]), undefined, "la table tient même si la Fée bascule");
  assert.deepEqual(hybridesQuiPeuventBasculer(["fee", "rat", "pretre"], false), [], "sans le choix de camp, personne ne bascule");
  assert.match(partieJoueeDAvance(4, 2, ["Fée"])!, /^Avec 4 joueurs/, "le certain passe avant le possible");
});

test("Options : les noms changés s'appliquent à la partie en cours, sans ligne au journal", () => {
  const p = partieAvec(SIMPLE);
  const n = p.journal.length;
  assert.equal(p.reglerAffichage({ j1: "Jules", inconnu: "X" }, APPARENCE_VIDE), true);
  assert.equal(p.joueur("j1").nom, "Jules");
  assert.equal(p.journal.length, n);
  assert.equal(p.reglerAffichage({ j1: "Jules" }, APPARENCE_VIDE), false, "rien de neuf");
});

const APPARENCE_VIDE = {};

test("Options : une carte renommée l'est tout de suite dans la partie en cours", () => {
  const p = partieAvec(["loup", "voyante", "villageois", "villageois", "villageois"]);
  assert.equal(p.reglerAffichage({}, { voyante: { titre: "Chamane" } }), true);
  assert.equal(p.titre("voyante"), "Chamane");
});

/* ---------- Sixième série de simulations : les suites ---------- */

test("Braise sacrée : annuler une explosion la relance, sans qu'elle réexplose aussitôt", () => {
  const p = debatAvecEvenement("patate-chaude");
  let ecoule = 0;
  while (!p.braiseDoitExploser(ecoule)) ecoule++;
  const avant = p.copie();
  p.exploserLaBraise(ecoule);
  assert.notEqual(p.phase, "debat");
  assert.ok(p.braiseAExploseDepuis(avant.journal.length));
  avant.relancerLaBraise(ecoule);
  assert.equal(avant.braiseDoitExploser(ecoule), false, "le temps d'explosion est repoussé");
  assert.ok(avant.braiseDoitExploser(ecoule + 180), "au plus 3 minutes plus tard");
  assert.equal(avant.braise()!.depuis, ecoule, "le porteur la garde, son attente repart");
  assert.match(avant.journal.at(-1)!.texte!, /annule l'explosion/);
  assert.equal(avant.braiseAExploseDepuis(0), false);
});

test("Options : décocher le totem le retire à son détenteur, et la question du totem disparaît", () => {
  const p = partieAvec(SIMPLE, { totem: true });
  p.jouer({ id: "donner", cibles: ["j2"] });
  p.reglerOptions({ ...OPTIONS_PAR_DEFAUT, totem: false });
  assert.equal(p.aTag(p.joueur("j2"), "totem"), false);
  assert.match(p.journal.at(-1)!.texte!, /rend son totem/);
  const q = partieAvec(SIMPLE, { totem: true });
  assert.equal(q.decisionCourante()?.alias, "totem-don");
  q.reglerOptions({ ...OPTIONS_PAR_DEFAUT, totem: false });
  assert.notEqual(q.decisionCourante()?.alias, "totem-don", "plus de totem à donner");
});

test("Options : un événement retiré pendant qu'il est affiché est remplacé ; validé, il reste", () => {
  const p = partieAvec(SIMPLE);
  while (p.decisionCourante()) p.passer();
  p.leverLeJour(); p.suiteDeLAube(); p.elire("j1");
  p.ouvrirEvenement("sauf-conduit");
  p.reglerOptions({ ...OPTIONS_PAR_DEFAUT, evenementsDesactives: ["sauf-conduit"] });
  assert.notEqual(p.evenement?.alias, "sauf-conduit");
  assert.match(p.journal.at(-1)!.texte!, /nouveau tirage/);
  const q = partieAvec(SIMPLE);
  while (q.decisionCourante()) q.passer();
  q.leverLeJour(); q.suiteDeLAube(); q.elire("j1");
  q.ouvrirEvenement("soleil"); q.appliquerEvenement();
  q.reglerOptions({ ...OPTIONS_PAR_DEFAUT, evenementsDesactives: ["sauf-conduit"] });
  assert.equal(q.evenement?.alias, "soleil");
});

test("Options : cartes fantômes décochées en pleine nuit, celles qui restent ne sont plus appelées", () => {
  const p = new Partie(SIMPLE.map((role, i) => ({ id: `j${i}`, nom: `J${i}`, image: "", role })),
    { cartesFantomes: true, cartesActives: [...SIMPLE, "voyante", "sorciere"] });
  p.reglerOptions({ ...OPTIONS_PAR_DEFAUT, cartesFantomes: false });
  const appels: string[] = [];
  while (p.decisionCourante()) { appels.push(p.decisionCourante()!.alias); p.passer(); }
  assert.ok(!appels.includes("voyante") && !appels.includes("sorciere"), appels.join(","));
});

/* ---------- Septième série (simulation au hasard) : les suites ---------- */

test("Manip : le maire tué puis remplacé, ramené, rend son écharpe ; seul, il la garde", () => {
  const p = partieAvec(SIMPLE);
  while (p.decisionCourante()) p.passer();
  p.leverLeJour(); p.suiteDeLAube(); p.elire("j1");
  manipulation.sortirDuJeu(p, "j1");
  p.nommerMaire("j2");
  manipulation.ramener(p, "j1");
  assert.deepEqual(p.joueursAvecTag("maire").map(j => j.id), ["j2"]);
  assert.match(p.journal.at(-1)!.texte!, /n'est plus maire/);
  const q = partieAvec(SIMPLE);
  while (q.decisionCourante()) q.passer();
  q.leverLeJour(); q.suiteDeLAube(); q.elire("j1");
  manipulation.sortirDuJeu(q, "j1");
  manipulation.ramener(q, "j1");
  assert.deepEqual(q.joueursAvecTag("maire").map(j => j.id), ["j1"], "pas d'autre maire : il le reste");
});
