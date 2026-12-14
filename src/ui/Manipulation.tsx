/* =====================================================================================
 *  Manipulation.tsx — la page « Manip » : toutes les corrections sur un joueur, pendant la partie
 * =====================================================================================
 *
 *  Rôle : pour un joueur, gérer ses tags, sa carte et sa place dans la partie. On y arrive par le bouton
 *  « Manipuler » de sa fiche (appui long sur son siège). Les effets sont dans moteur/manipulation.ts ; ici,
 *  seulement l'écran.
 *
 *  Déroulé de l'écran, de haut en bas : retour et annuler ; le joueur ; sa carte ; sa place ; ses tags.
 *  Une carte par sujet, des boutons pleine largeur ou en grille : tout se touche au pouce.
 *  POURQUOI les tags en dernier : leur grille est longue (une quarantaine). Placée avant, elle repousserait
 *  la carte et les gestes les plus courants loin sous le pouce.
 *
 *  FLUX : chaque geste passe par `corriger` (App.tsx), qui photographie la partie avant : « Annuler »
 *  fonctionne ici comme en jeu. La page de jeu reste montée derrière : son minuteur continue.
 * ===================================================================================== */

import { useState } from "react";
import * as manipulation from "../moteur/manipulation";
import type { Partie } from "../moteur/partie";
import { LISTE_ROLES } from "../moteur/roles";
import type { Joueur } from "../moteur/types";
import { decouperTag, TAGS } from "./libelles";
import { Modale } from "./Modale";
import { Table, type Siege } from "./Table";
import { Visuel } from "./Visuel";

/** Les cartes qu'un joueur peut avoir : les étapes de la nuit (Conciliabule…) n'en sont pas. */
const CARTES = LISTE_ROLES.filter(role => !role.porteurs);

export function Manipulation({ partie, idChoisi, choisir, corriger, annuler, derniereAction, retour }: {
  partie: Partie;
  idChoisi: string;
  choisir: (idJoueur: string) => void;
  /** Exécute une correction avec « Annuler » possible ; lève l'erreur du moteur. */
  corriger: (action: () => void, annonce: string) => void;
  annuler: () => void;
  derniereAction?: string;
  /** Revient à l'écran de jeu. */
  retour: () => void;
}) {
  // Ce qu'on choisit sur la table : le second joueur d'un tag (amoureux, lié…), ou la place à échanger.
  // La fenêtre de la table est ouverte tant qu'il existe. "place" n'est pas un tag : aucun ne s'appelle ainsi.
  const [choix, setChoix] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  // Un joueur inconnu (lien périmé) retombe sur le premier : la page a toujours quelqu'un à montrer.
  const joueur = partie.joueurs.find(j => j.id === idChoisi) ?? partie.joueurs[0];

  // Les boutons de tags : ceux qu'on peut poser, plus ceux que le joueur porte déjà (pour pouvoir les retirer).
  // CONCEPT : un Set retire les doublons en gardant l'ordre d'arrivée.
  const types = [...new Set([
    ...Object.keys(TAGS).filter(type => !manipulation.TAGS_NON_MANUELS.includes(type)),
    ...joueur.tags.map(tag => tag.type).filter(type => type !== "mort")
  ])]
    // Les tags qu'il porte en tête de grille : on les voit sans chercher. sort() est stable : sinon, l'ordre reste.
    .sort((a, b) => Number(partie.aTag(joueur, b)) - Number(partie.aTag(joueur, a)));

  // Ceux qui reviendraient avec lui (voir manipulation.mortsLiees).
  const liees = joueur.vivant ? [] : manipulation.mortsLiees(partie, joueur.id);

  /** Un geste : on le fait, et on affiche le refus du moteur le cas échéant. */
  function faire(action: () => void, annonce: string) {
    setErreur(null);
    try {
      corriger(action, `${annonce} annulé`);
    } catch (e) {
      setErreur((e as Error).message);
    }
  }

  /** Un bouton de tag est un interrupteur : allumé on retire, éteint on donne. */
  function basculerTag(type: string) {
    if (partie.aTag(joueur, type)) {
      faire(() => manipulation.retirerTag(partie, joueur.id, type), `Retrait de « ${type} »`);
    } else if (manipulation.TAGS_A_DEUX[type]) {
      setChoix(type);
    } else {
      faire(() => manipulation.ajouterTag(partie, joueur.id, type), `« ${type} » sur ${joueur.nom}`);
    }
  }

  // Les sièges de la fenêtre : tout le monde, à sa place ; on ne peut pas se désigner soi-même.
  const sieges: Siege[] = partie.joueurs.map(autre => ({
    id: autre.id,
    classe: autre.id === joueur.id ? "siege-actif" : autre.vivant ? "siege-cible" : "siege-mort",
    onClick: choix && autre.id !== joueur.id
      ? () => {
          const tag = choix;
          setChoix(null);
          if (tag === "place") faire(() => manipulation.echangerPlaces(partie, joueur.id, autre.id), `Échange de places`);
          else faire(() => manipulation.ajouterTag(partie, joueur.id, tag, autre.id), `« ${tag} » sur ${joueur.nom}`);
        }
      : undefined,
    contenu: (
      <>
        <span className="siege-nom">{autre.nom}</span>
        <span className="siege-carte"><span className="siege-carte-titre">{partie.titre(autre.role)}</span></span>
      </>
    )
  }));

  return (
    <div className="page page-manip">
      <div className="manip-barre">
        <button className="bouton bouton-principal" onClick={retour}>← La partie</button>
        <button className="bouton" disabled={!derniereAction} onClick={annuler}>↶ Annuler</button>
      </div>

      <section className="panneau manip-joueur">
        <Visuel src={joueur.image} nom={joueur.nom} taille={72} />
        <div>
          <select className="champ manip-choix" aria-label="Joueur" value={joueur.id}
            onChange={e => { choisir(e.target.value); setErreur(null); }}>
            {partie.joueurs.map(j => <option key={j.id} value={j.id}>{j.vivant ? "" : "† "}{j.nom}</option>)}
          </select>
          <p className="aide">
            {partie.titre(joueur.role)} · {joueur.vivant ? "en vie" : "hors jeu"}
            {partie.aTag(joueur, "maire") && " · maire"}
          </p>
        </div>
      </section>
      {erreur && <p className="erreur" role="alert">{erreur}</p>}

      <section className="panneau">
        <h2>Carte</h2>
        <select className="champ" aria-label="Carte du joueur" value={joueur.role}
          onChange={e => faire(() => manipulation.changerCarte(partie, joueur.id, e.target.value), `Carte de ${joueur.nom}`)}>
          {CARTES.map(role => <option key={role.alias} value={role.alias}>{partie.titre(role.alias)}</option>)}
        </select>
        {partie.phase === "nuit" && <p className="aide">Une nouvelle carte est appelée à partir de la nuit suivante.</p>}
        <button className="bouton bouton-large"
          onClick={() => faire(() => manipulation.changerCarte(partie, joueur.id, joueur.role), `Remise à neuf de ${joueur.nom}`)}>
          Remettre à neuf (potions, balle, charges)
        </button>
      </section>

      <section className="panneau">
        <h2>Dans la partie</h2>
        {joueur.vivant ? (
          <div className="manip-actions">
            <button className="bouton" disabled={partie.aTag(joueur, "maire")}
              onClick={() => faire(() => partie.nommerMaire(joueur.id), `Écharpe de ${joueur.nom}`)}>
              🎖️ Nommer maire
            </button>
            <button className="bouton" onClick={() => faire(() => manipulation.sortirDuJeu(partie, joueur.id), `Départ de ${joueur.nom}`)}>
              🚪 Sortir (sans effet)
            </button>
            <button className="bouton bouton-danger manip-large" onClick={() => faire(() => {
              // Une règle peut sauver le joueur (Loup vampire) : on le dit, plutôt que de ne rien faire en silence.
              if (manipulation.tuer(partie, joueur.id) === "bloque") {
                throw new Error(`${joueur.nom} y échappe : une règle le protège.`);
              }
            }, `Mort de ${joueur.nom}`)}>
              ⚰️ Tuer (avec les règles)
            </button>
          </div>
        ) : (
          <button className="bouton bouton-large" onClick={() => faire(() => manipulation.ramener(partie, joueur.id), `Retour de ${joueur.nom}`)}>
            ✨ Ramener en jeu{liees.length > 0 && ` (avec ${liees.map(j => j.nom).join(", ")})`}
          </button>
        )}
        {liees.length > 0 && <p className="aide">Ils sont morts à cause de lui (chagrin, tir du Chasseur) : ils reviennent avec lui.</p>}
        <button className="bouton bouton-large" onClick={() => setChoix("place")}>
          ↔ Changer de place
        </button>
      </section>

      <section className="panneau">
        <h2>Tags</h2>
        <p className="aide">Un appui donne le tag, un second le retire.</p>
        <div className="manip-tags">
          {types.map(type => {
            const { icone, texte } = decouperTag(type);
            const porte = partie.aTag(joueur, type);
            return (
              <button key={type} className={porte ? "manip-tag manip-tag-actif" : "manip-tag"} aria-pressed={porte}
                onClick={() => basculerTag(type)}>
                <span aria-hidden="true">{icone ?? "•"}</span>
                <span>{texte}{porte && <small>{precisionDuTag(partie, joueur, type)}</small>}</span>
              </button>
            );
          })}
        </div>
        {joueur.tags.some(tag => tag.type !== "mort") && (
          <button className="bouton bouton-large"
            onClick={() => faire(() => manipulation.retirerTousLesTags(partie, joueur.id), "Retrait des tags")}>
            Tout retirer
          </button>
        )}
      </section>

      {choix && (
        <Modale fermer={() => setChoix(null)}>
          <h2>{joueur.nom}</h2>
          <p>{choix === "place" ? "Avec qui échange-t-il sa place ? Touchez l'autre joueur." : manipulation.TAGS_A_DEUX[choix]}</p>
          <div className="table-manip">
            <Table centre={<span className="table-titre">Qui ?</span>} sieges={sieges} />
          </div>
        </Modale>
      )}
    </div>
  );
}

/**
 * Un complément pour les tags qui désignent d'autres joueurs (« de Hugo »), sinon "".
 * shortcut : seulement les liens (amoureux, Arlequin) ; à étendre si d'autres tags pointent vers quelqu'un.
 */
function precisionDuTag(partie: Partie, joueur: Joueur, type: string): string {
  if (type === "amoureux") {
    const noms = partie.partenairesDe(joueur).map(partenaire => partenaire.nom);
    return noms.length ? ` de ${noms.join(", ")}` : "";
  }
  if (type === "lie") {
    const partenaire = partie.partenaireLie(joueur);
    return partenaire ? ` avec ${partenaire.nom}` : "";
  }
  return "";
}
