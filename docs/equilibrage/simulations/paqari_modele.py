"""
Paqari — modèle réduit v2 : cartes ET événements.

RÔLE
    Rejouer des milliers de parties de Paqari avec des bots pour mesurer la force de chaque
    carte et de chaque événement, dans une table choisie par l'oracle (pas tirée au hasard).
    Version 2 du modèle de paqari_sim.py : même cœur, avec 9 cartes et 25 événements de plus.

DÉROULÉ D'UNE PARTIE (ordre de partie.ts)
    1. nuit()     : les cartes jouent par priorité (Fée/Alux 10 → Sorcière 130).
    2. aube()     : peste, Chasseur, conséquences, victoire.
    3. jour()     : maire, événement, vote (ou jeu qui le remplace), victoire.

LE MODÈLE DE DÉDUCTION
    `precision` = poids d'un non-villageois dans le tirage du vote (un villageois pèse 1).
    Les informations sûres (Voyante, joueur sauvé par la Sorcière) passent en priorité.
    HYPOTHÈSE H1 (étiquetée [Estimé] dans le rapport) : un événement qui entrave la parole
    (fêtes, bâillon, masque, bâton, carnaval, urgence, éclipse) divise par deux l'avantage
    de déduction du village ce jour-là : precision → 1 + (precision − 1) / 2.
    ATTENTION : les rôles qui agissent par la parole (Hypnotiseur, Stratège, Hurleur, Sourcier,
    Arlequin, Loup savant, relance du Beau Parleur) restent jugés par le raisonnement.

PATTERNS
    - État (Partie) / règles (fonctions de phase) / politique des bots (petites fonctions).
    - Table de répartition (dispatch table) pour les événements : un dictionnaire
      nom → fonction, au lieu d'un long if/elif. Ajouter un événement = ajouter une entrée.
      C'est le même principe que le registre LISTE_EVENEMENTS du moteur TypeScript.
    - Regles immuable : une variante est une valeur ; hasard injecté : graine reproductible.
"""
from __future__ import annotations

import random
from dataclasses import dataclass, field

# ---------------------------------------------------------------------------
# 1. Cartes
# ---------------------------------------------------------------------------

CAMP = {
    "villageois": "village", "voyante": "village", "sorciere": "village", "salvateur": "village",
    "chasseur": "village", "ancien": "village", "cupidon": "village", "batisseur": "village",
    "conquistador": "village", "arlequin": "village", "marchand": "village", "paysan": "village",
    "pleureuse": "village", "fetard": "village", "stratege": "village", "hurleur": "village",
    "sourcier": "village", "rat": "village", "fee": "village", "pretre": "village", "beau-parleur": "village",
    "loup": "loups", "loup-voyante": "loups", "loup-amoureux": "loups", "loup-succube": "loups",
    "loup-savant": "loups", "loup-hypnotiseur": "loups", "loup-vampire": "loups", "loup-demon": "loups",
    "loup-barbare": "loups", "loup-salamandre": "loups", "rat-garou": "loups", "alux": "loups",
    "pretre-impur": "loups", "faux-parleur": "loups",
    "fou": "fou", "skinwalker": "skinwalker", "aberration": "aberration",
}
HYBRIDES_A_CHOIX = {"fee": "alux", "pretre": "pretre-impur", "beau-parleur": "faux-parleur"}
HYBRIDES_LOUPS = {"rat-garou", "alux", "pretre-impur", "faux-parleur"}
SANS_REVEIL_MEUTE = {"loup-barbare", "pretre-impur"}

# Événements simulés. Les autres (sablier, murmures, soleil) n'ont pas d'effet dans le modèle.
EVENEMENTS_PAROLE = {"baillon", "baton-de-parole", "bouche-cousue", "carnaval", "fete-hiver", "fete-automne",
                     "fete-ete", "fete-printemps", "fete-quatre-saisons", "urgence", "tenebres"}


@dataclass(frozen=True)
class Regles:
    precision: float = 1.5
    proba_hybride_loup: float = 0.5
    evenements_au_hasard: bool = False   # tirer un des 32 événements chaque jour
    evenement_force: str | None = None   # imposer un événement…
    jour_force: int = 1                  # …ce jour-là
    max_tours: int = 40
    # correctifs de cartes (mêmes noms que la v1)
    skinwalker_toutes_les: int = 1
    skinwalker_seul_survivant: bool = False
    aberration_toutes_les: int = 1
    demon_tour_max: int = 99
    amoureux_derniers_survivants: bool = False
    ancien_catastrophe: bool = True      # l'Ancien voté prive les villageois de pouvoir (règle actuelle)
    confiance_voyante: float = 0.9       # probabilité que le village élimine un joueur démasqué
    feves_perdues_si_mordu: bool = False # correctif : les fèves du Marchand dévoré disparaissent
    salamandre_toutes_les: int = 1       # correctif : la Salamandre n'agit qu'une nuit sur N
    salamandre_pas_elle_meme: bool = False  # correctif : elle ne peut pas se rendre ignifuge
    fetard_nuits: int = 1                # correctif : la fête protège pendant N nuits


TOUS_LES_EVENEMENTS = [
    "soleil", "baillon", "tenebres", "carnaval", "baton-de-parole", "murmures", "bouche-cousue", "pantomime",
    "fete-hiver", "fete-automne", "fete-ete", "fete-printemps", "fete-quatre-saisons", "roulotte",
    "roulotte-malefique", "jeux-de-la-mort", "patate-chaude", "demon-des-nombres", "sablier", "urgence", "treve",
    "sauf-conduit", "soupcon", "benediction", "passation", "contagion", "clair-de-lune", "coupe-de-chocolat",
    "marche-noir", "ultimatum", "coup-double", "esprit-de-la-justice",
]


# ---------------------------------------------------------------------------
# 2. État
# ---------------------------------------------------------------------------

@dataclass
class Joueur:
    id: int
    role: str
    vivant: bool = True
    vies: int = 1
    amoureux: set = field(default_factory=set)
    demasque: bool = False        # le village sait qu'il n'est pas villageois
    innocente: bool = False       # le village sait qu'il est villageois
    renforce: bool = False
    horrifie: bool = False
    maudit: bool = False          # Pleureuse : plus de pouvoir
    peste_aube: int = 0
    feves: bool = False           # fèves de cacao (Marchand ou héritier)

    @property
    def camp(self) -> str:
        return CAMP[self.role]


class Partie:
    def __init__(self, cartes: list[str], regles: Regles, rng: random.Random):
        self.regles, self.rng = regles, rng
        self.joueurs = [Joueur(i, r) for i, r in enumerate(cartes)]
        for j in self.joueurs:
            if j.role in ("ancien", "beau-parleur"):
                j.vies = 2
            if j.role == "marchand":
                j.feves = True
        self.tour = 0
        self.maire: int | None = None
        self.potion_vie = self.potion_mort = any(j.role == "sorciere" for j in self.joueurs)
        self.balle = any(j.role == "conquistador" for j in self.joueurs)
        self.protege_hier: int | None = None
        self.barbare_mord = False
        self.skin_imite = False
        self.vus_par_voyante: set[int] = set()
        self.vus_par_loup_voyante: set[int] = set()
        self.connus_des_loups: set[int] = set()    # rôles importants repérés par la meute
        self.village_impuissant = False            # Ancien voté
        self.apocalypse = False
        self.bloques_nuit: dict[int, set[int]] = {}  # nuit → joueurs enchantés / assommés
        self.loups_blesses_nuit = 0                # Paysan dévoré : la meute ne mange pas cette nuit
        self.camp_eteint_nuit: dict[int, str] = {}   # Balance : nuit → camp dont les cartes n'agissent pas
        self.loups_brides_nuit = 0                 # Jeu de balle de Xibalba perdu : les loups ne font que manger
        self.ignifuge: int | None = None
        self.ignifuge_hier: int | None = None
        self.fetard_protege_nuit = 0
        self.benediction: tuple[int, int] | None = None   # (nuit, joueur)
        self.clair_de_lune: tuple[int, int] | None = None
        self.vainqueur: str | None = None

    # --- lectures ---------------------------------------------------------
    def vivants(self) -> list[Joueur]:
        return [j for j in self.joueurs if j.vivant]

    def peut_agir(self, j: Joueur) -> bool:
        """Un pouvoir actif est-il permis cette nuit ? (tags bloquants du moteur)"""
        if self.apocalypse or j.maudit or j.id in self.bloques_nuit.get(self.tour, set()):
            return False
        if self.camp_eteint_nuit.get(self.tour) == j.camp:
            return False
        if self.village_impuissant and j.camp == "village":
            return False
        return True

    def present(self, role: str) -> Joueur | None:
        """Le porteur vivant d'une carte, s'il peut jouer cette nuit."""
        j = next((k for k in self.vivants() if k.role == role), None)
        return j if j and self.peut_agir(j) else None

    def meute(self) -> list[Joueur]:
        return [j for j in self.vivants()
                if (j.camp == "loups" and j.role not in SANS_REVEIL_MEUTE) or j.role == "fou"]

    def loups_pouvoirs_actifs(self) -> bool:
        return self.loups_brides_nuit != self.tour

    def suspect_au_hasard(self, exclus: set[int], precision: float | None = None) -> Joueur | None:
        """Tirage pondéré (roulette) : un non-villageois pèse `precision`, un villageois 1."""
        precision = self.regles.precision if precision is None else precision
        candidats = [j for j in self.vivants() if j.id not in exclus and not j.innocente]
        candidats = candidats or [j for j in self.vivants() if j.id not in exclus]
        if not candidats:
            return None
        poids = [precision if j.camp != "village" else 1.0 for j in candidats]
        seuil, cumul = self.rng.random() * sum(poids), 0.0
        for j, w in zip(candidats, poids):
            cumul += w
            if seuil < cumul:
                return j
        return candidats[-1]

    def cible_connue(self, exclus: set[int] = frozenset()) -> Joueur | None:
        connus = [j for j in self.vivants() if j.demasque and j.id not in exclus]
        return self.rng.choice(connus) if connus else None

    def non_loup_au_hasard(self, exclus: set[int] = frozenset()) -> Joueur | None:
        """Ce que vise un loup : un rôle repéré d'abord, sinon un non-loup au hasard."""
        ids_meute = {j.id for j in self.meute()}
        cibles = [j for j in self.vivants() if j.id not in ids_meute and j.camp != "loups" and j.id not in exclus]
        reperes = [j for j in cibles if j.id in self.connus_des_loups or (j.role == "voyante" and j.demasque)]
        if reperes:
            return self.rng.choice(reperes)
        return self.rng.choice(cibles) if cibles else None

    # --- morts ------------------------------------------------------------
    def tuer(self, j: Joueur, cause: str, morts: list, tueur: Joueur | None = None) -> None:
        if not j.vivant:
            return
        if j.role == "loup-vampire" and cause not in ("vote",) and not self.apocalypse:
            return
        j.vivant = False
        morts.append((j, cause))
        if j.feves and cause == "mordu" and self.regles.feves_perdues_si_mordu:
            j.feves = False
        if j.feves and cause != "vote":
            heritiers = [k for k in self.meute() if k.vivant] if cause == "mordu" else ([tueur] if tueur and tueur.vivant else [])
            if heritiers:
                self.rng.choice(heritiers).feves = True
            j.feves = False
        for autre_id in list(j.amoureux):
            autre = self.joueurs[autre_id]
            if autre.vivant and autre.role != "loup-vampire":
                self.tuer(autre, "chagrin", morts)
        if j.role == "aberration":
            for k in self.joueurs:
                k.horrifie = False

    def apres_morts(self, morts: list) -> None:
        for j, cause in list(morts):
            pouvoir_ok = not (self.village_impuissant and j.camp == "village") and not j.maudit and not self.apocalypse
            if j.role == "chasseur" and pouvoir_ok and j.id not in self.bloques_nuit.get(self.tour, set()):
                cible = self.cible_connue() or self.suspect_au_hasard({j.id})
                if cible:
                    suite: list = []
                    self.tuer(cible, "chasseur", suite)
                    morts.extend(suite)
            if j.role == "loup-demon" and cause == "vote" and self.tour < self.regles.demon_tour_max and not self.apocalypse:
                villageois = [k for k in self.vivants() if k.camp == "village"]
                if villageois:
                    self.rng.choice(villageois).role = "loup"
            if j.role == "ancien" and cause == "vote" and self.regles.ancien_catastrophe:
                self.village_impuissant = True
            if j.role == "paysan" and cause == "vote" and pouvoir_ok:
                autres = [k for k in self.vivants()]
                for k in self.rng.sample(autres, min(2, len(autres))):
                    self.bloques_nuit.setdefault(self.tour + 1, set()).add(k.id)
            if j.role in ("rat", "rat-garou") and cause == "vote" and pouvoir_ok and self.maire is not None:
                maire = self.joueurs[self.maire]
                if maire.vivant:
                    maire.peste_aube = self.tour + 2


# ---------------------------------------------------------------------------
# 3. La nuit
# ---------------------------------------------------------------------------

def nuit(p: Partie) -> list:
    p.tour += 1
    r, rng = p.regles, p.rng
    morts: list = []
    mordus: list[Joueur] = []
    ids = lambda js: {j.id for j in js}

    # 10 — Fée (village) puis Alux (loups) : enchantent un joueur dès la nuit 2
    if p.tour >= 2:
        fee = p.present("fee")
        if fee:
            cible = p.cible_connue({fee.id}) or p.suspect_au_hasard({fee.id})
            if cible:
                p.bloques_nuit.setdefault(p.tour, set()).add(cible.id)
        alux = p.present("alux")
        if alux and p.loups_pouvoirs_actifs():
            cible = p.non_loup_au_hasard({alux.id})
            if cible:
                p.bloques_nuit.setdefault(p.tour, set()).add(cible.id)

    # 15 — Pleureuse : maudit un suspect dès la nuit 2
    pleu = p.present("pleureuse")
    if pleu and p.tour >= 2:
        cible = p.cible_connue({pleu.id}) or p.suspect_au_hasard({pleu.id})
        if cible:
            cible.maudit = True

    # 25 — Aberration
    ab = p.present("aberration")
    if ab and p.tour % r.aberration_toutes_les == 0:
        cibles = [j for j in p.vivants() if j.id != ab.id and not j.horrifie]
        if cibles:
            rng.choice(cibles).horrifie = True

    # 50 — Cupidon, nuit 1
    cup = p.present("cupidon")
    if cup and p.tour == 1:
        a, b = rng.sample(p.vivants(), 2)
        a.amoureux.add(b.id); b.amoureux.add(a.id)

    # 70-72 — hybrides, nuit 1
    if p.tour == 1:
        for j in p.vivants():
            if j.role in HYBRIDES_A_CHOIX and rng.random() < r.proba_hybride_loup:
                j.role = HYBRIDES_A_CHOIX[j.role]

    # 80 — Voyante (forcée par la Lumière de Mama Killa)
    voy = p.present("voyante")
    if voy:
        if p.clair_de_lune and p.clair_de_lune[0] == p.tour:
            vu = p.joueurs[p.clair_de_lune[1]]
            vu = vu if vu.vivant and vu.id != voy.id else None
        else:
            candidats = [j for j in p.vivants() if j.id != voy.id and j.id not in p.vus_par_voyante]
            vu = rng.choice(candidats) if candidats else None
        if vu:
            p.vus_par_voyante.add(vu.id)
            role_vu = "villageois" if (vu.role == "skinwalker" and p.skin_imite) else vu.role
            if role_vu == "aberration":
                p.tuer(voy, "horreur", morts)
            elif CAMP[role_vu] != "village":
                vu.demasque = True
                voy.demasque = True
            else:
                vu.innocente = True

    # 90 — Bâtisseur
    bat = p.present("batisseur")
    if bat:
        if not bat.renforce:
            bat.renforce = True
        else:
            cibles = [j for j in p.vivants() if not j.renforce and not j.demasque]
            if cibles:
                rng.choice(cibles).renforce = True

    # 100 — Salvateur (+ Bénédiction de Pachamama, + fête du Fêtard)
    proteges: set[int] = set()
    sal = p.present("salvateur")
    if sal:
        options = [j for j in p.vivants() if j.id != p.protege_hier]
        voy_visible = next((j for j in options if j.role == "voyante" and j.demasque), None)
        choisi = voy_visible or (rng.choice(options) if options else None)
        p.protege_hier = choisi.id if choisi else None
        if choisi:
            proteges.add(choisi.id)
    if p.benediction and p.benediction[0] == p.tour:
        proteges.add(p.benediction[1])
    fetard = next((j for j in p.vivants() if j.role == "fetard"), None)
    if fetard and p.fetard_protege_nuit <= p.tour < p.fetard_protege_nuit + r.fetard_nuits and p.peut_agir(fetard):
        proteges.add(fetard.id)

    # 102/105 — liens des loups
    if p.loups_pouvoirs_actifs():
        for role_lien in ("loup-amoureux", "loup-succube"):
            lw = p.present(role_lien)
            libre = role_lien == "loup-succube" and not any(p.joueurs[i].vivant for i in lw.amoureux) if lw else False
            if lw and (p.tour == 1 or libre):
                c = p.non_loup_au_hasard({lw.id})
                if c and c.id not in proteges:
                    lw.amoureux.add(c.id); c.amoureux.add(lw.id)

    # 107 — Loup voyante : repère les rôles du village
    lvoy = p.present("loup-voyante")
    if lvoy and p.loups_pouvoirs_actifs():
        meute_ids = ids(p.meute())
        candidats = [j for j in p.vivants() if j.id not in meute_ids and j.id not in p.vus_par_loup_voyante]
        if p.clair_de_lune and p.clair_de_lune[0] == p.tour:
            candidats = [j for j in candidats if j.id == p.clair_de_lune[1]]
        if candidats:
            vu = rng.choice(candidats)
            if vu.id not in proteges:
                p.vus_par_loup_voyante.add(vu.id)
                if vu.role == "aberration":
                    p.tuer(lvoy, "horreur", morts)
                elif vu.role not in ("villageois", "pretre", "rat") and vu.camp == "village":
                    p.connus_des_loups.add(vu.id)

    # 108 — Loup salamandre : rend ignifuge un loup menacé (jamais le même deux nuits de suite)
    sal_loup = p.present("loup-salamandre")
    p.ignifuge = None
    if sal_loup and p.loups_pouvoirs_actifs() and p.tour % r.salamandre_toutes_les == 0:
        loups = [j for j in p.vivants() if j.camp == "loups" and j.id != p.ignifuge_hier
                 and not (r.salamandre_pas_elle_meme and j.id == sal_loup.id)]
        menaces = [j for j in loups if j.demasque]
        choix = rng.choice(menaces) if menaces else (rng.choice(loups) if loups else None)
        if choix:
            p.ignifuge = choix.id
        p.ignifuge_hier = p.ignifuge

    # 120 — la meute mange (sauf Paysan dévoré la veille, Balance, tous horrifiés, Ancien… non : loups gardent)
    meute = [j for j in p.meute() if p.peut_agir(j)]
    mange = (meute and not all(j.horrifie for j in meute) and p.loups_blesses_nuit != p.tour)
    if mange:
        victime = p.non_loup_au_hasard()
        if victime:
            mordus.append(victime)

    # 122 — Conquistador
    conq = p.present("conquistador")
    if conq and p.balle:
        cible = p.cible_connue()
        if cible:
            p.balle = False
            p.tuer(cible, "conquistador", morts, conq)

    # 124 — Loup barbare
    barb = p.present("loup-barbare")
    if barb and p.barbare_mord and p.loups_pouvoirs_actifs():
        cible = p.non_loup_au_hasard({barb.id})
        if cible:
            mordus.append(cible)
    p.barbare_mord = False

    # 126 — Skinwalker
    skin = p.present("skinwalker")
    if skin and p.tour >= 2 and p.tour % r.skinwalker_toutes_les == 0:
        cible = p.cible_connue({skin.id}) or rng.choice([j for j in p.vivants() if j.id != skin.id] or [None])
        if cible and cible.id not in proteges:
            p.tuer(cible, "skinwalker", morts, skin)
            p.skin_imite = True

    # résolution des morsures
    sor = p.present("sorciere")
    for victime in mordus:
        if not victime.vivant or victime.id in proteges:
            continue
        # Seconde vie : passive pour l'Ancien ; perdue par les Parleurs privés de pouvoir (Ancien voté).
        parleur_ok = victime.role in ("beau-parleur", "faux-parleur") and not p.village_impuissant
        if victime.vies > 1 and (victime.role == "ancien" or parleur_ok):
            victime.vies -= 1
            continue
        if victime.role == "paysan" and not p.village_impuissant and not victime.maudit:
            p.loups_blesses_nuit = p.tour + 1
        if victime.role == "rat" and p.peut_agir(victime):
            if rng.random() < r.proba_hybride_loup:
                victime.role = "rat-garou"
                continue
            mangeurs = [j for j in p.meute() if j.camp == "loups"]
            if mangeurs:
                rng.choice(mangeurs).peste_aube = p.tour + 2
            p.tuer(victime, "mordu", morts)
            continue
        if sor and p.potion_vie:
            p.potion_vie = False
            victime.innocente = True
            continue
        p.tuer(victime, "mordu", morts)

    if sor and p.potion_mort:
        cible = p.cible_connue({sor.id})
        if cible:
            p.potion_mort = False
            p.tuer(cible, "poison", morts, sor)
    return morts


def aube(p: Partie, morts: list) -> None:
    for j in p.vivants():
        if j.peste_aube and j.peste_aube <= p.tour:
            p.tuer(j, "peste", morts)
    p.apres_morts(morts)


# ---------------------------------------------------------------------------
# 4. Le jour : maire, événement, vote
# ---------------------------------------------------------------------------

@dataclass
class Jour:
    """Ce que l'événement change au vote du jour."""
    precision: float
    vote: bool = True                 # faux : pas de vote (Khipu raté, braise explosée…)
    vote_facultatif: bool = False     # Trêve : le village peut n'éliminer personne
    protege_du_vote: int | None = None
    pre_designe: int | None = None    # Vol du condor : 2 voix d'avance
    votant_unique: bool = False       # Pantomime
    evenement: str | None = None


def ev_maire_designe(p: Partie, maire, pour_les_loups: bool, exclure_loups: bool = True):
    """Qui un maire désigne : un loup vise un villageois (rôle repéré d'abord), un villageois un suspect."""
    if pour_les_loups:
        return p.non_loup_au_hasard({maire.id})
    return p.cible_connue({maire.id}) or p.suspect_au_hasard({maire.id})


def appliquer_evenement(nom: str, p: Partie, maire, jour: Jour, morts: list) -> None:
    rng = p.rng
    maire_loup = maire.camp == "loups"
    if nom in EVENEMENTS_PAROLE:
        jour.precision = 1 + (jour.precision - 1) / 2          # hypothèse H1
    if nom == "treve":
        jour.vote_facultatif = True
    elif nom == "demon-des-nombres":
        jour.vote = rng.random() < 0.5                          # [Estimé] une récitation sur deux réussit
    elif nom == "pantomime":
        jour.votant_unique = True
    elif nom == "sauf-conduit":
        if maire_loup:
            loups = [j for j in p.vivants() if j.camp == "loups" and j.id != maire.id]
            cible = next((j for j in loups if j.demasque), None) or (rng.choice(loups) if loups else None)
        else:
            cible = p.suspect_au_hasard({maire.id}, precision=1.0)   # un villageois protège au hasard
        jour.protege_du_vote = cible.id if cible else None
    elif nom == "soupcon":
        cible = ev_maire_designe(p, maire, maire_loup)
        jour.pre_designe = cible.id if cible else None
    elif nom == "benediction":
        cible = (p.non_loup_au_hasard({maire.id}) if maire_loup else
                 next((j for j in p.vivants() if j.role == "voyante" and j.demasque and j.id != maire.id), None)
                 or rng.choice([j for j in p.vivants() if j.id != maire.id]))
        p.benediction = (p.tour + 1, cible.id) if cible else None
    elif nom == "passation":
        if maire_loup:
            autres = [j for j in p.vivants() if j.camp == "loups" and j.id != maire.id]
        else:
            autres = [j for j in p.vivants() if j.innocente and j.id != maire.id]
        autres = autres or [j for j in p.vivants() if j.id != maire.id]
        p.maire = rng.choice(autres).id
    elif nom == "contagion":
        cible = ev_maire_designe(p, maire, maire_loup)
        if cible and cible.role != "loup-vampire":
            cible.peste_aube = p.tour + 2
    elif nom == "clair-de-lune":
        cible = ev_maire_designe(p, maire, maire_loup)
        p.clair_de_lune = (p.tour + 1, cible.id) if cible else None
    elif nom == "coupe-de-chocolat":
        autres = [j for j in p.vivants() if j.id != maire.id]
        if autres:
            elu = rng.choice(autres)
            maire.amoureux.add(elu.id); elu.amoureux.add(maire.id)
    elif nom == "marche-noir":
        if any(j.role == "sorciere" and j.vivant for j in p.joueurs):
            p.potion_vie = p.potion_mort = True
    elif nom == "roulotte":
        if rng.random() >= 0.4:                                 # rouge ou noir : 2 chances sur 5
            p.tuer(maire, "roulotte", morts)
    elif nom == "roulotte-malefique":
        if any(not j.vivant and j.camp == "loups" for j in p.joueurs):
            if rng.random() < 0.4:
                cible = p.non_loup_au_hasard()
                if cible:
                    p.bloques_nuit.setdefault(p.tour + 1, set()).add(cible.id)
            else:
                p.loups_brides_nuit = p.tour + 1


def eliminer_par_le_vote(p: Partie, jour: Jour, morts: list) -> Joueur | None:
    """Le vote du village, avec les règles du jour. Renvoie l'éliminé (ou None)."""
    if not jour.vote:
        return None
    if all(j.horrifie for j in p.vivants() if j.camp == "village"):
        return None
    exclus = {jour.protege_du_vote} if jour.protege_du_vote is not None else set()
    if jour.votant_unique:
        votant = p.rng.choice(p.vivants())
        if votant.camp == "loups":
            return p.non_loup_au_hasard(exclus)
    if jour.pre_designe is not None and p.joueurs[jour.pre_designe].vivant and p.rng.random() < 0.5:
        return p.joueurs[jour.pre_designe]
    connu = p.cible_connue(exclus)
    if connu and p.rng.random() < p.regles.confiance_voyante:
        return connu
    if jour.vote_facultatif and p.rng.random() < 0.4:
        return None                                             # [Estimé] la Trêve évite 4 votes à l'aveugle sur 10
    return p.suspect_au_hasard(exclus, jour.precision)


def executer_un_vote(p: Partie, elimine: Joueur | None, morts: list) -> Joueur | None:
    """Fèves de cacao (revote), flammes de la Salamandre, puis mort. Renvoie le mort effectif."""
    if elimine is None:
        return None
    if elimine.feves:
        elimine.feves = False
        elimine = p.suspect_au_hasard({elimine.id})
        if elimine is None:
            return None
    if p.ignifuge == elimine.id:
        return None
    p.tuer(elimine, "vote", morts)
    return elimine


def jour(p: Partie) -> None:
    r, rng = p.regles, p.rng
    if p.maire is None or not p.joueurs[p.maire].vivant:
        candidats = [j for j in p.vivants() if not j.demasque] or p.vivants()
        p.maire = rng.choice(candidats).id
    maire = p.joueurs[p.maire]
    nom = None
    if p.apocalypse:
        nom = "soleil"
    elif r.evenement_force and p.tour == r.jour_force:
        nom = r.evenement_force
    elif r.evenements_au_hasard:
        nom = rng.choice(TOUS_LES_EVENEMENTS)
    morts: list = []
    jour_info = Jour(precision=r.precision, evenement=nom)
    if nom:
        appliquer_evenement(nom, p, maire, jour_info, morts)

    # Jeux qui remplacent le vote
    if nom in ("jeux-de-la-mort", "patate-chaude"):
        n = len(p.vivants())
        explose = True if nom == "jeux-de-la-mort" else rng.random() < 0.6     # [Estimé]
        if explose:
            if rng.random() < 1 / (n + 1):                  # l'oracle « meurt » : apocalypse
                p.apocalypse = True
                for j in p.vivants():
                    j.role = "loup" if j.camp == "loups" else "villageois"
                jour_info.vote = False
            else:
                perdant = rng.choice(p.vivants())
                executer_un_vote(p, perdant, morts)
                jour_info.vote = False

    elimine = executer_un_vote(p, eliminer_par_le_vote(p, jour_info, morts), morts)
    loup_elimine = bool(elimine and elimine.camp == "loups")
    p.barbare_mord = bool(elimine) and not loup_elimine
    if loup_elimine:
        fetard = next((j for j in p.vivants() if j.role == "fetard"), None)
        if fetard and rng.random() < 0.7:                   # [Estimé] il a voté avec la majorité
            p.fetard_protege_nuit = p.tour + 1
    if nom == "coup-double" and loup_elimine:
        # POURQUOI facultatif : « le village PEUT voter une seconde fois ». Il le fait s'il tient un
        # suspect démasqué ; sinon une fois sur deux seulement [Estimé].
        if p.cible_connue() or rng.random() < 0.5:
            executer_un_vote(p, eliminer_par_le_vote(p, Jour(precision=r.precision), morts), morts)
    if nom == "ultimatum" and not loup_elimine and maire.vivant:
        p.tuer(maire, "ultimatum", morts)
    if nom == "esprit-de-la-justice" and elimine and elimine.camp in ("loups", "village"):
        camp = "village" if elimine.role in ("rat", "pretre", "beau-parleur", "rat-garou", "pretre-impur", "faux-parleur") else elimine.camp
        p.camp_eteint_nuit[p.tour + 1] = camp
        if camp == "loups":
            p.loups_blesses_nuit = p.tour + 1
    p.apres_morts(morts)


# ---------------------------------------------------------------------------
# 5. Victoire et partie
# ---------------------------------------------------------------------------

def victoire(p: Partie) -> str | None:
    vivants = p.vivants()
    if not vivants:
        return "personne"
    ab = next((j for j in vivants if j.role == "aberration"), None)
    if ab:
        autres = [j for j in vivants if j.id != ab.id]
        return "aberration" if all(j.horrifie for j in autres) else None
    vrais = [j for j in vivants if j.camp == "loups" and j.role not in HYBRIDES_LOUPS]
    nb_loups = sum(1 for j in vivants if j.camp == "loups") if vrais else 0
    skin = any(j.role == "skinwalker" for j in vivants)
    if skin and p.regles.skinwalker_seul_survivant:
        if len(vivants) == 1:
            return "skinwalker"
        skin = False
        if nb_loups == 0 and not any(j.amoureux for j in vivants):
            return None
    nb_am = sum(1 for j in vivants if j.amoureux)
    if p.regles.amoureux_derniers_survivants:
        if nb_am == len(vivants) and nb_am >= 2:
            return "amoureux"
    elif nb_am > len(vivants) - nb_am:
        return "amoureux"
    if nb_loups == 0:
        return "skinwalker" if skin else "village"
    villageois = [j for j in vivants if j.camp == "village"]
    if villageois and all(j.renforce for j in villageois):
        return "skinwalker" if skin else "batisseur"
    if nb_loups >= len(vivants) - nb_loups:
        return "fou" if any(j.role == "fou" for j in vivants) else "loups"
    return None


def jouer_une_partie(cartes: list[str], regles: Regles, rng: random.Random) -> tuple[str, int, str | None]:
    """Renvoie (vainqueur, tours, camp du maire le jour de l'événement imposé)."""
    p = Partie(cartes, regles, rng)
    camp_maire_force = None
    while p.tour < regles.max_tours:
        aube(p, nuit(p))
        v = victoire(p)
        if v:
            return v, p.tour, camp_maire_force
        jour_avant = p.tour
        if regles.evenement_force and jour_avant == regles.jour_force:
            if p.maire is None or not p.joueurs[p.maire].vivant:
                candidats = [j for j in p.vivants() if not j.demasque] or p.vivants()
                p.maire = p.rng.choice(candidats).id
            camp_maire_force = p.joueurs[p.maire].camp
        jour(p)
        v = victoire(p)
        if v:
            return v, p.tour, camp_maire_force
    return "sans fin", p.tour, camp_maire_force


def camp_du_vainqueur(v: str) -> str:
    return "village" if v == "batisseur" else v
