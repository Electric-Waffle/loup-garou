/* =====================================================================================
 *  Options.tsx — la page "Options" : réglages de la partie, des cartes et liste des joueurs
 * =====================================================================================
 *
 *  Ce qu'on peut faire ici :
 *    - tout en haut, les réglages de la partie : débat, relique, hybrides, cartes fantômes, totem,
 *      fiche de la carte (chacun passe par <Reglage>, voir Reglage.tsx) ;
 *    - pour chaque carte : changer son titre, son image, l'activer ou la désactiver ;
 *    - pour les joueurs : en ajouter, en supprimer, changer leur nom et leur image.
 *  Ce qu'on NE peut PAS faire ici : changer la logique d'une carte (elle est dans
 *  src/moteur/roles/<alias>.ts).
 *
 *  Organisation du fichier :
 *    1. <Options>          : la page. Elle possède les fonctions qui modifient les réglages ;
 *    2. <CarteReglable>    : l'affichage d'UNE carte ;
 *    3. <LigneJoueur>      : l'affichage d'UN joueur.
 *  Les libellés (camps, groupes, nuits) sont dans libelles.ts, partagés avec Explications.
 *
 *  FLUX d'une modification (ex. décocher "Activée") :
 *    CarteReglable appelle regler({ active: false })
 *      → Options.reglerCarte() fabrique un NOUVEL objet de réglages
 *      → modifier(nouvellesDonnees), qui est setDonnees de App.tsx
 *      → App se redessine avec les nouvelles données et les sauvegarde (useEffect)
 *      → Options et CarteReglable se redessinent avec la case décochée.
 *
 *  PATTERN : composants contrôlés. Options ne garde aucun état de RÉGLAGE : elle affiche `donnees`
 *  et demande les changements à son parent via `modifier`. Son seul état local dit si la modale
 *  « Difficulté » (Difficulte.tsx) est ouverte.
 *  PATTERN : composition. <CarteReglable> et <LigneJoueur> ne savent pas comment les
 *  réglages sont rangés : ils reçoivent une fonction `regler(patch)` et l'appellent.
 *  Seule la page Options sait construire le nouvel objet `donnees`.
 * ===================================================================================== */

import { useState, type MouseEvent } from "react";
import { Difficulte } from "./Difficulte";
import { LISTE_EVENEMENTS } from "../moteur/evenements";
import { MODES_HYBRIDES, type ModeHybrides } from "../moteur/hybrides";
import type { Partie } from "../moteur/partie";
import { LISTE_RELIQUES, RELIQUES } from "../moteur/reliques";
import { LISTE_ROLES } from "../moteur/roles";
import type { Role } from "../moteur/types";
import { groupeDe, LIBELLES_CAMPS, LIBELLES_GROUPES, libelleTours, ORDRE_GROUPES } from "./libelles";
import { Reglage } from "./Reglage";
import type { CarteReglage, Donnees, JoueurProfil } from "./stockage";
import { loupsManquants, nouvelId } from "./stockage";
import { ChoixImage, Visuel } from "./Visuel";

/* =====================================================================================
 *  La page
 * ===================================================================================== */

/**
 * @param donnees  tous les réglages actuels (lecture seule pour ce composant)
 * @param modifier fonction de App.tsx qui remplace les réglages par un nouvel objet
 */
export function Options({ donnees, modifier, partie, faireEntrer, arreter }: {
  donnees: Donnees;
  modifier: (d: Donnees) => void;
  /** La partie en cours, s'il y en a une : les joueurs qui n'y sont pas peuvent y entrer, et on peut l'arrêter. */
  partie: Partie | null;
  faireEntrer: (profil: JoueurProfil) => void;
  /** Efface la partie en cours (App demande confirmation). */
  arreter: () => void;
}) {
  // La modale « Difficulté » est ouverte. Seul état de la page : il ne concerne que l'affichage, pas les réglages.
  const [difficulteOuverte, setDifficulteOuverte] = useState(false);
  const partieEnCours = partie !== null && partie.phase !== "fin";
  // POURQUOI bloquer « Activer » ici : les options valent aussi pour la partie en cours (App.tsx), qui changerait
  // de règles en plein jeu. Et le verrou garderait l'ancienne distribution, en désaccord avec les cartes tirées.
  const difficulteBloquee = partieEnCours
    ? "Une partie est en cours : arrêtez-la ou finissez-la avant d'activer un mélange."
    : donnees.verrou
      ? "Les rôles sont verrouillés (page Préparer) : déverrouillez-les avant d'activer un mélange."
      : undefined;

  /** Coche ou décoche un événement pour la soirée. */
  function basculerEvenement(alias: string) {
    const desactives = donnees.evenementsDesactives;
    modifier({
      ...donnees,
      evenementsDesactives: desactives.includes(alias) ? desactives.filter(a => a !== alias) : [...desactives, alias]
    });
  }

  /* -----------------------------------------------------------------------------------
   *  Fonctions qui modifient les réglages.
   *
   *  CONCEPT : mise à jour immuable. On ne modifie JAMAIS `donnees` directement
   *  (pas de donnees.cartes[alias].titre = "..."). On fabrique une copie qui contient
   *  le changement, et on la passe à modifier().
   *  POURQUOI : React décide de redessiner en comparant l'ANCIEN objet et le NOUVEAU
   *  (est-ce le même objet en mémoire ?). Si on modifiait l'objet existant, React verrait
   *  "même objet" et n'afficherait pas le changement. De plus, le useEffect de sauvegarde
   *  dans App.tsx ne se déclencherait pas.
   *
   *  CONCEPT : la syntaxe de décomposition { ...objet } copie toutes les propriétés
   *  d'un objet dans un nouvel objet. Les propriétés écrites APRÈS remplacent celles
   *  de la copie : { ...a, x: 1 } = "une copie de a, mais avec x = 1".
   *  ATTENTION : c'est une copie SUPERFICIELLE. Les objets imbriqués ne sont pas copiés,
   *  seulement leur référence. C'est pour ça qu'il faut recopier chaque niveau qu'on
   *  modifie (voir reglerCarte, qui copie trois niveaux).
   * ----------------------------------------------------------------------------------- */

  /**
   * Modifie un ou plusieurs champs du réglage d'une carte.
   * @param alias la carte à modifier
   * @param patch les champs à changer, ex. { active: false } ou { titre: "Garou" }
   *              (Partial<CarteReglage> : un CarteReglage dont tous les champs sont facultatifs)
   */
  function reglerCarte(alias: string, patch: Partial<CarteReglage>) {
    // Niveau 3 : le réglage de cette carte, avec le changement.
    const ancienReglage = donnees.cartes[alias];
    const nouveauReglage = { ...ancienReglage, ...patch };

    // Niveau 2 : toutes les cartes, avec ce réglage remplacé.
    // CONCEPT : [alias] entre crochets est une "clé calculée" : la clé de la propriété est
    // la VALEUR de la variable alias ("sorciere"), et non le mot "alias".
    const nouvellesCartes = { ...donnees.cartes, [alias]: nouveauReglage };

    // Niveau 1 : tous les réglages, avec les cartes remplacées.
    const nouvellesDonnees = { ...donnees, cartes: nouvellesCartes };

    modifier(nouvellesDonnees);
  }

  /**
   * Modifie un ou plusieurs champs d'un joueur.
   * @param id    le joueur à modifier
   * @param patch les champs à changer, ex. { nom: "Alice" }
   */
  function reglerJoueur(id: string, patch: Partial<JoueurProfil>) {
    // On reconstruit la liste des joueurs : le joueur concerné est remplacé par une copie
    // modifiée, les autres sont repris tels quels (mêmes objets).
    // CONCEPT : map() garde la longueur et l'ordre de la liste : c'est l'outil pour
    // "remplacer un élément" sans modifier le tableau d'origine.
    const nouveauxJoueurs = donnees.joueurs.map(joueur => {
      if (joueur.id !== id) {
        return joueur;
      }
      const joueurModifie = { ...joueur, ...patch };
      return joueurModifie;
    });

    modifier({ ...donnees, joueurs: nouveauxJoueurs });
  }

  /** Ajoute un joueur en fin de liste, et l'assoit à la table. */
  function ajouterJoueur() {
    const numero = donnees.joueurs.length + 1;
    const nouveauJoueur: JoueurProfil = { id: nouvelId(), nom: `Joueur ${numero}`, image: "" };

    // [...liste, element] : une nouvelle liste avec l'élément ajouté à la fin
    // (l'équivalent immuable de liste.push(element)).
    const nouveauxJoueurs = [...donnees.joueurs, nouveauJoueur];
    const nouvelleTable = [...donnees.table, nouveauJoueur.id];

    modifier({
      ...donnees,
      joueurs: nouveauxJoueurs,
      table: nouvelleTable,
      // POURQUOI vider la distribution : le nouveau joueur n'a pas de carte. Garder l'ancienne
      // distribution laisserait croire qu'elle est complète.
      distribution: {}
    });
  }

  /** Supprime un joueur des réglages ET de la table. */
  function supprimerJoueur(id: string) {
    // CONCEPT : filter() garde les éléments pour lesquels la fonction renvoie true.
    // Ici : tous les joueurs SAUF celui qu'on supprime (l'équivalent immuable de splice).
    const joueursRestants = donnees.joueurs.filter(joueur => joueur.id !== id);
    const tableSansLui = donnees.table.filter(idAssis => idAssis !== id);

    modifier({
      ...donnees,
      joueurs: joueursRestants,
      table: tableSansLui,
      distribution: {} // une carte était peut-être distribuée à ce joueur : on redistribuera
    });
  }

  /** Champ "Débat (minutes)". */
  function changerDureeDebat(texteSaisi: string) {
    // Un <input type="number"> donne quand même du TEXTE. Number("") vaut 0 et
    // Number("abc") vaut NaN : dans les deux cas, "|| 1" donne 1.
    const nombreSaisi = Number(texteSaisi) || 1;
    // Et jamais moins d'une minute (un nombre négatif saisi au clavier, par exemple).
    const duree = Math.max(1, nombreSaisi);
    modifier({ ...donnees, dureeDebat: duree });
  }

  /** Liste "Relique". */
  function changerRelique(aliasRelique: string) {
    // POURQUOI vider la distribution si un loup imposé y manque : elle ne respecte plus la règle de la
    // relique. « Distribuer », dans Préparer, le mettra d'office (voir loupsImposes dans distribution.ts).
    const distribution = loupsManquants(donnees, aliasRelique).length ? {} : donnees.distribution;
    modifier({ ...donnees, relique: aliasRelique, distribution });
  }

  // Les noms portés par plusieurs joueurs (casse et espaces ignorés) : un avertissement, pas une interdiction.
  // CONCEPT : un Map de comptage, rempli en un passage ; puis on garde les noms vus plus d'une fois.
  const compte = new Map<string, { nom: string; n: number }>();
  for (const { nom } of donnees.joueurs) {
    const cle = nom.trim().toLocaleLowerCase();
    if (!cle) continue;
    compte.set(cle, { nom: nom.trim(), n: (compte.get(cle)?.n ?? 0) + 1 });
  }
  const homonymes = [...compte.values()].filter(({ n }) => n > 1).map(({ nom }) => nom);

  return (
    <div className="page">
      {/* La partie d'abord : ce sont les réglages qu'on change d'une soirée à l'autre. Les cartes et les
          joueurs, plus bas, se règlent une fois pour toutes. */}
      <section>
        <h2>Partie</h2>
        {/* ATTENTION : dans un Reglage, toucher le titre « appuie » sur le bouton (c'est un <label>). Sans danger :
            App demande confirmation avant d'effacer. */}
        {partie && partie.phase !== "fin" && (
          <Reglage titre="Partie en cours" aide="L'efface et revient à Préparer. Lancer une nouvelle partie l'efface aussi. Les réglages ci-dessous et les événements valent aussi pour la partie en cours, sauf la relique.">

            <button className="bouton bouton-danger" onClick={arreter}>Arrêter la partie</button>
          </Reglage>
        )}
        <Reglage
          titre="Difficulté"
          aide="Tire un mélange de cartes, d'options, de relique et d'événements pour une partie facile, moyenne, difficile ou complète. Rien ne change avant « Activer »."
        >
          <button className="bouton" onClick={() => setDifficulteOuverte(true)}>🎚️ Choisir…</button>
        </Reglage>
        {difficulteOuverte && (
          <Difficulte donnees={donnees} modifier={modifier} bloque={difficulteBloquee} fermer={() => setDifficulteOuverte(false)} />
        )}
        <Reglage titre="Débat (minutes)">
          <input
            className="champ champ-court"
            type="number"
            min={1}
            max={20}
            value={donnees.dureeDebat}
            onChange={evenement => changerDureeDebat(evenement.target.value)}
          />
        </Reglage>

        {/* La relique de la partie : un modificateur qui avantage un camp. Lore : le camp qui a PERDU
            la partie précédente en reçoit une pour aider l'autre camp à la suivante. */}
        <Reglage
          titre="Relique"
          aide={`${RELIQUES[donnees.relique]?.description ?? ""} Le camp qui a perdu la partie précédente offre une relique à l'autre camp.${partie && partie.phase !== "fin" ? " Changée maintenant, elle vaudra pour la prochaine partie." : ""}`}
        >
          <select
            className="champ"
            value={donnees.relique}
            onChange={evenement => changerRelique(evenement.target.value)}
          >
            {/* Un optgroup par camp avantagé. LISTE_RELIQUES est déjà rangée : village d'abord. */}
            {(["village", "loups"] as const).map(camp => (
              <optgroup key={camp} label={camp === "village" ? "Aide le village" : "Aide les loups"}>
                {LISTE_RELIQUES.filter(relique => relique.camp === camp).map(relique => (
                  <option key={relique.alias} value={relique.alias}>{relique.image} {relique.titre}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </Reglage>

        {/* Option « Hybrides » : comment les cartes hybrides passées chez les loups vivent avec la meute
            (voir moteur/hybrides.ts). La description du mode choisi s'affiche dessous. */}
        <Reglage titre="Hybrides des loups" aide={MODES_HYBRIDES.find(mode => mode.mode === donnees.hybrides)?.description}>
          <select
            className="champ"
            value={donnees.hybrides}
            onChange={evenement => modifier({ ...donnees, hybrides: evenement.target.value as ModeHybrides })}
          >
            {MODES_HYBRIDES.map(mode => <option key={mode.mode} value={mode.mode}>{mode.titre}</option>)}
          </select>
        </Reglage>

        <Reglage
          titre="Choix de camp des hybrides"
          aide="Coché : la Fée, le Prêtre et le Beau Parleur choisissent leur camp la première nuit, et le Rat mordu choisit. Décoché : Fée, Prêtre et Beau Parleur restent du village, et le Rat mordu mord forcément un loup. Décoché pendant la première nuit, ceux qui n'ont pas encore joué ne sont plus appelés."
        >
          <input
            type="checkbox"
            checked={donnees.choixHybride}
            onChange={evenement => modifier({ ...donnees, choixHybride: evenement.target.checked })}
          />
        </Reglage>

        <Reglage
          titre="Prise d'otage du Conquistador"
          aide="Coché : voté avec sa balle, il prend le maire en otage au lieu de mourir. Décoché : il meurt comme un autre ; il garde son tir de nuit. Décocher ne libère pas un otage déjà pris : dans Manip, « Tout retirer » sur l'otage et sur le Conquistador."
        >
          <input
            type="checkbox"
            checked={donnees.priseDOtage}
            onChange={evenement => modifier({ ...donnees, priseDOtage: evenement.target.checked })}
          />
        </Reglage>

        <Reglage
          titre="Cartes fantômes"
          aide="Les cartes activées mais pas distribuées sont aussi appelées la nuit (seulement « Passer ») : personne ne sait lesquelles sont vraiment en jeu."
        >
          <input
            type="checkbox"
            checked={donnees.cartesFantomes}
            onChange={evenement => modifier({ ...donnees, cartesFantomes: evenement.target.checked })}
          />
        </Reglage>

        <Reglage
          titre="Totem d'immunité 🗿"
          aide="La première nuit, l'oracle le donne à un joueur. Avant un vote, il peut s'en servir une fois pour annuler toutes les voix contre lui. Seul cet usage le détruit : si son détenteur meurt ou s'en va sans l'avoir utilisé, l'oracle le redonne la nuit suivante. En cours de partie : décoché, son détenteur le rend ; coché, il est donné à la nuit suivante."
        >
          <input
            type="checkbox"
            checked={donnees.totem}
            onChange={evenement => modifier({ ...donnees, totem: evenement.target.checked })}
          />
        </Reglage>

        {/* En partie, quand il n'y a personne à désigner, un clic sur un joueur ouvre la fiche de sa carte. */}
        <Reglage
          titre="Fiche du joueur et manipulation"
          aide="En partie, un appui long (ou un clic droit) sur un joueur ouvre sa carte, avec le bouton « Manipuler ». Décoché : ni la fiche ni la page Manip ne sont accessibles."
        >
          <input
            type="checkbox"
            checked={donnees.ficheJoueur}
            onChange={evenement => modifier({ ...donnees, ficheJoueur: evenement.target.checked })}
          />
        </Reglage>
      </section>

      <section>
        <h2>Événements</h2>
        <p className="aide">
          Décochez ceux que vous ne voulez pas ce soir : ils ne sont plus tirés. Le Soleil reste toujours possible.
          {partie && partie.phase !== "fin" && " Cela vaut aussi pour la partie en cours : un événement retiré alors qu'il est affiché, et pas encore validé, est remplacé par un nouveau tirage."}
        </p>
        <ul className="liste-cochable liste-evenements-options">
          {LISTE_EVENEMENTS.filter(evenement => evenement.alias !== "soleil").map(evenement => (
            <li key={evenement.alias}>
              <label title={evenement.description}>
                <input
                  type="checkbox"
                  checked={!donnees.evenementsDesactives.includes(evenement.alias)}
                  onChange={() => basculerEvenement(evenement.alias)}
                />
                <Visuel src={evenement.image} nom={evenement.titre} taille={28} />
                {evenement.titre}
              </label>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Cartes</h2>
        <p className="aide">
          Activez les cartes de la partie ; vous pouvez aussi changer leur titre et leur image. Leurs règles sont dans la page Explications.
        </p>

        {/* PATTERN : regroupement par deux map imbriqués. Le map extérieur parcourt les GROUPES
            (un groupe = un titre + une grille), l'intérieur parcourt les cartes DE ce groupe.
            POURQUOI pas un seul map qui compare chaque carte à la précédente : map ne voit qu'un
            élément à la fois ; regrouper d'abord, afficher ensuite, est plus simple à lire. */}
        {ORDRE_GROUPES.map(groupe => {
          // On parcourt les rôles du CODE (et non les réglages enregistrés) : ainsi un rôle
          // ajouté dans roles/index.ts apparaît ici même s'il n'a jamais été réglé.
          // filter garde l'ordre de LISTE_ROLES à l'intérieur de chaque groupe.
          const roles = LISTE_ROLES.filter(role => groupeDe(role) === groupe);

          // Un groupe sans aucune carte (Solo aujourd'hui) : pas de titre vide.
          // CONCEPT : renvoyer null dans un map = « ne rien afficher pour cet élément ».
          if (roles.length === 0) return null;

          return (
            <div key={groupe}>
              <hr className="divider"/>
              <h3>{LIBELLES_GROUPES[groupe]}</h3>
              <div className="grille-cartes">
                {roles.map(role => {
                  // "??" : si cette carte n'a pas encore de réglage, on utilise { active: true }.
                  const reglage = donnees.cartes[role.alias] ?? { active: true };

                  // CONCEPT : closure. La fonction fléchée passée en `regler` "se souvient" de
                  // role.alias : quand CarteReglable l'appellera avec un simple patch, c'est la
                  // bonne carte qui sera modifiée. CarteReglable n'a pas besoin de connaître l'alias.
                  return (
                    <CarteReglable
                      key={role.alias}
                      role={role}
                      reglage={reglage}
                      regler={patch => reglerCarte(role.alias, patch)}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>

      <section>
        <h2>Joueurs</h2>
        <ul className="liste-joueurs">
          {donnees.joueurs.map(joueur => (
            <LigneJoueur
              key={joueur.id}
              joueur={joueur}
              regler={patch => reglerJoueur(joueur.id, patch)}
              supprimer={() => supprimerJoueur(joueur.id)}
              verrou={donnees.verrou}
              // Une partie en cours, et il n'y est pas : il peut la rejoindre.
              entrer={partie && partie.phase !== "fin" && !partie.joueurs.some(j => j.id === joueur.id)
                ? () => faireEntrer(joueur)
                : undefined}
            />
          ))}
        </ul>
        <button className="bouton" onClick={ajouterJoueur}>+ Ajouter un joueur</button>
        {homonymes.length > 0 && (
          <p className="aide">⚠️ Même nom pour plusieurs joueurs : {homonymes.join(", ")}. La table, les votes et le journal ne les distingueront pas (ajoutez une initiale).</p>
        )}
        {partie && partie.phase !== "fin" && (
          <p className="aide">
            Une partie est en cours : « Entrer en jeu » y fait asseoir un joueur, en simple villageois. La page Manip
            s'ouvre ensuite sur lui pour choisir sa carte et sa place.
          </p>
        )}
        {donnees.verrou && (
          <p className="aide">🔒 Rôles verrouillés (page Préparer) : on ne peut pas supprimer de joueur, et un nouveau joueur n'est pas assis à la table de Préparer.</p>
        )}
      </section>
    </div>
  );
}

/* =====================================================================================
 *  Une carte
 * ===================================================================================== */

/**
 * Affiche une carte et ses réglages modifiables.
 *
 * @param role    le rôle tel qu'il est défini dans le code (titre et image PAR DÉFAUT, camp...)
 * @param reglage les réglages enregistrés de cette carte (titre et image PERSONNALISÉS, active)
 * @param regler  à appeler avec les champs à changer ; c'est la page qui fait la modification
 */
function CarteReglable({
  role,
  reglage,
  regler
}: {
  role: Role;
  reglage: CarteReglage;
  regler: (patch: Partial<CarteReglage>) => void;
}) {
  // L'image personnalisée si elle existe, sinon celle du code.
  // ATTENTION : "||" et pas "??". Avec "??", une image vide ("") serait gardée et la carte
  // n'aurait plus d'image. Avec "||", une chaîne vide est considérée comme "pas d'image"
  // et on revient à l'image du code.
  const imageAffichee = reglage.image || role.image;

  // Le bouton "Réinitialiser" n'apparaît que s'il y a quelque chose à réinitialiser.
  // Boolean(...) transforme la valeur en vrai/faux : "" et undefined deviennent false.
  const estPersonnalisee = Boolean(reglage.image) || Boolean(reglage.titre);

  // Une carte désactivée est grisée.
  const classesCarte = reglage.active ? "carte" : "carte carte-inactive";
  const libelleActivation = reglage.active ? "Activée" : "Désactivée";

  /**
   * Un clic n'importe où sur la carte l'active ou la désactive.
   * CONCEPT : les évènements « remontent » (bubbling). Un clic sur le titre, le texte ou un badge
   * traverse ces éléments puis arrive à l'<article>, qui le reçoit ici ; evenement.target dit
   * quel élément a été touché en premier.
   * POURQUOI ignorer les éléments interactifs (closest) : le champ du titre, « Image… » et
   * « Réinitialiser » ont leur propre rôle ; et la case à cocher bascule déjà toute seule (son
   * onChange). Sans cette garde, un clic sur la case ferait deux bascules, et la carte reviendrait
   * à son état d'origine.
   * ATTENTION : « Image… » est un <label> qui contient un input caché : le clic remonte aussi
   * depuis cet input, d'où « label » et « input » dans la liste.
   */
  function basculerSurClic(evenement: MouseEvent<HTMLElement>) {
    const elementTouche = evenement.target as HTMLElement;
    if (elementTouche.closest("input, textarea, select, button, label")) return;
    regler({ active: !reglage.active });
  }

  return (
    <article className={classesCarte} onClick={basculerSurClic}>
      <div className="carte-entete">
        <Visuel src={imageAffichee} nom={role.titre} taille={64} />
        <label className="interrupteur">
          {/* CONCEPT : champ contrôlé. `checked` vient des réglages, et onChange demande le
              changement. La case n'est cochée/décochée qu'APRÈS le nouveau rendu : c'est
              l'état React qui fait foi, pas le navigateur. */}
          <input
            type="checkbox"
            checked={reglage.active}
            onChange={evenement => regler({ active: evenement.target.checked })}
          />
          <span>{libelleActivation}</span>
        </label>
      </div>

      {/* Le titre du code est affiché en placeholder (texte grisé) tant que le champ est vide :
          on voit ainsi le titre par défaut sans qu'il soit enregistré comme personnalisé. */}
      <input
        className="champ"
        value={reglage.titre ?? ""}
        placeholder={role.titre}
        onChange={evenement => regler({ titre: evenement.target.value })}
        aria-label={`Titre de ${role.titre}`}
      />

      <p className="carte-description">{role.description}</p>

      {/* Informations du code, en lecture seule. */}
      <div className="badges">
        <span className="badge">alias : {role.alias}</span>
        <span className={`badge camp-${role.camp}`}>{LIBELLES_CAMPS[role.camp]}</span>
        {role.appelNuit && <span className="badge">priorité {role.priorite}</span>}
        {role.appelNuit && <span className="badge">{libelleTours(role.tours)}</span>}
      </div>

      <div className="actions">
        <ChoixImage onImage={image => regler({ image: image })} />
        {estPersonnalisee && (
          // Remettre titre et image à undefined : l'affichage reviendra aux valeurs du code.
          <button
            className="bouton bouton-discret"
            onClick={() => regler({ image: undefined, titre: undefined })}
          >
            Réinitialiser
          </button>
        )}
      </div>
    </article>
  );
}

/* =====================================================================================
 *  Un joueur
 * ===================================================================================== */

/**
 * Une ligne de la liste des joueurs : image, nom modifiable, choix d'image, suppression.
 *
 * @param joueur    le joueur affiché
 * @param regler    à appeler avec les champs à changer
 * @param supprimer à appeler pour retirer le joueur
 */
function LigneJoueur({
  joueur,
  regler,
  supprimer,
  verrou,
  entrer
}: {
  joueur: JoueurProfil;
  regler: (patch: Partial<JoueurProfil>) => void;
  supprimer: () => void;
  /** Rôles verrouillés : supprimer un joueur effacerait la distribution. */
  verrou: boolean;
  /** Le faire entrer dans la partie en cours ; absent s'il n'y a pas de partie, ou s'il y est déjà. */
  entrer?: () => void;
}) {
  return (
    <li>
      <Visuel src={joueur.image} nom={joueur.nom} taille={44} />
      <input
        className="champ"
        value={joueur.nom}
        onChange={evenement => regler({ nom: evenement.target.value })}
        aria-label="Nom du joueur"
      />
      <ChoixImage onImage={image => regler({ image: image })} />
      {entrer && <button className="bouton bouton-principal" onClick={entrer}>Entrer en jeu</button>}
      <button className="bouton bouton-danger" onClick={supprimer} disabled={verrou} aria-label={`Supprimer ${joueur.nom}`}>
        ✕
      </button>
    </li>
  );
}
