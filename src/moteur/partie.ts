import { aube } from "./aube";
import { melanger, type Aleatoire } from "./distribution";
import { appliquerResultat, tourDeCarte } from "./donner";
import { EVENEMENTS, LISTE_EVENEMENTS } from "./evenements";
import { ALIAS_JEUX, decisionDesJeux, jouerLesJeux } from "./jeux-de-la-mort";
import { ALIAS_RECITATION, decisionDeLaRecitation } from "./evenements/demon-des-nombres";
import { ANNONCE_EXPLOSION, braiseExplosee, exploserLaBraise, ORACLE as ORACLE_BRAISE, passerLaBraise, porteurDeLaBraise, rechargerLaBraise } from "./patate";
import { MODE_HYBRIDES_PAR_DEFAUT, MODES_HYBRIDES, type ModeHybrides } from "./hybrides";
import { donnerTag } from "./recevoir";
import { RELIQUE_PAR_DEFAUT, RELIQUES } from "./reliques";
import { ROLES } from "./roles";
import { peutAgir } from "./tours";
import type {
  ChoixFait, CoteDeTable, Decision, DroitsDuJour, Entree, Evenement, Info, Joueur, Phase, Relique, Role, TypeCible
} from "./types";
import { verifierVictoire } from "./victoire";

export interface JoueurInitial {
  id: string;
  nom: string;
  image: string;
  role: string;
}

export type Apparence = Record<string, { titre?: string; image?: string }>;

export interface OptionsPartie {
  apparence?: Apparence;
  aleatoire?: Aleatoire;
  cartesActives?: string[];  // cartes activées dans Options, distribuées ou non
  cartesFantomes?: boolean;  // appeler la nuit les cartes activées que personne n'a reçues
  relique?: string;          // alias de la relique de la partie ; absent = la Pyramide de Chichén Itzá (aucun effet)
  totem?: boolean;           // totem d'immunité : donné la nuit 1, utilisable avant chaque vote
  hybrides?: ModeHybrides;   // comment les hybrides passés chez les loups vivent avec la meute (hybrides.ts)
  choixHybride?: boolean;    // les cartes hybrides choisissent leur camp (absent = oui)
  priseDOtage?: boolean;     // le Conquistador voté peut prendre le maire en otage (absent = oui)
  evenementsDesactives?: string[]; // événements que l'oracle ne veut pas ce soir (Options) ; le Soleil reste toujours
}

/** Les options qu'Options peut changer en cours de partie (Partie.reglerOptions) : toutes, sauf la relique. */
export type OptionsReglables = Required<Pick<OptionsPartie, "cartesFantomes" | "totem" | "hybrides" | "choixHybride" | "priseDOtage" | "evenementsDesactives">>;

export interface DecisionCourante {
  alias: string;
  titre: string;            // POURQUOI ici : un événement n'est pas dans le registre des rôles,
  image: string;            // l'interface ne peut donc pas les retrouver avec partie.titre(alias)
  moi?: Joueur;             // absent pour une carte fantôme : personne ne la porte ; le maire pour un événement
  porteurs: Joueur[];
  decision: Decision;
  urgente: boolean;         // décision en attente (ex. le Chasseur qui meurt)
  evenement?: boolean;      // décision d'un événement du jour (le maire désigne)
}

/**
 * Tags qui empêchent un joueur de faire son rôle, avec le libellé affiché à l'oracle.
 * RÉUTILISABLE : une nouvelle cause de blocage = une ligne ici, rien dans les rôles.
 */
/**
 * Alias de la décision urgente d'une relique dans `attente` (avec les alias des rôles : « chasseur », « rat »…).
 * POURQUOI une valeur à part : ce n'est pas un rôle, ROLES[ALIAS_RELIQUE] n'existe pas ; decisionCourante()
 * et jouer() le reconnaissent avant de chercher un rôle.
 */
const ALIAS_RELIQUE = "relique";

/**
 * Pseudo-cartes : des décisions URGENTES qui ne sont ni un rôle ni la relique, mais une règle de la partie.
 * Même principe que ALIAS_RELIQUE : decisionCourante() et jouer() les reconnaissent avant de chercher un rôle.
 *   totem-don      : la nuit 1, l'oracle donne le totem d'immunité ;
 *   totem          : avant chaque vote, le détenteur du totem l'utilise-t-il ?
 *   pouvoir-du-vote : chaque matin, le loup mort de la roulotte maléfique fait-il passer le vote ?
 */
const ALIAS_TOTEM_DON = "totem-don";
const ALIAS_TOTEM = "totem";
const ALIAS_POUVOIR_DU_VOTE = "pouvoir-du-vote";
const PSEUDO_CARTES = [ALIAS_TOTEM_DON, ALIAS_TOTEM, ALIAS_POUVOIR_DU_VOTE, ALIAS_JEUX, ALIAS_RECITATION];

const TAGS_BLOQUANTS: Record<string, string> = {
  enchante: "enchanté, il garde les yeux fermés",
  maudit: "maudit par la pleureuse, il ne fait pas son rôle",
  impuissant: "privé de pouvoir depuis que le village a éliminé l'Ancien",
  catatonique: "catatonique depuis qu'il a vu l'aberration",
  otage: "pris en otage par le conquistador"
};

export function nbCibles(type: TypeCible = "aucune"): number {
  if (type === "aucune") return 0;
  if (type === "deux_joueurs") return 2;
  return 1;
}

/**
 * État d'une partie + déroulé des phases.
 * Ne contient AUCUNE règle de rôle : celles-ci vivent dans roles/*.ts et recevoir.ts.
 */
export class Partie {
  joueurs: Joueur[];
  tour = 1;
  phase: Phase = "nuit";
  journal: Entree[] = [];
  infos: (Info & { tour: number; phase: Phase })[] = [];
  file: string[] = [];                               // cartes restant à appeler cette nuit
  attente: { alias: string; joueur: string }[] = []; // décisions urgentes (Chasseur…)
  evenement?: Evenement;
  evenementApplique = false;                         // l'effet de l'événement du jour a eu lieu
  evenementEntame = false;                           // une décision de l'événement a déjà été jouée : il ne peut plus être remplacé
  /** Ce que l'événement du jour retient d'une décision à l'autre (la balle de la roulotte). Vidé à chaque nouvel événement. */
  etatDuJour: Record<string, any> = {};
  /** Ce que les événements retiennent d'un jour à l'autre (le pouvoir du loup mort, la nuit bridée, le jour sauté). */
  etatEvenements: Record<string, any> = {};
  private totemActif: boolean;                       // option de la partie : un totem d'immunité circule
  private totemUtilise = false;                      // le totem a servi : il est détruit, on ne le redonne plus
  peutRevoter = false;                               // l'événement propose un second vote (Coup double)
  private aRevote = false;                           // le second vote du jour a déjà eu lieu
  reportDuSablier?: number;                          // secondes restantes, pour le débat du lendemain
  private dureeImposee?: number;                     // minutes, imposées par la suite du Sablier
  vainqueur?: string;
  plaidoirie?: string;                               // id du joueur qui a racheté son vote : il parle seul
  voteEnSuspens?: string;                            // id de l'accusé, tant qu'un rôle doit trancher (avantVote)
  debutPhase = 0;                                    // index du journal au début de la phase
  aleatoire: Aleatoire;
  private apparence: Apparence;

  cartesHorsJeu: string[];    // cartes activées que personne n'a reçues
  cartesDuSavant: string[];   // 3 cartes hors jeu, tirées seulement si le Loup savant est actif
  private cartesFantomes: boolean;

  /**
   * La relique de la partie (toujours une : la Pyramide de Chichén Itzá ne fait rien). Voir types.ts, Relique.
   * ATTENTION : assignée AVANT les crochets debut() des rôles, car donnerTag() l'interroge déjà.
   */
  relique: Relique;
  /** L'option « Hybrides » (page Options) : voir hybrides.ts. */
  modeHybrides: ModeHybrides;
  /**
   * Les cartes hybrides ont-elles le choix de leur camp ? Sinon Fée, Prêtre et Beau Parleur restent du village
   * (leur question de la nuit 1 n'est pas posée), et le Rat mordu ne peut que mordre un loup.
   */
  choixHybride: boolean;
  /** Le Conquistador voté avec sa balle prend-il le maire en otage, ou meurt-il comme un autre ? */
  priseDOtage: boolean;
  /** Les événements retirés du tirage par l'oracle (Options). */
  evenementsDesactives: string[];
  /** Ce que la relique retient d'un tour à l'autre (première victime déjà prise, larme utilisée…). */
  etatRelique: Record<string, any> = {};

  constructor(joueurs: JoueurInitial[], options: OptionsPartie = {}) {
    this.apparence = options.apparence ?? {};
    this.aleatoire = options.aleatoire ?? Math.random;
    this.cartesFantomes = options.cartesFantomes ?? false;
    this.totemActif = options.totem ?? false;
    this.modeHybrides = options.hybrides ?? MODE_HYBRIDES_PAR_DEFAUT;
    this.choixHybride = options.choixHybride ?? true;
    this.priseDOtage = options.priseDOtage ?? true;
    this.evenementsDesactives = options.evenementsDesactives ?? [];
    // POURQUOI le repli sur le défaut si l'alias est inconnu : des réglages enregistrés peuvent citer
    // une relique supprimée du code depuis ; mieux vaut la Pyramide de Chichén Itzá qu'une partie qui plante.
    this.relique = RELIQUES[options.relique ?? RELIQUE_PAR_DEFAUT] ?? RELIQUES[RELIQUE_PAR_DEFAUT];
    this.joueurs = joueurs.map(j => ({
      ...j,
      vivant: true,
      tags: [],
      memoire: this.role(j.role).init?.() ?? {}
    }));

    const cartesActives = options.cartesActives ?? [];
    const distribuees = new Set(joueurs.map(j => j.role));
    this.cartesHorsJeu = cartesActives.filter(alias => !distribuees.has(alias));

    // ATTENTION : exception à « aucune règle de rôle ici ». Les 3 cartes doivent exister dès que
    // le Loup savant est ACTIF, même s'il n'est pas distribué (la Voyante peut les sonder) :
    // aucun joueur ne peut donc les tirer, c'est la partie qui le fait au lancement.
    const loupSavantActif = cartesActives.includes("loup-savant");
    this.cartesDuSavant = loupSavantActif ? melanger(this.cartesHorsJeu, this.aleatoire).slice(0, 3) : [];

    // Crochet debut() : ce que chaque rôle possède avant la nuit 1 (l'or du Marchand).
    // POURQUOI par appliquerResultat et pas init() : init() remplit la memoire du rôle, invisible
    // des autres ; un TAG passe par donnerTag, apparaît au journal et peut changer de main.
    for (const joueur of this.joueurs) {
      appliquerResultat(this, this.roleDe(joueur).debut?.(this, joueur), joueur.role);
    }

    // Puis la relique, APRÈS les rôles : l'Copal d'Itzamná choisit un loup, qui doit déjà être en place.
    if (this.relique.alias !== RELIQUE_PAR_DEFAUT) {
      this.log({ type: "info", texte: `Relique en jeu : ${this.relique.titre}.` });
    }
    appliquerResultat(this, this.relique.debut?.(this), `relique:${this.relique.alias}`);

    // ATTENTION : en dernier, car la file de la nuit 1 lit cartesHorsJeu et cartesFantomes.
    this.commencerNuit();
  }

  /* ================= Accès ================= */

  role(alias: string): Role {
    const r = ROLES[alias];
    if (!r) throw new Error(`Rôle inconnu : ${alias}`);
    return r;
  }
  roleDe(j: Joueur): Role { return this.role(j.role); }
  /**
   * Cet alias est-il une carte ? Une source de tag peut aussi être « vote », l'id d'un joueur, un événement…
   * POURQUOI ici : un rôle ne peut pas importer le registre ROLES (le registre l'importe lui-même : boucle).
   */
  estUneCarte(alias: string): boolean { return ROLES[alias] !== undefined; }
  titre(alias: string): string { return this.apparence[alias]?.titre || this.role(alias).titre; }
  image(alias: string): string { return this.apparence[alias]?.image || this.role(alias).image; }

  joueur(id: string): Joueur {
    const j = this.joueurs.find(j => j.id === id);
    if (!j) throw new Error(`Joueur inconnu : ${id}`);
    return j;
  }
  vivants(): Joueur[] { return this.joueurs.filter(j => j.vivant); }
  joueursAvecRole(alias: string): Joueur[] { return this.vivants().filter(j => j.role === alias); }

  /**
   * Joueurs vivants appelés quand la carte `alias` joue : ceux qui ont ce rôle,
   * plus ceux dont le rôle la « rejoint » (le Loup succube se réveille avec les loups).
   * POURQUOI pas joueursAvecRole : un Loup succube seul survivant doit encore pouvoir dévorer.
   */
  porteursDe(alias: string): Joueur[] {
    // Carte sans porteur fixe (Réunion des amoureux) : elle calcule elle-même qui se réveille.
    // ATTENTION : ROLES[alias] et pas this.role(alias), car alias peut être une source qui
    // n'est pas une carte ("vote", l'id d'un joueur…), voir transmettreLOr dans recevoir.ts.
    const calculerLesPorteurs = ROLES[alias]?.porteurs;
    if (calculerLesPorteurs) return calculerLesPorteurs(this);

    return this.vivants().filter(j => {
      const aCeRole = j.role === alias;
      const rejointCetteCarte = this.roleDe(j).rejoint?.includes(alias) ?? false;
      const hybrideDeLaMeute = alias === "loup" && this.seReveilleAvecLaMeute(j);
      return aCeRole || rejointCetteCarte || hybrideDeLaMeute || this.carteImitee(j) === alias;
    });
  }

  /* ---------- Les hybrides passés chez les loups (option « Hybrides », voir hybrides.ts) ---------- */

  /** Une carte hybride du camp des loups : Rat-garou, Faux Parleur, Prêtre impur, Alux. */
  estHybrideDesLoups(j: Joueur): boolean {
    const role = this.roleDe(j);
    return !!role.hybride && role.camp === "loups";
  }

  /** Les VRAIS loups vivants : les cartes du camp des loups qui ne sont pas hybrides (le Fou n'en est pas un). */
  vraisLoupsVivants(): Joueur[] {
    return this.vivants().filter(j => this.roleDe(j).camp === "loups" && !this.roleDe(j).hybride);
  }

  /**
   * Cet hybride se réveille-t-il avec la meute (carte « loup ») ?
   * ATTENTION : sans vrai loup vivant, seuls les « frères de meute » chassent encore ; les autres vont mourir à l'aube.
   */
  private seReveilleAvecLaMeute(j: Joueur): boolean {
    if (!this.estHybrideDesLoups(j) || this.modeHybrides === "masques") return false;
    return this.modeHybrides === "freres" || this.vraisLoupsVivants().length > 0;
  }

  /** Les hybrides réveillés avec la meute mais dont l'avis ne compte pas (mode « éveillés ») : rappelés à l'oracle. */
  hybridesSansVoix(): Joueur[] {
    if (this.modeHybrides !== "eveilles") return [];
    return this.porteursDe("loup").filter(j => this.estHybrideDesLoups(j));
  }
  /**
   * Ceux dont l'avis compte au vote des loups : la meute sans le Fou (son vote ne compte pas) ni les hybrides
   * « éveillés ». La meute ne chasse pas si TOUS ceux-là sont empêchés (enchantés, blessés, horrifiés) : le Fou
   * réveillé seul ne choisit pas de victime. S'il n'y a que des sans-voix, ils comptent tous (il faut bien manger).
   */
  votantsDeLaMeute(): Joueur[] {
    const sansVoix = this.hybridesSansVoix();
    const meute = this.porteursDe("loup");
    const votants = meute.filter(j => this.roleDe(j).camp !== "fou" && !sansVoix.includes(j));
    return votants.length ? votants : meute;
  }

  /** Carte volée que ce joueur joue en plus de la sienne (tag "imite" du Skinwalker). */
  carteImitee(j: Joueur): string | undefined {
    const role = j.tags.find(t => t.type === "imite")?.role;
    return typeof role === "string" ? role : undefined;
  }
  joueursAvecTag(tag: string): Joueur[] { return this.vivants().filter(j => this.aTag(j, tag)); }
  aTag(j: Joueur, tag: string): boolean { return j.tags.some(t => t.type === tag); }
  /**
   * j porte-t-il ce tag, posé par cette carte ? Ex. aTagDe(j, "protege", "salvateur") :
   * seule la protection du Salvateur bloque les loups qui lient ou regardent (pas celle d'un événement).
   */
  aTagDe(j: Joueur, tag: string, source: string): boolean {
    // Écaille de Kukulkan : le joueur est protégé du Salvateur « H24 ». Les loups qui lient ou
    // regardent (Loup amoureux, Succube, Voyante, Hypnotiseur) et le Skinwalker posent cette question
    // avant d'agir : la relique répond oui à leur place, sans qu'ils connaissent la relique.
    if (tag === "protege" && source === "salvateur" && this.aTag(j, "ecaille")) return true;
    return j.tags.some(t => t.type === tag && t.source === source);
  }

  /**
   * Les voisins VIVANTS d'un joueur à la table : le premier vivant avant lui, le premier après lui,
   * dans l'ordre des sièges (partie.joueurs), en tournant. Le joueur lui-même est exclu, et un voisin
   * qui est les deux à la fois (table de deux) n'est compté qu'une fois.
   * Utilisé par le Sifflet d'Ah Puch : un voisin mort cette nuit-là est sauté.
   */
  voisinsVivants(joueur: Joueur): Joueur[] {
    const nombre = this.joueurs.length;
    const place = this.joueurs.indexOf(joueur);
    // CONCEPT : ((x % n) + n) % n est le modulo « mathématique » : % seul renverrait un index négatif
    // pour -1. Il fait passer du siège 0 au dernier siège en reculant.
    const prochainVivant = (sens: 1 | -1): Joueur | undefined => {
      for (let pas = 1; pas < nombre; pas++) {
        const candidat = this.joueurs[(((place + sens * pas) % nombre) + nombre) % nombre];
        if (candidat.vivant) return candidat;
      }
      return undefined;
    };
    const avant = prochainVivant(-1);
    const apres = prochainVivant(1);
    const voisins = [avant, apres].filter((v): v is Joueur => v !== undefined);
    // Un seul vivant à table : avant et après sont le même joueur.
    return voisins.filter((v, i) => voisins.findIndex(w => w.id === v.id) === i);
  }

  /** Retire un tag. Avec une profondeur, l'opération est tracée dans le journal. */
  retirerTag(j: Joueur, tag: string, profondeur?: number): void {
    if (!this.aTag(j, tag)) return;
    j.tags = j.tags.filter(t => t.type !== tag);
    if (profondeur !== undefined) this.log({ type: "retire", joueur: j.id, tag, profondeur });
  }

  /**
   * Les joueurs (morts ou vivants) que la mort de j entraîne par chagrin : meta.partenaires de son tag "amoureux".
   * Réseau : Cupidon, le Loup amoureux et le Loup succube peuvent tous lier le même joueur,
   * la liste s'allonge (voir recevoir.ts, case "amoureux"). Liste vide = lien à sens unique.
   */
  partenairesDe(j: Joueur): Joueur[] {
    const ids = j.tags.find(t => t.type === "amoureux")?.partenaires;
    if (!Array.isArray(ids)) return [];
    return ids.map(id => this.joueur(id));
  }

  /** Le joueur auquel l'Arlequin l'a lié cette nuit (tag "lie"), mort ou vivant. */
  partenaireLie(j: Joueur): Joueur | undefined {
    const id = j.tags.find(t => t.type === "lie")?.partenaire;
    return typeof id === "string" ? this.joueur(id) : undefined;
  }

  auHasard<T>(liste: T[]): T | undefined {
    return liste.length ? liste[Math.floor(this.aleatoire() * liste.length)] : undefined;
  }

  log(e: Omit<Entree, "tour" | "phase">): void {
    this.journal.push({ tour: this.tour, phase: this.phase, ...e });
  }

  ajouterInfo(info: Info): void {
    this.infos.push({ ...info, tour: this.tour, phase: this.phase });
    this.log({ type: "info", joueur: info.pour === "tous" ? undefined : info.pour, texte: info.texte });
  }

  mettreEnAttente(alias: string, moi: Joueur): void {
    // Un joueur enchanté, maudit ou sans pouvoir ne fait pas son rôle : aucune décision, aucune
    // réaction (le Chasseur tué ne tire pas, le Rat mordu ne choisit pas). Valable pour tous les rôles.
    if (this.estEmpeche(moi, alias)) return;
    this.attente.push({ alias, joueur: moi.id });
  }

  /**
   * true si le joueur ne peut pas faire son rôle (enchanté, maudit, sans pouvoir…), et la raison est
   * écrite au journal de l'oracle.
   * RÉUTILISABLE : pour les pouvoirs qui agissent tout de suite, sans passer par mettreEnAttente()
   * (la peste du Rat éliminé, le hurlement du Hurleur, les loups blessés par le Paysan). Ils
   * commencent par `if (partie.estEmpeche(moi, alias)) return;`, comme le Chasseur qui ne tire pas.
   */
  estEmpeche(moi: Joueur, alias: string): boolean {
    const raison = this.raisonDuBlocage(moi, TAGS_BLOQUANTS);
    if (raison) {
      this.log({ type: "info", joueur: moi.id, texte: `${moi.nom} est ${raison} : ${this.titre(alias)} ne fait pas son rôle.` });
    }
    return raison !== undefined;
  }

  /**
   * Pourquoi j ne peut pas jouer : le libellé du premier tag bloquant qu'il porte, ou undefined.
   * @param tags les tags qui comptent ici (une étape n'est bloquée que par l'enchantement).
   */
  private raisonDuBlocage(j: Joueur, tags: Record<string, string>): string | undefined {
    const tagBloquant = Object.keys(tags).find(tag => this.aTag(j, tag));
    return tagBloquant ? tags[tagBloquant] : undefined;
  }

  /**
   * Les joueurs sélectionnables pour une option.
   * @param porteurs les joueurs qui jouent la carte ; par défaut, moi seul.
   *
   * Règle de l'Arlequin : un joueur lié qui joue SEUL sa carte ne peut viser que lui-même
   * et son partenaire (même mort : le Chasseur lié dont le partenaire est mort ne peut plus tirer).
   * POURQUOI pas pour une carte de groupe : un seul loup lié ne doit pas restreindre toute la
   * meute ; l'oracle applique la règle de tête.
   */
  ciblesPossibles(type: TypeCible = "aucune", moi?: Joueur, porteurs: Joueur[] = moi ? [moi] : []): Joueur[] {
    const cibles = this.ciblesDuType(type, moi);

    const joueSeul = porteurs.length === 1;
    const partenaire = moi && joueSeul ? this.partenaireLie(moi) : undefined;
    if (!moi || !partenaire) return cibles;

    return cibles.filter(j => j.id === moi.id || j.id === partenaire.id);
  }

  private ciblesDuType(type: TypeCible, moi?: Joueur): Joueur[] {
    // Bâton de foudre du Conquistador : jusqu'à l'aube, personne n'ose approcher ceux qu'il protège.
    const approchables = this.vivants().filter(j => !this.aTag(j, "tonnerre"));
    switch (type) {
      case "aucune": return [];
      case "un_autre": return approchables.filter(j => j.id !== moi?.id);
      case "un_mordu": return this.joueursAvecTag("mordu");
      case "n_importe_qui": return this.joueurs; // morts compris (Conciliabule)
      default: return approchables;
    }
  }

  /* ================= Décisions ================= */

  decisionCourante(): DecisionCourante | undefined {
    const urgente = this.attente[0];
    if (urgente) {
      const moi = this.joueur(urgente.joueur);
      // Décision de la RELIQUE (la Larme d'Ixchel, après la morsure) : ce n'est pas un rôle, son titre
      // et son image viennent d'elle, comme pour un événement.
      if (urgente.alias === ALIAS_RELIQUE) {
        return {
          alias: ALIAS_RELIQUE, titre: this.relique.titre, image: this.relique.image,
          moi, porteurs: this.relique.porteurs?.(this) ?? [moi], decision: this.relique.decision!(this), urgente: true
        };
      }
      const pseudo = this.decisionDePseudoCarte(urgente.alias);
      if (pseudo) return { ...pseudo, urgente: true };
      const role = this.role(urgente.alias);
      return { ...this.carte(urgente.alias), moi, porteurs: [moi], decision: role.decision!(this, moi), urgente: true };
    }
    if (this.phase === "evenement") return this.decisionDeLEvenement();
    if (this.phase !== "nuit") return undefined;

    const alias = this.file[0];
    if (!alias) return undefined;
    const porteurs = this.porteursDe(alias);
    // ATTENTION : pour une carte de groupe, `moi` peut être un joueur qui la « rejoint »
    // (un Loup succube pendant le tour des loups). Ne pas lire sa memoire en croyant tenir un loup.
    const moi = porteurs[0];
    if (!moi) {
      // Carte fantôme : activée mais jamais distribuée, on l'appelle pour faire semblant.
      if (this.estFantome(alias)) {
        return { ...this.carte(alias), porteurs, decision: this.decisionSansAction(alias, "carte fantôme : personne ne l'a reçue, faites semblant"), urgente: false };
      }
      // Plus personne pour jouer cette carte (porteur mort) : on la saute.
      this.file.shift();
      return this.decisionCourante();
    }

    // POURQUOI ici et pas dans chaque rôle : tous les rôles, présents et futurs, se comportent
    // pareil sous l'enchantement de la Fée ou la malédiction de la Pleureuse, sans une ligne de
    // code de leur côté. Une carte de groupe n'est bloquée que si TOUS ses porteurs le sont.
    // ATTENTION : une étape (Conciliabule, Réunion) n'est pas un rôle, la malédiction ne la bloque
    // pas ; sinon le Conciliabule, dont tous les porteurs sont maudits, ne se jouerait jamais.
    const estUneEtape = this.role(alias).porteurs !== undefined;
    const tags = estUneEtape ? { enchante: TAGS_BLOQUANTS.enchante } : TAGS_BLOQUANTS;
    // ATTENTION : pour la meute, seuls comptent ceux qui votent (un Fou non enchanté ne la fait pas chasser).
    const quiJoue = alias === "loup" ? this.votantsDeLaMeute() : porteurs;
    const raisons = quiJoue.map(j => this.raisonDuBlocage(j, tags));
    const tousBloques = raisons.every(raison => raison !== undefined);
    // Roulotte maléfique ratée : cette nuit, les loups ne font que manger. Toute carte du camp des loups
    // autre que la meute elle-même (barbare, hypnotiseur, voyante, amoureux, salamandre…) n'agit pas.
    // POURQUOI ici : comme l'enchantement, la règle vaut pour les rôles présents et futurs, sans les toucher.
    const bridee = this.loupsBrides() && !estUneEtape && alias !== "loup" && this.role(alias).camp === "loups";
    // Balance de Pachacámac : le camp jugé au vote d'hier ne fait rien cette nuit (les loups ne mangent même pas).
    const jugee = !estUneEtape && this.campJugeCetteNuit() === this.role(alias).camp;
    const decision = jugee
      ? this.decisionSansAction(alias, "la Balance de Pachacámac a jugé son camp : cette nuit, il ne fait rien")
      : bridee
        ? this.decisionSansAction(alias, "la roulotte maléfique les a ratés : cette nuit, les loups ne peuvent que manger")
        : tousBloques
          ? this.decisionSansAction(alias, raisons[0]!)
          // POURQUOI en dernier : une carte bloquée ne joue pas, relique ou non (un Loup voyante enchanté ne voit rien).
          : this.relique.remplacerDecision?.(this, alias, moi) ?? this.role(alias).decision!(this, moi);
    return { ...this.carte(alias), moi, porteurs, decision: this.avecLesIntouchables(decision), urgente: false };
  }

  /** Alias, titre et image d'une carte de rôle, tels que l'interface les affiche. */
  private carte(alias: string): { alias: string; titre: string; image: string } {
    return { alias, titre: this.titre(alias), image: this.image(alias) };
  }

  /**
   * Pendant la phase d'événement : la décision du maire, si l'événement en demande une
   * et n'a pas encore été appliqué. Sinon undefined, et l'interface affiche l'écran d'événement.
   */
  private decisionDeLEvenement(): DecisionCourante | undefined {
    const evenement = this.evenement;
    // Le maire, sauf si l'événement désigne un autre acteur (un loup mort pour la roulotte maléfique).
    const acteur = evenement?.acteur ? evenement.acteur(this) : this.joueursAvecTag("maire")[0];
    // POURQUOI attendre evenementEntame : l'oracle lit d'abord l'événement et peut en changer ; ses choix
    // n'apparaissent qu'une fois l'événement validé (appliquerEvenement), et il ne se remplace plus.
    if (!evenement?.decision || this.evenementApplique || !this.evenementEntame || !acteur) return undefined;
    return {
      alias: evenement.alias,
      titre: evenement.titre,
      image: evenement.image,
      moi: acteur,
      porteurs: [acteur],
      decision: evenement.decision(this, acteur),
      urgente: false,
      evenement: true
    };
  }

  private estFantome(alias: string): boolean {
    return this.cartesFantomes && this.cartesHorsJeu.includes(alias);
  }

  /**
   * Les cartes encore à appeler cette nuit, APRÈS celle en cours : l'écran de l'oracle les annonce (« Ensuite : … »).
   * Lecture seule : contrairement à decisionCourante(), ne retire rien de la file.
   * ATTENTION : une estimation. Une carte sans porteur maintenant est omise ; elle peut en gagner un d'ici là
   * (la Réunion des amoureux, après Cupidon), et elle apparaîtra alors.
   */
  aVenirCetteNuit(): string[] {
    if (this.phase !== "nuit") return [];
    return this.file.slice(1).filter(alias => this.porteursDe(alias).length > 0 || this.estFantome(alias));
  }

  /**
   * Une copie indépendante de la partie, pour le bouton « Annuler » de l'oracle (PartieVue garde une pile de copies).
   * CONCEPT : structuredClone copie en profondeur les données (joueurs, tags, mémoires, journal, file…), mais
   * refuse les fonctions. Les objets du REGISTRE (l'événement du jour, la relique) et le hasard sont donc
   * partagés tels quels : ce sont des règles, jamais modifiées pendant la partie.
   * Object.create(Partie.prototype) : la copie est une vraie Partie, avec ses méthodes, sans repasser par le
   * constructeur (qui redistribuerait les cartes et rappellerait les crochets debut()).
   */
  /**
   * La partie en données simples, pour l'enregistrer (stockage.ts) et la reprendre après un rechargement.
   * POURQUOI ces exceptions : `evenement` et `relique` contiennent des fonctions (on n'en garde que l'alias),
   * `aleatoire` en est une. Les images (joueurs, apparence) sont retirées : ce sont de longues data-URL déjà
   * enregistrées dans les réglages, et le stockage du navigateur est limité. restaurer() les remet.
   */
  sauvegarde(): Record<string, unknown> {
    const donnees: Record<string, unknown> = {};
    for (const [cle, valeur] of Object.entries(this)) {
      if (cle === "evenement" || cle === "relique" || cle === "aleatoire" || cle === "apparence") continue;
      donnees[cle] = valeur;
    }
    donnees.joueurs = this.joueurs.map(j => ({ ...j, image: "" }));
    donnees.aliasEvenement = this.evenement?.alias;
    donnees.aliasRelique = this.relique.alias;
    return donnees;
  }

  /**
   * L'inverse de sauvegarde(). Même principe que copie() : on ne repasse pas par le constructeur, qui
   * redistribuerait les cartes.
   * @param images l'image de chaque joueur (par id) et l'apparence des cartes, tirées des réglages
   */
  static restaurer(donnees: Record<string, any>, images: { joueurs: Record<string, string>; apparence: Apparence }): Partie {
    const partie = Object.create(Partie.prototype) as Partie;
    const { aliasEvenement, aliasRelique, ...champs } = donnees;
    Object.assign(partie, champs);
    partie.joueurs = (champs.joueurs as Joueur[]).map(j => ({ ...j, image: images.joueurs[j.id] ?? "" }));
    (partie as any).apparence = images.apparence;
    partie.evenement = aliasEvenement ? EVENEMENTS[aliasEvenement] : undefined;
    partie.relique = RELIQUES[aliasRelique] ?? RELIQUES[RELIQUE_PAR_DEFAUT];
    partie.aleatoire = Math.random;
    // Des parties enregistrées avant ces champs. Le totem : son annonce publique dit s'il a déjà servi.
    partie.evenementsDesactives ??= [];
    partie.totemUtilise ??= partie.infos.some(info => info.texte.includes("a utilisé son totem"));
    return partie;
  }

  copie(): Partie {
    const PARTAGES = new Set(["evenement", "relique", "aleatoire"]);
    const copie = Object.create(Partie.prototype) as Partie;
    for (const [cle, valeur] of Object.entries(this)) {
      (copie as any)[cle] = PARTAGES.has(cle) ? valeur : structuredClone(valeur);
    }
    return copie;
  }

  /** Une décision sans aucun choix : l'interface n'affiche que « Passer ». */
  private decisionSansAction(alias: string, raison: string): Decision {
    return { message: `${this.titre(alias)} se réveille… (${raison}).`, choix: [] };
  }

  /** L'oracle valide un choix pour la décision courante (étapes 2 → 3 → 4). */
  jouer(choix: ChoixFait): void {
    const courante = this.decisionCourante();
    if (!courante) throw new Error("Aucune décision en cours.");
    const option = courante.decision.choix.find(c => c.id === choix.id);
    if (!option) throw new Error(`Choix invalide : ${choix.id}`);
    // POURQUOI recopier les cibles imposées : le moteur (journal, estVise du Hurleur) ne voit que
    // choix.cibles. Une cible connue de la seule carte lui échapperait.
    if (option.cibles) choix = { ...choix, cibles: option.cibles };
    else if (choix.cibles.length !== nbCibles(option.cible)) {
      throw new Error(`« ${option.label} » demande ${nbCibles(option.cible)} cible(s).`);
    }

    // Pseudo-carte (totem, pouvoir du loup mort) : une règle de la partie, pas un rôle.
    if (PSEUDO_CARTES.includes(courante.alias)) {
      this.attente.shift();
      // ATTENTION : les jeux de la mort ne journalisent PAS le choix : l'oracle joue sans connaître le compteur,
      // et le journal (qu'il lit) permettrait de le reconstituer.
      if (courante.alias !== ALIAS_JEUX) {
        this.log({ type: "action", source: courante.alias, joueur: courante.moi?.id, texte: `${courante.titre} : ${choix.id}` });
      }
      this.jouerPseudoCarte(courante.alias, choix, courante.moi);
      return;
    }

    // Une carte fantôme n'a aucun choix : l'option a déjà été refusée plus haut. Ce test rassure TypeScript.
    if (!courante.moi) throw new Error("Carte fantôme : seul « Passer » est possible.");

    // Un événement n'est pas un rôle : pas de file, pas de tourDeCarte. Son agir() reçoit le maire.
    if (courante.evenement) {
      const evenement = this.evenement!;
      this.log({ type: "action", source: evenement.alias, texte: `${evenement.titre} : ${choix.id}` });
      this.evenementEntame = true;
      appliquerResultat(this, evenement.agir?.(choix, this, courante.moi), `evenement:${evenement.alias}`);
      // Événement à plusieurs décisions : il n'est validé qu'à la dernière ; la suivante s'affiche d'elle-même.
      if (evenement.fini && !evenement.fini(this)) return;
      this.evenementApplique = true;
      appliquerResultat(this, this.relique.apresEvenement?.(this, evenement), `relique:${this.relique.alias}`);
      // Un événement qui tue (la roulotte) peut finir la partie ; sauf si un Chasseur doit encore tirer.
      if (!this.attente.length) this.verifier();
      return;
    }

    // Décision urgente de la relique : elle n'est pas un rôle, donc pas de tourDeCarte().
    if (courante.alias === ALIAS_RELIQUE) {
      this.attente.shift();
      this.log({ type: "action", source: this.relique.alias, joueur: courante.moi.id, texte: `${this.relique.titre} : ${choix.id}` });
      appliquerResultat(this, this.relique.agir?.(choix, this), `relique:${this.relique.alias}`);
      return;
    }

    if (courante.urgente) this.attente.shift();
    else this.file.shift();

    tourDeCarte(this, courante.alias, choix, courante.moi);

    // La relique peut réagir à la carte qui vient de jouer en ouvrant sa propre décision urgente.
    // FLUX : elle passe en tête de file (decisionCourante lit attente avant la nuit), donc l'oracle la
    // voit tout de suite, avant la carte suivante : la Larme d'Ixchel, juste après la morsure.
    if (!courante.urgente && this.relique.apresCarte?.(this, courante.alias, choix)) {
      this.ouvrirDecisionDeRelique(courante.moi);
    }
  }

  /** L'oracle passe le tour de la carte courante sans action. */
  passer(): void {
    const courante = this.decisionCourante();
    if (!courante) return;
    // « Passer » sur la décision d'un événement = Soleil, comme le bouton de l'écran d'événement.
    if (courante.evenement) {
      this.passerEvenement();
      return;
    }
    if (courante.urgente) this.attente.shift();
    else this.file.shift();
    this.log({ type: "passe", source: courante.alias, texte: `${courante.titre} : passe` });
  }

  /* ================= Déroulé ================= */

  private changerPhase(phase: Phase): void {
    this.phase = phase;
    this.debutPhase = this.journal.length;
    this.log({ type: "phase", texte: phase });
  }

  /** Renvoie true si la partie est terminée. */
  private verifier(): boolean {
    const v = verifierVictoire(this);
    if (v) {
      this.vainqueur = v;
      this.changerPhase("fin");
    }
    return !!v;
  }

  commencerNuit(): void {
    this.changerPhase("nuit");
    // Cartes à appeler : le rôle de chaque vivant, plus les cartes que ce rôle rejoint.
    // POURQUOI : sans ça, s'il ne reste que le Loup succube, la carte "loup" disparaît de la file.
    // CONCEPT : un Set ignore les doublons, comme array_unique en PHP, mais au fil de l'ajout.
    const aliasPresents = new Set<string>();
    for (const joueur of this.vivants()) {
      aliasPresents.add(joueur.role);
      for (const carteRejointe of this.roleDe(joueur).rejoint ?? []) aliasPresents.add(carteRejointe);
      if (this.seReveilleAvecLaMeute(joueur)) aliasPresents.add("loup");
      const imitee = this.carteImitee(joueur);
      if (imitee) aliasPresents.add(imitee);
    }
    // Cartes fantômes : appelées comme les autres (priorité, tours), sans porteur.
    if (this.cartesFantomes) {
      for (const alias of this.cartesHorsJeu) aliasPresents.add(alias);
    }
    // Cartes à porteurs calculés (Réunion des amoureux) : toujours dans la file.
    // POURQUOI pas seulement si elles ont des porteurs maintenant : la nuit 1, personne n'est
    // encore amoureux au début de la nuit. Leurs porteurs sont relus à leur tour de jouer,
    // et decisionCourante() saute la carte si la liste est vide.
    for (const role of Object.values(ROLES)) {
      if (role.porteurs) aliasPresents.add(role.alias);
    }
    const presents = [...aliasPresents].map(alias => this.role(alias));
    this.file = presents
      .filter(r => r.appelNuit && r.decision && peutAgir(r, this.tour))
      // Hybrides sans choix : la nuit 1, la Fée, le Prêtre et le Beau Parleur n'ont rien à faire.
      .filter(r => this.choixHybride || this.tour !== 1 || !r.choisitSonCamp)
      // Sans priorité : en fin de nuit, après toutes les cartes numérotées.
      .sort((a, b) => (a.priorite ?? 999) - (b.priorite ?? 999))
      .map(r => r.alias);
    // Après la mort de l'oracle (apocalypse) : on ne demande que la victime des loups (aucune autre carte, pas même les étapes).
    if (this.etatEvenements.apocalypse) this.file = ["loup"];

    // Totem d'immunité : l'oracle le donne à quelqu'un, avant toutes les cartes. La nuit 1, puis chaque fois qu'il
    // est revenu à l'oracle : son détenteur est mort ou parti SANS l'utiliser. Seul l'usage le détruit.
    // POURQUOI au début d'une nuit, et pas à l'instant du départ : une décision urgente en plein débat prendrait
    // la place du minuteur à l'écran. La nuit, c'est l'oracle qui mène, les yeux de tous sont fermés.
    // C'est aussi ce qui rend l'option cochée en cours de partie utile : le totem est donné à la nuit suivante.
    // ATTENTION : pas pendant l'apocalypse : l'oracle est « mort », il ne donne plus rien.
    if (this.totemActif && !this.totemUtilise && !this.etatEvenements.apocalypse && !this.joueursAvecTag("totem").length) {
      // Le tag resté sur un mort ou un absent disparaît : ramené en jeu, il ne doit pas revenir avec un second totem.
      for (const absent of this.joueurs.filter(j => !j.vivant && this.aTag(j, "totem"))) this.retirerTag(absent, "totem", 0);
      this.attente.push({ alias: ALIAS_TOTEM_DON, joueur: (this.vivants()[0] ?? this.joueurs[0]).id });
    }

    // La relique peut ouvrir sa décision dès le début de la nuit (la Boussole de Xibalba). Elle passe
    // avant toutes les cartes : decisionCourante() lit `attente` avant `file`.
    const ouvreur = this.relique.debutDeNuit?.(this);
    if (ouvreur) this.ouvrirDecisionDeRelique(ouvreur);
  }

  /**
   * Ouvre (ou rouvre) la décision urgente de la relique. `moi` est le joueur que l'interface désigne
   * pour cette décision. Une relique à plusieurs temps l'appelle depuis son agir(), pour enchaîner.
   */
  ouvrirDecisionDeRelique(moi: Joueur): void {
    this.attente.push({ alias: ALIAS_RELIQUE, joueur: moi.id });
  }

  leverLeJour(): void {
    if (this.file.length || this.attente.length) throw new Error("Des cartes doivent encore jouer.");
    this.changerPhase("aube");
    aube(this);
  }

  /**
   * Après le rapport de l'aube : victoire ? sinon élection du maire s'il n'y en a pas, puis l'événement.
   * POURQUOI l'élection AVANT l'événement : les événements où « le maire désigne » ont toujours un maire.
   */
  suiteDeLAube(): void {
    if (this.attente.length) throw new Error("Une décision est en attente.");
    if (this.verifier()) return;
    // Roulotte maléfique gagnée sur le vert : chaque matin, le loup mort peut faire passer le vote, une seule
    // fois. FLUX : la décision s'ouvre ici ; l'oracle reclique ensuite sur le même bouton, qui va alors plus loin
    // (pouvoirDemandeLe empêche de la reposer le même jour).
    const loupMort = this.loupsMorts()[0];
    if (loupMort && this.etatEvenements.pouvoirDuVote && this.etatEvenements.pouvoirDemandeLe !== this.tour && !this.jourEstSaute()) {
      this.etatEvenements.pouvoirDemandeLe = this.tour;
      this.attente.push({ alias: ALIAS_POUVOIR_DU_VOTE, joueur: loupMort.id });
      return;
    }
    // Larme d'Ixchel : pas d'élection, d'événement, de débat ni de vote ; on retourne à la nuit.
    // FLUX : nuitSuivante() refait la vérification de victoire (sans effet, déjà faite) puis passe au tour suivant.
    if (this.jourEstSaute()) {
      this.log({ type: "info", texte: "Le jour est sauté : la nuit suivante commence." });
      this.nuitSuivante();
      return;
    }
    if (this.aBesoinDUnMaire()) this.changerPhase("election");
    else this.ouvrirEvenement();
  }

  /** Le jour d'aujourd'hui est-il sauté (Larme d'Ixchel utilisée par les loups cette nuit) ? */
  jourEstSaute(): boolean {
    return this.etatRelique.jourSaute === this.tour || this.etatEvenements.jourSaute === this.tour;
  }

  /** Cette nuit, les loups ne peuvent que manger (roulotte maléfique ratée la veille) ? */
  loupsBrides(): boolean {
    return this.etatEvenements.loupsBridesNuit === this.tour;
  }

  /**
   * Après le bâton de foudre du Conquistador, l'oracle prévient chaque carte qui vise quelqu'un que ces joueurs
   * sont intouchables jusqu'à l'aube (ciblesDuType les retire déjà des cibles possibles).
   */
  private avecLesIntouchables(decision: Decision): Decision {
    const intouchables = this.joueursAvecTag("tonnerre");
    const vise = decision.choix.some(c => c.cible !== "aucune");
    if (!intouchables.length || !vise) return decision;
    const noms = intouchables.map(j => j.nom).join(" et ");
    return { ...decision, message: `${decision.message} ⚡ Montrez-le : ${noms}, protégés par le bâton de foudre, sont intouchables jusqu'à l'aube.` };
  }

  /** Le camp que la Balance de Pachacámac empêche d'agir cette nuit, ou undefined. */
  campJugeCetteNuit(): string | undefined {
    const justice = this.etatEvenements.justice as { nuit: number; camp: string } | undefined;
    return justice?.nuit === this.tour ? justice.camp : undefined;
  }

  /** Les loups morts, dans l'ordre des sièges. « Loup » au sens du camp : les cartes hybrides passées chez les loups comptent. */
  loupsMorts(): Joueur[] {
    return this.joueurs.filter(j => !j.vivant && this.roleDe(j).camp === "loups");
  }

  /* ---------- Pseudo-cartes : totem d'immunité et pouvoir du loup mort ---------- */

  /** Description de la décision d'une pseudo-carte, dans la forme de decisionCourante() (sans « urgente »). */
  private decisionDePseudoCarte(alias: string): Omit<DecisionCourante, "urgente"> | undefined {
    if (alias === ALIAS_JEUX) return decisionDesJeux(this);
    if (alias === ALIAS_RECITATION) return decisionDeLaRecitation(this);
    if (alias === ALIAS_TOTEM_DON) {
      return {
        alias, titre: "Totem d'immunité", image: "🗿", porteurs: [],
        decision: {
          message: `${this.tour === 1 ? "Première nuit" : "Le totem est entre les mains de l'oracle (personne ne l'a utilisé)"} : donnez le totem d'immunité à un joueur, discrètement ou devant tout le monde. Avant chaque vote, il pourra l'utiliser une fois pour annuler toutes les voix contre lui.`,
          choix: [{ id: "donner", label: "Donner le totem", cible: "un_joueur" }]
        }
      };
    }
    if (alias === ALIAS_TOTEM) {
      const detenteur = this.joueursAvecTag("totem")[0];
      return {
        alias, titre: "Totem d'immunité", image: "🗿", moi: detenteur, porteurs: detenteur ? [detenteur] : [],
        decision: {
          message: `Avant le vote : le village ferme les yeux. ${detenteur?.nom ?? "Le détenteur"} lève la main s'il utilise son totem. Puis le village rouvre les yeux et vote.`,
          choix: [
            { id: "utiliser", label: "Il utilise le totem", cible: "aucune" },
            { id: "non", label: "Il ne l'utilise pas", cible: "aucune" }
          ]
        }
      };
    }
    if (alias === ALIAS_POUVOIR_DU_VOTE) {
      const loupMort = this.loupsMorts()[0];
      return {
        alias, titre: "Roulotte maléfique", image: "🎡", moi: loupMort, porteurs: loupMort ? [loupMort] : [],
        decision: {
          message: `${loupMort?.nom ?? "Le loup mort"} a gagné sur le vert : il peut faire passer le vote d'aujourd'hui, une seule fois. Le fait-il ce matin ?`,
          choix: [
            { id: "oui", label: "Faire passer le vote aujourd'hui", cible: "aucune" },
            { id: "non", label: "Pas aujourd'hui", cible: "aucune" }
          ]
        }
      };
    }
    return undefined;
  }

  /** L'effet du choix de l'oracle sur une pseudo-carte. */
  private jouerPseudoCarte(alias: string, choix: ChoixFait, moi?: Joueur): void {
    if (alias === ALIAS_TOTEM_DON) {
      appliquerResultat(this, { donner: [{ tag: "totem", a: choix.cibles[0] }] }, "totem");
    } else if (alias === ALIAS_TOTEM && choix.id === "utiliser" && moi) {
      // Le totem est détruit ; « immunise » dure jusqu'à l'aube et couvre donc un éventuel second vote.
      this.retirerTag(moi, "totem", 0);
      this.totemUtilise = true;
      appliquerResultat(this, {
        donner: [{ tag: "immunise", a: moi.id, meta: { expire: "aube" } }],
        infos: [{ pour: "tous", texte: `${moi.nom} a utilisé son totem d'immunité : tous les votes contre lui sont annulés.` }]
      }, "totem");
    } else if (alias === ALIAS_JEUX) {
      jouerLesJeux(this, choix.id);
    } else if (alias === ALIAS_RECITATION) {
      // Khipu maudit : la liste récitée dans l'ordre, le vote a lieu ; sinon, le jour se termine sans vote.
      if (choix.id === "juste") this.consulterLeTotem();
      else this.conclureUnJeuDuVote(undefined, { annonce: "Le village s'est trompé dans les nombres du khipu : il n'y aura pas de vote aujourd'hui.", retour: "vote" });
    } else if (alias === ALIAS_POUVOIR_DU_VOTE && choix.id === "oui") {
      this.etatEvenements.pouvoirDuVote = false; // usage unique
      this.etatEvenements.jourSaute = this.tour;
      this.ajouterInfo({ pour: "tous", texte: `${moi?.nom ?? "Un loup mort"} fait passer le vote : il n'y aura ni débat ni vote aujourd'hui.` });
    }
  }

  /* ---------- Jeux qui remplacent le vote : Jeux de la mort, braise sacrée ---------- */

  /**
   * Un jeu (compteur des jeux de la mort, explosion de la braise) désigne un perdant : il meurt COMME S'IL AVAIT ÉTÉ
   * VOTÉ. Même chemin que le vote : donnerTag("mort", cause "vote"), donc le Loup vampire meurt, l'ignifugé résiste,
   * et l'or paie la mort ; puis les crochets de fin de vote.
   * @param perdant undefined : personne n'est éliminé (l'oracle a perdu les jeux de la mort)
   * @param annonce le texte public, lu au résultat du vote
   * @param retour la phase où revenir si l'or a payé la mort (le jeu recommence)
   * @returns true si le jour est conclu ; false si la mort a été consommée par l'or
   * POURQUOI pas voter() : voter() refuse un joueur sous totem ou sous asile, et un village horrifié ; un jeu
   * n'a pas ces garde-fous, et sa consommation de l'or ne mène pas à une plaidoirie mais à un nouveau jeu.
   * ATTENTION : avantVote (le Beau Parleur maire qui regarde la carte) n'est pas appelé : rien à regarder, c'est un jeu.
   */
  conclureUnJeuDuVote(perdant: Joueur | undefined, { annonce, retour }: { annonce: string; retour: "vote" | "debat" }): boolean {
    // ATTENTION : la phase change AVANT la mort, car morts() liste les morts depuis le début de la phase.
    this.changerPhase("resultat_vote");
    this.plaidoirie = undefined;
    this.peutRevoter = false;
    this.ajouterInfo({ pour: "tous", texte: annonce });
    if (!perdant) {
      this.finDuVote(undefined);
      return true;
    }
    const issue = donnerTag(this, perdant, "mort", { source: "vote", cause: "vote" });
    if (issue === "consomme") {
      this.changerPhase(retour);
      return false;
    }
    this.finDuVote(issue === "accepte" ? perdant : undefined);
    return true;
  }

  /**
   * L'APOCALYPSE : l'ORACLE « meurt » (il a retiré le dernier nombre des jeux de la mort, ou la braise lui a
   * explosé entre les mains). Jusqu'à la fin de la partie, tous les pouvoirs sont perdus.
   * ATTENTION : seule la mort de l'oracle la déclenche. Un joueur qui perd les jeux ou qui tient la braise meurt
   * simplement, comme par un vote. Les loups
   * deviennent de simples Loups-Garous ; tous les autres vivants (Fou, Skinwalker, Aberration compris) de simples
   * villageois. Plus d'événement que le Soleil (tirerEvenement) et nuits réduites à la morsure (commencerNuit).
   * ATTENTION : les morts gardent leur carte, déjà révélée. Les tags restent (amoureux, maire, peste…) : seuls
   * les pouvoirs des CARTES disparaissent, pas ce qui est déjà arrivé aux joueurs ; les marques qui n'ont de sens
   * qu'avec une carte disparue (« imite », « horrifie ») sont retirées.
   */
  perdreLesPouvoirs(): void {
    this.etatEvenements.apocalypse = true;
    this.etatEvenements.pouvoirsEnAttente = true;
    this.ajouterInfo({
      pour: "tous",
      texte: "L'oracle est mort : c'est l'apocalypse. Plus aucun pouvoir, il ne reste que des Loups-Garous et des villageois, et plus d'événement que le Soleil."
    });
  }

  /**
   * La perte des pouvoirs a lieu à la tombée de la nuit (nuitSuivante), pas tout de suite.
   * POURQUOI : à la fin du jeu, des décisions peuvent encore attendre (le tir d'un Chasseur qui vient de mourir,
   * la question du Stratège). Ce sont des suites de CE jour, avec les pouvoirs d'aujourd'hui : on convertit
   * seulement quand elles sont toutes réglées.
   */
  private appliquerLaPerteDesPouvoirs(): void {
    if (!this.etatEvenements.pouvoirsEnAttente) return;
    this.etatEvenements.pouvoirsEnAttente = false;
    this.cartesFantomes = false; // plus aucune carte à appeler la nuit, même pour faire semblant
    for (const joueur of this.vivants()) {
      joueur.role = this.roleDe(joueur).camp === "loups" ? "loup" : "villageois";
      joueur.memoire = this.role(joueur.role).init?.() ?? {};
      joueur.tags = joueur.tags.filter(t => !["imite", "horrifie", "garde", "otage", "tonnerre"].includes(t.type));
    }
  }

  /**
   * Le porteur de la braise sacrée (un joueur, ou l'oracle : `chezLOracle`) et le moment où il l'a reçue, ou
   * undefined s'il n'y a pas de braise. Jamais les seuils d'explosion.
   */
  braise(): { detenteur?: Joueur; chezLOracle: boolean; depuis: number } | undefined {
    const porteur = porteurDeLaBraise(this);
    if (!porteur) return undefined;
    const chezLOracle = porteur.detenteur === ORACLE_BRAISE;
    return { detenteur: chezLOracle ? undefined : this.joueur(porteur.detenteur), chezLOracle, depuis: porteur.depuis };
  }
  /** Le temps d'explosion de la braise est-il atteint après `ecoule` secondes de débat ? */
  braiseDoitExploser(ecoule: number): boolean {
    return this.phase === "debat" && !this.plaidoirie && braiseExplosee(this, ecoule);
  }
  exploserLaBraise(ecoule: number): void { exploserLaBraise(this, ecoule); }

  /** La braise a-t-elle explosé depuis l'entrée `index` du journal ? (Annuler : l'étape défaite était-elle une explosion ?) */
  braiseAExploseDepuis(index: number): boolean {
    return this.journal.slice(index).some(entree => entree.texte?.startsWith(ANNONCE_EXPLOSION));
  }

  /**
   * L'oracle annule une explosion tombée au mauvais moment : la braise repart, avec un nouveau moment d'explosion
   * secret (1 à 3 minutes plus tard, ou un passage plus loin). Appelé sur la copie rendue par Annuler.
   * POURQUOI : la copie garde l'ancien temps d'explosion, déjà dépassé. Sans recharge, elle exploserait de
   * nouveau à la seconde suivante, et Annuler ne servirait à rien.
   */
  relancerLaBraise(ecoule: number): void {
    if (!porteurDeLaBraise(this)) return;
    rechargerLaBraise(this, ecoule);
    this.log({ type: "action", source: "oracle", texte: "✋ L'oracle annule l'explosion : la braise repart, et explosera plus tard." });
  }
  /** @param versId un joueur, ou "oracle" ; ignoré quand la braise est chez l'oracle (maire, sinon joueur au hasard) */
  passerLaBraise(versId: string | undefined, ecoule: number): void { passerLaBraise(this, versId, ecoule); }

  /**
   * Ouvre la phase de vote. Avec le totem d'immunité, le détenteur est consulté AVANT chaque vote (le
   * premier, un revote, un vote relancé) : la décision s'affiche à la place de l'écran du vote.
   */
  private ouvrirPhaseDeVote(): void {
    this.changerPhase("vote");
    this.consulterLeTotem();
  }

  /** Le détenteur du totem, s'il y en a un, est consulté avant le vote (décision urgente). */
  private consulterLeTotem(): void {
    // Option décochée en cours de partie : le détenteur garde son tag, mais on ne le lui propose plus.
    if (!this.totemActif) return;
    const detenteur = this.joueursAvecTag("totem")[0];
    if (detenteur) this.attente.push({ alias: ALIAS_TOTEM, joueur: detenteur.id });
  }

  /** Vrai si aucun joueur VIVANT n'a le tag "maire" : il faut en élire un. */
  aBesoinDUnMaire(): boolean { return this.joueursAvecTag("maire").length === 0; }

  /** L'oracle désigne le maire. Le tag passe par donnerTag, comme le reste, puis l'événement est tiré. */
  elire(id: string): void {
    appliquerResultat(this, { donner: [{ tag: "maire", a: id }] }, "election");
    this.ouvrirEvenement();
  }

  /* ---------- Corrections de l'oracle (fiche d'un joueur) ----------
   * Pour ce que la règle n'a pas prévu : un joueur quitte la table, un oubli, une erreur ancienne que
   * « Annuler » ne rattrape plus. Elles n'ouvrent aucune phase et peuvent servir à tout moment.
   * POURQUOI retirer et ramener HORS des règles (vivant modifié directement, pas de tag « mort ») : l'oracle
   * corrige l'état de la table. Une vraie mort déclencherait le chagrin, le tir du Chasseur, les fèves…, et
   * une protection (Ancien, Loup vampire) pourrait même la refuser.
   * ATTENTION : la victoire n'est pas vérifiée ici, mais au prochain passage de phase, comme d'habitude.
   */

  /**
   * Un joueur arrive en cours de partie (page Options). Il s'assoit en dernière place, vivant, sans tag ; l'oracle
   * choisit ensuite sa carte et sa place dans la page Manip.
   * POURQUOI pas de distribution : c'est l'oracle qui décide de l'équilibre (souvent un simple villageois).
   * ATTENTION : sa carte n'est appelée qu'à partir de la nuit suivante (la file de cette nuit est déjà faite).
   */
  ajouterJoueur(nouveau: JoueurInitial): void {
    if (this.joueurs.some(j => j.id === nouveau.id)) throw new Error(`${nouveau.nom} est déjà dans la partie.`);
    const joueur: Joueur = { ...nouveau, vivant: true, tags: [], memoire: this.role(nouveau.role).init?.() ?? {} };
    this.joueurs.push(joueur);
    this.log({ type: "action", source: "oracle", joueur: joueur.id, texte: `✋ ${joueur.nom} rejoint la partie` });
    appliquerResultat(this, this.roleDe(joueur).debut?.(this, joueur), joueur.role);
  }

  /** Le joueur quitte la partie, sans aucun effet en chaîne. */
  retirerDuJeu(id: string): void {
    const joueur = this.joueur(id);
    if (!joueur.vivant) return;
    joueur.vivant = false;
    this.log({ type: "action", source: "oracle", joueur: id, texte: `✋ L'oracle retire ${joueur.nom} de la partie` });
  }

  /** Le joueur revient en jeu, avec sa carte et ses tags. */
  ramenerEnJeu(id: string): void {
    const joueur = this.joueur(id);
    if (joueur.vivant) return;
    // ATTENTION : un mort garde ses tags, dont l'écharpe (joueursAvecTag ne regarde que les vivants). Si le village
    // a élu un autre maire entre-temps, le revenant la rend : sinon, il y aurait deux maires. S'il n'y en a pas
    // d'autre, il la garde (Manip « sortir » puis « ramener » le maire : rien ne change).
    // Trouvé par simulation.test.ts (2000 parties au hasard) : tuer le maire, élire son successeur, le ramener.
    const maireEnPlace = this.joueursAvecTag("maire")[0];
    joueur.vivant = true;
    this.log({ type: "action", source: "oracle", joueur: id, texte: `✋ L'oracle ramène ${joueur.nom} en jeu` });
    if (maireEnPlace && this.aTag(joueur, "maire")) {
      this.retirerTag(joueur, "maire", 0);
      this.log({ type: "action", source: "oracle", joueur: id, texte: `${joueur.nom} n'est plus maire : ${maireEnPlace.nom} l'est.` });
    }
  }

  /**
   * L'oracle donne l'écharpe de maire, sans élection.
   * POURQUOI par donnerTag (appliquerResultat) et pas à la main : recevoir.ts retire déjà l'écharpe à
   * l'ancien maire ; une règle écrite une seule fois.
   */
  nommerMaire(id: string): void {
    const joueur = this.joueur(id);
    if (!joueur.vivant) throw new Error(`${joueur.nom} est mort : il ne peut pas être maire.`);
    this.log({ type: "action", source: "oracle", joueur: id, texte: `✋ L'oracle nomme ${joueur.nom} maire` });
    appliquerResultat(this, { donner: [{ tag: "maire", a: id }] }, "oracle");
  }

  /**
   * Après une correction de l'oracle (page Manip) : un camp a-t-il gagné ? Si oui, la partie se termine TOUT DE
   * SUITE, même en pleine nuit ou en plein débat. Renvoie true si elle est finie.
   * POURQUOI ne pas attendre la prochaine transition, comme les règles : sorti en plein débat, le dernier loup
   * laissait le village voter, et éliminer un innocent, avant que la victoire soit annoncée.
   * ATTENTION : pas tant qu'une décision urgente attend (tir du Chasseur…) : elle peut encore changer le
   * vainqueur (un amoureux touché). La victoire sera vérifiée à la transition suivante, comme d'habitude.
   * La file de la nuit est vidée : decisionCourante() appellerait sinon une carte dans une partie terminée.
   */
  verifierApresCorrection(): boolean {
    if (this.phase === "fin" || this.attente.length) return false;
    const finie = this.verifier();
    if (finie) this.file = [];
    return finie;
  }

  /**
   * Les options de la page Options, appliquées à la partie EN COURS (App les repasse à chaque changement).
   * Renvoie true si quelque chose a changé.
   * @param noter false pour un simple réalignement (une étape rendue par Annuler, une partie reprise) : l'oracle
   *              n'a rien changé à ce moment-là, le journal n'a rien à dire.
   * POURQUOI pas la relique : elle a agi au lancement (debut(), état retenu). Elle change à la partie suivante.
   * ATTENTION : chaque option prend effet au moment où le moteur la lit. Le totem est donné au début d'une nuit
   * (voir commencerNuit) ; décoché, il n'est plus proposé avant les votes. Les cartes fantômes comptent à partir
   * de la prochaine nuit (la file est faite). La victoire n'est PAS vérifiée ici : App appelle
   * verifierApresCorrection() ensuite, comme après Manip.
   */
  reglerOptions(options: OptionsReglables, noter = true): boolean {
    const changements = this.changementsDOptions(options);
    const totemRetire = this.totemActif && !options.totem;
    const evenementRetire = this.evenementRetireAvantDAvoirLieu(options.evenementsDesactives);
    // L'apocalypse a retiré toutes les cartes de la nuit : une option ne les fait pas revenir.
    this.cartesFantomes = options.cartesFantomes && !this.etatEvenements.apocalypse;
    this.totemActif = options.totem;
    this.modeHybrides = options.hybrides;
    this.choixHybride = options.choixHybride;
    this.priseDOtage = options.priseDOtage;
    this.evenementsDesactives = [...options.evenementsDesactives];
    if (!changements.length) return false;
    // Choix de camp décoché pendant la nuit 1 : la Fée, le Prêtre et le Beau Parleur n'ont plus de question à
    // poser. On les retire de la nuit EN COURS (même celui qui est à l'écran), comme s'ils n'y avaient jamais été.
    // ATTENTION : le recocher ne les remet pas : la file de la nuit ne s'allonge jamais en cours de route.
    if (!this.choixHybride && this.tour === 1 && this.phase === "nuit") {
      this.file = this.file.filter(alias => !ROLES[alias]?.choisitSonCamp);
    }
    if (noter) this.log({ type: "action", source: "oracle", texte: `✋ L'oracle change les options : ${changements.join(", ")}.` });
    // FLUX : les conséquences viennent APRÈS la ligne des options, pour que le journal se lise dans l'ordre.
    // Elles valent aussi en réalignement (noter = false) : une copie rendue par Annuler doit être dans le même état.
    if (totemRetire) this.retirerLesTotems(noter);
    if (evenementRetire) {
      this.choisirEvenement(this.tirerEvenement(evenementRetire));
      if (noter) this.log({ type: "action", source: "oracle", texte: `✋ Événement retiré : un nouveau tirage le remplace.` });
    }
    return true;
  }

  /**
   * Totem décoché : celui qui le tient le perd, et les questions du totem en attente disparaissent.
   * POURQUOI : sinon la table montre un totem que le moteur ne propose plus d'utiliser (consulterLeTotem),
   * et son détenteur se croit protégé.
   */
  private retirerLesTotems(noter: boolean): void {
    this.attente = this.attente.filter(attendue => attendue.alias !== ALIAS_TOTEM_DON && attendue.alias !== ALIAS_TOTEM);
    for (const detenteur of this.joueursAvecTag("totem")) {
      this.retirerTag(detenteur, "totem", 0);
      if (noter) this.log({ type: "action", source: "oracle", texte: `✋ ${detenteur.nom} rend son totem : l'option est retirée.` });
    }
  }

  /**
   * L'événement affiché aujourd'hui, si `desactives` le retire alors qu'il n'a pas encore eu lieu (ni validé, ni
   * commencé, ni imposé). Renvoie son alias, ou undefined. Mêmes conditions que « Un autre » (verifierRemplacable).
   */
  private evenementRetireAvantDAvoirLieu(desactives: string[]): string | undefined {
    const affiche = this.evenement;
    if (this.phase !== "evenement" || !affiche || affiche.alias === "soleil") return undefined;
    if (this.evenementApplique || this.evenementEntame || affiche.force) return undefined;
    const vientDEtreRetire = desactives.includes(affiche.alias) && !this.evenementsDesactives.includes(affiche.alias);
    return vientDEtreRetire ? affiche.alias : undefined;
  }

  /**
   * Les noms des joueurs et l'apparence des cartes (titres, images) changés dans Options, appliqués à la partie en
   * cours. Renvoie true si quelque chose a changé. Rien au journal : c'est de l'affichage, pas du jeu.
   * @param noms le nom de chaque joueur, par id (les joueurs absents de la partie sont ignorés)
   * POURQUOI comparer l'apparence par RÉFÉRENCE : App la recalcule seulement quand les cartes changent
   * (useMemo). La comparer en profondeur sérialiserait toutes les images des cartes à chaque frappe dans Options.
   * ATTENTION : les lignes déjà écrites au journal gardent l'ancien nom : elles ont été écrites en texte.
   */
  reglerAffichage(noms: Record<string, string>, apparence: Apparence): boolean {
    let change = this.apparence !== apparence;
    this.apparence = apparence;
    for (const joueur of this.joueurs) {
      const nom = noms[joueur.id];
      if (nom !== undefined && nom !== joueur.nom) {
        joueur.nom = nom;
        change = true;
      }
    }
    return change;
  }

  /**
   * Ce que `options` changerait, en mots (« prise d'otage : non »), pour le journal et le récapitulatif.
   * POURQUOI comparer option par option, et pas le tout en JSON : le journal doit dire LAQUELLE a changé.
   */
  private changementsDOptions(options: OptionsReglables): string[] {
    const ouiNon = (valeur: boolean) => (valeur ? "oui" : "non");
    const changements: string[] = [];
    if (options.cartesFantomes !== this.cartesFantomes && !this.etatEvenements.apocalypse) changements.push(`cartes fantômes : ${ouiNon(options.cartesFantomes)}`);
    if (options.totem !== this.totemActif) changements.push(`totem d'immunité : ${ouiNon(options.totem)}`);
    if (options.hybrides !== this.modeHybrides) changements.push(`hybrides des loups : ${MODES_HYBRIDES.find(m => m.mode === options.hybrides)?.titre ?? options.hybrides}`);
    if (options.choixHybride !== this.choixHybride) changements.push(`choix de camp des hybrides : ${ouiNon(options.choixHybride)}`);
    if (options.priseDOtage !== this.priseDOtage) changements.push(`prise d'otage : ${ouiNon(options.priseDOtage)}`);
    // CONCEPT : la différence de deux listes, dans les deux sens, avec filter + includes.
    const retires = options.evenementsDesactives.filter(alias => !this.evenementsDesactives.includes(alias));
    const remis = this.evenementsDesactives.filter(alias => !options.evenementsDesactives.includes(alias));
    const titreDe = (alias: string) => EVENEMENTS[alias]?.titre ?? alias;
    if (retires.length) changements.push(`événements retirés : ${retires.map(titreDe).join(", ")}`);
    if (remis.length) changements.push(`événements remis : ${remis.map(titreDe).join(", ")}`);
    return changements;
  }

  /* ---------- Événement du jour : tiré, éventuellement remplacé, puis appliqué ---------- */

  /**
   * Ouvre la phase d'événement. Le lendemain d'un Sablier, la suite est imposée.
   * ATTENTION : aucun effet ici. L'événement n'agit qu'à la validation (appliquerEvenement ou
   * jouer), sinon « Un autre » laisserait derrière lui l'effet de l'événement remplacé.
   * @param alias pour imposer un événement (tests) ; absent = tiré au hasard
   */
  ouvrirEvenement(alias?: string): void {
    this.changerPhase("evenement");
    this.evenementApplique = false;
    this.evenementEntame = false;
    this.etatDuJour = {};
    this.dureeImposee = undefined;
    this.peutRevoter = false;
    this.aRevote = false;

    if (this.reportDuSablier !== undefined) {
      this.dureeImposee = this.reportDuSablier / 60;
      this.reportDuSablier = undefined;
      this.choisirEvenement(EVENEMENTS["sablier-suite"]);
      return;
    }
    this.choisirEvenement(alias ? EVENEMENTS[alias] : this.tirerEvenement());
  }

  /** « Un autre » : un nouveau tirage, différent de l'événement actuel. */
  autreEvenement(): void {
    this.verifierRemplacable();
    this.choisirEvenement(this.tirerEvenement(this.evenement?.alias));
  }

  /** L'oracle choisit lui-même l'événement du jour, parmi evenementsPossibles(). */
  choisirLEvenement(alias: string): void {
    this.verifierRemplacable();
    const evenement = this.evenementsPossibles().find(e => e.alias === alias);
    if (!evenement) throw new Error(`Événement impossible aujourd'hui : ${alias}`);
    this.choisirEvenement(evenement);
  }

  /** « Passer » : Soleil, il ne se passe rien. */
  passerEvenement(): void {
    this.verifierRemplacable();
    this.choisirEvenement(EVENEMENTS.soleil);
  }

  /**
   * « Valider l'événement ». Sans choix (Caravane de lamas, Sablier, animations) : son effet a lieu maintenant.
   * Avec choix : il est entamé (plus de « Un autre ») et sa décision apparaît (decisionDeLEvenement).
   */
  appliquerEvenement(): void {
    const evenement = this.evenement;
    if (!evenement || this.evenementApplique) return;
    if (evenement.decision) {
      this.evenementEntame = true;
      return;
    }
    appliquerResultat(this, evenement.appliquer?.(this), `evenement:${evenement.alias}`);
    this.evenementApplique = true;
    appliquerResultat(this, this.relique.apresEvenement?.(this, evenement), `relique:${this.relique.alias}`);
  }

  private tirerEvenement(exclure?: string): Evenement | undefined {
    // Après la mort de l'oracle (apocalypse), plus aucun événement que le Soleil.
    if (this.etatEvenements.apocalypse) return EVENEMENTS.soleil;
    return this.auHasard(this.evenementsPossibles().filter(e => e.alias !== exclure));
  }

  /** Les événements que le tirage peut donner aujourd'hui, et que l'oracle peut choisir à la main. */
  evenementsPossibles(): Evenement[] {
    if (this.etatEvenements.apocalypse) return [EVENEMENTS.soleil];
    // Ceux que retire la relique, et ceux que l'oracle a désactivés. Le Soleil ne l'est jamais : c'est « Passer ».
    const retires = [...(this.relique.evenementsRetires ?? []), ...this.evenementsDesactives.filter(alias => alias !== "soleil")];
    return LISTE_EVENEMENTS.filter(e => !retires.includes(e.alias) && e.possible?.(this) !== false);
  }

  private choisirEvenement(evenement: Evenement | undefined): void {
    this.evenement = evenement;
    if (evenement) this.log({ type: "evenement", source: evenement.alias, texte: evenement.titre });
  }

  private verifierRemplacable(): void {
    if (this.evenementApplique) throw new Error("L'événement a déjà eu lieu.");
    if (this.evenementEntame) throw new Error("L'événement est commencé : il faut aller au bout de ses décisions.");
    if (this.evenement?.force) throw new Error(`${this.evenement.titre} ne peut être ni remplacé ni passé.`);
  }

  /* ---------- Débat et vote ---------- */

  /**
   * Durée du débat en minutes (null = pas de minuteur), dans l'ordre :
   * la suite du Sablier, puis le minuteur de l'événement du jour, puis le réglage de l'oracle.
   */
  dureeDuDebat(parDefaut: number): number | null {
    if (this.dureeImposee !== undefined) return this.dureeImposee;
    if (this.evenement?.minuteur !== undefined) return this.evenement.minuteur;
    return parDefaut;
  }

  /** Ouvre le débat. Refusé tant que l'événement du jour n'a pas eu lieu. */
  ouvrirDebat(): void {
    if (this.phase === "evenement" && !this.evenementApplique) {
      throw new Error("Validez d'abord l'événement du jour.");
    }
    this.changerPhase("debat");
  }

  /**
   * @param secondesRestantes le temps affiché par le minuteur au moment du clic.
   * Un jour de Sablier, le PREMIER passage au vote garde ce temps pour le lendemain ; le second
   * débat d'une plaidoirie (or du Marchand) ne le change pas.
   */
  ouvrirVote(secondesRestantes?: number): void {
    const doitReporter = this.evenement?.reporteLeTempsRestant && this.reportDuSablier === undefined;
    if (doitReporter && secondesRestantes !== undefined) this.reportDuSablier = secondesRestantes;
    // Un jeu remplace le vote (Jeux de la mort, Khipu maudit) : c'est lui qui décide de la suite.
    // Le totem n'est pas consulté ici : le Khipu le consulte s'il laisse le vote avoir lieu.
    if (this.evenement?.remplaceLeVote) {
      this.changerPhase("vote");
      this.evenement.remplaceLeVote.lancer(this);
      return;
    }
    this.ouvrirPhaseDeVote();
  }

  /**
   * Élimine un joueur (ou personne). Le "mort" passe par donnerTag, comme le reste.
   * Si la mort est CONSOMMÉE (le joueur paie avec son or, voir recevoir.ts), le vote est annulé :
   * nouveau débat où l'accusé parle seul, puis nouveau vote.
   */
  voter(id: string | null): void {
    // Sauf-conduit : garde-fou du moteur, même si l'interface rend déjà le siège non cliquable.
    // ATTENTION : vérifié AVANT tout changement d'état, pour que l'oracle puisse recliquer.
    if (id && this.aTag(this.joueur(id), "sauf_conduit")) {
      throw new Error(`${this.joueur(id).nom} a trouvé asile au temple : il ne peut pas être éliminé aujourd'hui.`);
    }
    if (id && this.aTag(this.joueur(id), "garde")) {
      throw new Error(`${this.joueur(id).nom} est sous la garde du conquistador : personne ne peut voter contre lui.`);
    }
    if (id && this.aTag(this.joueur(id), "prisonnier")) {
      throw new Error(`${this.joueur(id).nom} est en prison : personne ne peut voter contre lui.`);
    }
    if (id && this.aTag(this.joueur(id), "vent")) {
      throw new Error(`${this.joueur(id).nom} est dans le vent de Wayra : personne ne peut voter contre lui aujourd'hui.`);
    }
    if (id && this.aTag(this.joueur(id), "immunise")) {
      throw new Error(`${this.joueur(id).nom} a utilisé son totem d'immunité : aucun vote ne compte contre lui.`);
    }
    const interdiction = this.voteImpossible();
    if (id && interdiction) throw new Error(interdiction);
    this.plaidoirie = undefined;
    this.peutRevoter = false;
    // ATTENTION : la phase change AVANT la mort, car morts() liste les morts depuis le début de la phase.
    this.changerPhase("resultat_vote");
    if (!id) {
      this.log({ type: "info", texte: "Le village n'élimine personne." });
      this.finDuVote(undefined);
      return;
    }

    // Crochet avantVote() : un rôle peut suspendre la mort (le Beau Parleur maire regarde la carte).
    // FLUX : il met une décision URGENTE en attente ; l'interface l'affiche à la place du résultat,
    // puis cette décision appelle trancherLeVote(). Un joueur bloqué (impuissant…) n'est pas mis en
    // attente par mettreEnAttente : la file ne grandit pas, et le vote continue tout de suite.
    // POURQUOI comparer la longueur de la file : le moteur ne connaît aucun rôle ; il regarde
    // seulement SI quelqu'un a demandé la parole, pas QUI.
    const attenteAvant = this.attente.length;
    for (const joueur of this.vivants()) {
      this.roleDe(joueur).avantVote?.(this, joueur, this.joueur(id));
    }
    if (this.attente.length > attenteAvant) {
      this.voteEnSuspens = id;
      return;
    }
    this.executerLeVote(id);
  }

  /**
   * Fin d'un vote suspendu par avantVote().
   * @param relancer true : personne ne meurt, le village revote ; false : la mort a lieu normalement
   *                 (l'or, l'ignifuge, le chagrin… s'appliquent comme pour tout vote).
   */
  trancherLeVote(relancer: boolean): void {
    const id = this.voteEnSuspens;
    if (!id) throw new Error("Aucun vote en suspens.");
    this.voteEnSuspens = undefined;
    if (relancer) {
      this.log({ type: "info", texte: `Le vote contre ${this.joueur(id).nom} est relancé.` });
      this.ouvrirPhaseDeVote();
      return;
    }
    this.executerLeVote(id);
  }

  /** La mort par vote elle-même, et tout ce qui en découle (plaidoirie, flammes, crochets). */
  private executerLeVote(id: string): void {
    // POURQUOI donnerTag ici et pas appliquerResultat : on a besoin de l'Issue renvoyée.
    const issue = donnerTag(this, this.joueur(id), "mort", { source: "vote", cause: "vote" });
    if (issue === "consomme") {
      this.plaidoirie = id;
      this.changerPhase("debat");
      return;
    }

    // Vote qui ne tue PAS : bloqué (ignifuge du Loup salamandre, Copal d'Itzamná) ou transformé
    // (Fontaine de fée). Le village a déjà été prévenu par celui qui l'a empêché (recevoir.ts ou la
    // relique) ; le jour compte comme « personne n'est éliminé » pour l'événement (l'Ultimatum tue alors le maire).
    // POURQUOI le message n'est plus écrit ici : avec les reliques, un vote peut échouer pour plusieurs
    // raisons, et seule celle qui l'empêche sait quoi dire.
    if (issue !== "accepte") {
      this.finDuVote(undefined);
      return;
    }
    this.finDuVote(this.joueur(id));
  }

  /**
   * Crochets apresVote() des rôles (Fêtard, Stratège…) puis de l'événement du jour (Ultimatum,
   * Coup double), une fois le vote définitif.
   * FLUX : appelé par voter() quand personne n'est éliminé, quand le vote est bloqué, ou quand la
   * mort a été acceptée ; jamais pendant une plaidoirie (la mort consommée par l'or n'est pas un résultat).
   * POURQUOI pas reagir() : reagir() n'est appelé que sur celui qui reçoit le tag (l'éliminé),
   * jamais sur les autres joueurs.
   */
  private finDuVote(elimine?: Joueur): void {
    for (const joueur of this.vivants()) {
      this.roleDe(joueur).apresVote?.(this, joueur, elimine);
    }
    const evenement = this.evenement;
    const resultat = evenement?.apresVote?.(this, elimine);
    if (evenement && resultat) {
      appliquerResultat(this, resultat, `evenement:${evenement.alias}`);
      // ATTENTION : un seul second vote par jour, même si le second éliminé est encore un loup.
      if (resultat.revoter && !this.aRevote) this.peutRevoter = true;
    }

    // Puis la relique (Hache d'Ek Chuah). Son revote n'est PAS borné à un par jour : c'est sa force.
    const deLaRelique = this.relique.apresVote?.(this, elimine);
    if (deLaRelique) {
      appliquerResultat(this, deLaRelique, `relique:${this.relique.alias}`);
      if (deLaRelique.revoter) this.peutRevoter = true;
    }
  }

  /** Coup double : l'oracle rouvre le vote (le débat se fait de tête, sans minuteur). */
  revoter(): void {
    if (!this.peutRevoter) throw new Error("Aucun second vote n'est proposé.");
    this.peutRevoter = false;
    this.aRevote = true;
    this.ouvrirPhaseDeVote();
  }

  nuitSuivante(): void {
    if (this.attente.length) throw new Error("Une décision est en attente.");
    // AVANT la vérification : sans pouvoirs, le Fou ou le Skinwalker ne peuvent plus gagner.
    this.appliquerLaPerteDesPouvoirs();
    if (this.verifier()) return;
    this.tour++;
    this.commencerNuit();
  }

  /**
   * Morts survenues depuis le début de la phase, avec la carte révélée : le rapport de l'aube et du vote.
   * ATTENTION : seulement ceux qui sont ENCORE morts. Un joueur ramené par l'oracle (Manip) depuis garde sa mort
   * au journal, mais le rapport ne doit plus l'annoncer. Tué à nouveau dans la même phase, il n'apparaît qu'une
   * fois, avec sa dernière cause.
   */
  morts(depuis = this.debutPhase): { joueur: Joueur; cause?: string }[] {
    const derniereCause = new Map<string, string | undefined>();
    for (const e of this.journal.slice(depuis)) {
      if (e.type === "recu" && e.tag === "mort") derniereCause.set(e.joueur!, e.cause);
    }
    // CONCEPT : une Map garde l'ordre de la PREMIÈRE insertion d'une clé, même quand on la réécrit : l'ordre des
    // morts reste celui du journal.
    return [...derniereCause]
      .map(([id, cause]) => ({ joueur: this.joueur(id), cause }))
      .filter(({ joueur }) => !joueur.vivant);
  }

  /**
   * Infos publiques du tour, limitées aux phases demandées (par défaut : toutes).
   * POURQUOI le filtre de phase : une annonce de la NUIT (échec du Loup hypnotiseur) va au rapport
   * de l'aube ; celles de l'événement restent à l'événement, sans doublon.
   */
  infosPubliques(phases?: Phase[]): string[] {
    return this.infos
      .filter(i => i.pour === "tous" && i.tour === this.tour)
      .filter(i => !phases || phases.includes(i.phase))
      .map(i => i.texte);
  }

  /**
   * Ce que l'oracle doit appliquer au vote, d'après les tags "silence" et "dirige"
   * (Loup hypnotiseur). Lu seulement pendant la phase de vote : rien n'est révélé au débat.
   * POURQUOI ici et pas dans loup-hypnotiseur.ts : ce sont des règles de TAGS, valables pour tout
   * futur rôle qui les donnerait (comme "enchante" dans decisionCourante).
   * ATTENTION : un dirigé dont l'hypnotiseur est mort vote librement (il n'y a plus de vote à copier).
   */
  /**
   * Pourquoi le village ne peut pas voter aujourd'hui, ou undefined s'il le peut.
   * Règle de l'Aberration : tous les villageois VIVANTS sont horrifiés (au moins un).
   * ATTENTION : [].every(...) vaut true ; sans le test de longueur, un village vide « ne voterait pas ».
   */
  voteImpossible(): string | undefined {
    const villageois = this.vivants().filter(j => this.roleDe(j).camp === "village");
    const tousHorrifies = villageois.length > 0 && villageois.every(j => this.aTag(j, "horrifie"));
    return tousHorrifies ? "Tous les villageois sont horrifiés : le village ne peut pas voter." : undefined;
  }

  /** Le côté de chaque joueur si la relique coupe la table en deux (Domaine des ombres), sinon undefined. */
  separationDeTable(): Record<string, CoteDeTable> | undefined {
    return this.relique.separation?.(this);
  }

  /** Ce que le joueur peut faire aujourd'hui d'après la relique (parler, voter), ou undefined s'il n'y a aucune restriction. */
  droitsDuJour(joueur: Joueur): DroitsDuJour | undefined {
    return this.relique.droitsDuJour?.(this, joueur);
  }

  /**
   * Les rappels de l'oracle pendant le DÉBAT : le Pantomime (qui comptera au vote) et la relique
   * (qui peut parler). Même principe que rappelsDuVote(), mais pour la phase de débat.
   */
  rappelsDuDebat(): string[] {
    const rappels: string[] = [];
    if (this.evenement?.rappelDebat) rappels.push(this.evenement.rappelDebat);
    // Pantomime : tout le monde débat, un seul vote comptera. Son nom n'est dit qu'à la fin du débat.
    for (const votant of this.joueursAvecTag("votant")) {
      rappels.push(`Pantomime : tout le monde débat, mais seul le vote de ${votant.nom} comptera. Ne le révélez qu'à la fin du débat.`);
    }
    rappels.push(...(this.relique.rappelsDuDebat?.(this) ?? []));
    for (const joueur of this.joueursAvecTag("prisonnier")) {
      rappels.push(`${joueur.nom} est en prison (conquistador) : il n'a pas le droit de parler.`);
    }
    return rappels;
  }

  rappelsDuVote(): string[] {
    const rappels: string[] = [];
    const interdiction = this.voteImpossible();
    if (interdiction) rappels.push(interdiction);
    if (this.evenement?.rappelVote) rappels.push(this.evenement.rappelVote);
    rappels.push(...(this.relique.rappelsDuVote?.(this) ?? []));
    // Pantomime : le vote se déroule en entier, les pouvoirs des loups s'appliquent, PUIS on ne garde
    // que celui du votant. Le moteur ne compte pas les voix : tout se joue dans ces rappels.
    for (const votant of this.joueursAvecTag("votant")) {
      rappels.push(this.aTag(votant, "silence")
        ? `Pantomime : ${votant.nom}, le seul votant, est réduit au silence : son vote ne compte pas, personne n'est éliminé.`
        : `Pantomime : faites voter tout le monde, appliquez les pouvoirs des loups (silence, suggestion), puis révélez que seul le vote de ${votant.nom} compte.`);
    }
    for (const joueur of this.vivants()) {
      // Un joueur bloqué ne fait pas son rôle : pas de rappel (le Stratège sans pouvoir n'enquête plus).
      if (this.raisonDuBlocage(joueur, TAGS_BLOQUANTS)) continue;
      const rappel = this.roleDe(joueur).rappelVote?.(this, joueur);
      if (rappel) rappels.push(rappel);
    }
    for (const joueur of this.joueursAvecTag("silence")) {
      rappels.push(`Ne pas compter le vote de ${joueur.nom} : il est réduit au silence.`);
    }
    for (const joueur of this.joueursAvecTag("dirige")) {
      const idHypnotiseur = joueur.tags.find(t => t.type === "dirige")?.par;
      const hypnotiseur = typeof idHypnotiseur === "string" ? this.joueur(idHypnotiseur) : undefined;
      if (hypnotiseur?.vivant) {
        rappels.push(`Faire pointer ${joueur.nom} vers le même joueur que ${hypnotiseur.nom} : il est dirigé.`);
      }
    }
    const gardes = this.joueursAvecTag("garde");
    if (gardes.length) {
      rappels.push(`${gardes.map(j => j.nom).join(" et ")} : sous la garde du conquistador, ils ne votent pas, et personne ne peut voter contre eux.`);
    }
    for (const joueur of this.joueursAvecTag("prisonnier")) {
      rappels.push(`${joueur.nom} est en prison : il ne vote pas, et personne ne peut voter contre lui.`);
    }
    for (const joueur of this.joueursAvecTag("immunise")) {
      rappels.push(`${joueur.nom} a utilisé son totem d'immunité : ne comptez aucune voix contre lui.`);
    }
    for (const joueur of this.joueursAvecTag("sauf_conduit")) {
      rappels.push(`${joueur.nom} a trouvé asile au temple : il ne peut pas être éliminé aujourd'hui.`);
    }
    // Sifflet d'Ah Puch : la PAROLE est coupée (la voix, elle, compte), contrairement à « silence ».
    for (const joueur of this.joueursAvecTag("muet")) {
      rappels.push(`${joueur.nom} ne peut pas parler pendant le vote : le sifflet d'Ah Puch l'a réduit au silence.`);
    }
    for (const joueur of this.joueursAvecTag("soupcon")) {
      const maire = this.joueursAvecTag("maire")[0];
      const leMaire = maire ? `le maire (${maire.nom})` : "le maire";
      rappels.push(`${joueur.nom} part avec 2 voix contre lui ; ${leMaire} ne vote pas.`);
    }
    // Règle d'égalité : le maire tranche. Rappelée à chaque vote, pour clore la dispute avant qu'elle commence.
    // POURQUOI en dernier : les rappels du jour (événement, relique, rôles) changent ce vote-ci ; celle-ci est générale.
    const maire = this.joueursAvecTag("maire")[0];
    if (maire) rappels.push(`En cas d'égalité, c'est le maire (${maire.nom}) qui décide.`);
    return rappels;
  }
}
