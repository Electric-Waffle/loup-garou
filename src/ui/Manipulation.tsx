/* =====================================================================================
 *  Manipulation.tsx — la page « Manip » : toutes les corrections sur un joueur, pendant la partie
 * =====================================================================================
 *
 *  Rôle : choisir un joueur dans une liste, puis changer sa carte, gérer ses tags, le tuer, le sortir du
 *  jeu, le ramener, le nommer maire. Les effets sont dans moteur/manipulation.ts ; ici, seulement l'écran.
 *
 *  FLUX : chaque geste passe par `corriger` (App.tsx), qui photographie la partie avant : « Annuler »
 *  fonctionne ici comme en jeu. La page de jeu reste montée derrière : son minuteur continue.
 *
 *  Un tag à deux (amoureux, lié…) ouvre une fenêtre avec la TABLE : on touche le second joueur à sa place,
 *  comme autour de la vraie table.
 * ===================================================================================== */

import { useState } from "react";
import * as manipulation from "../moteur/manipulation";
import type { Partie } from "../moteur/partie";
import { LISTE_ROLES } from "../moteur/roles";
import { decouperTag, TAGS } from "./libelles";
import { Modale } from "./Modale";
import { Table, type Siege } from "./Table";
import { Visuel } from "./Visuel";

/** Les cartes qu'un joueur peut avoir : les étapes de la nuit (Conciliabule…) n'en sont pas. */
const CARTES = LISTE_ROLES.filter(role => !role.porteurs);

export function Manipulation({ partie, idChoisi, choisir, corriger, annuler, derniereAction }: {
  partie: Partie;
  idChoisi: string;
  choisir: (idJoueur: string) => void;
  /** Exécute une correction avec « Annuler » possible ; lève l'erreur du moteur. */
  corriger: (action: () => void, annonce: string) => void;
  annuler: () => void;
  derniereAction?: string;
}) {
  // Le tag à deux en attente de son second joueur : la fenêtre de la table est ouverte tant qu'il existe.
  const [tagEnAttente, setTagEnAttente] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const joueur = partie.joueurs.find(j => j.id === idChoisi);
  const tagsPossibles = Object.keys(TAGS).filter(type => !manipulation.TAGS_NON_MANUELS.includes(type));

  /** Un geste : on le fait, et on affiche le refus du moteur le cas échéant. */
  function faire(action: () => void, annonce: string) {
    setErreur(null);
    try {
      corriger(action, `${annonce} annulé`);
    } catch (e) {
      setErreur((e as Error).message);
    }
  }

  function donner(type: string) {
    if (!joueur || !type) return;
    if (manipulation.TAGS_A_DEUX[type]) setTagEnAttente(type);
    else faire(() => manipulation.ajouterTag(partie, joueur.id, type), `« ${type} » sur ${joueur.nom}`);
  }

  // Les sièges de la fenêtre : tout le monde, à sa place ; on ne peut pas se désigner soi-même.
  const sieges: Siege[] = partie.joueurs.map(autre => ({
    id: autre.id,
    classe: autre.id === idChoisi ? "siege-actif" : autre.vivant ? "siege-cible" : "siege-mort",
    onClick: joueur && tagEnAttente && autre.id !== joueur.id
      ? () => {
          const tag = tagEnAttente;
          setTagEnAttente(null);
          faire(() => manipulation.ajouterTag(partie, joueur.id, tag, autre.id), `« ${tag} » sur ${joueur.nom}`);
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
      <section>
        <h2>Manipulation</h2>
        <label className="champ-ligne champ-manipulation">
          Joueur
          <select className="champ" value={joueur?.id ?? ""} onChange={e => { choisir(e.target.value); setErreur(null); }}>
            <option value="">Choisir…</option>
            {partie.joueurs.map(j => (
              <option key={j.id} value={j.id}>{j.vivant ? "" : "† "}{j.nom} · {partie.titre(j.role)}</option>
            ))}
          </select>
        </label>
        <button className="bouton bouton-large" disabled={!derniereAction} onClick={annuler}>
          ↶ Annuler la dernière action
        </button>
        {erreur && <p className="erreur">{erreur}</p>}
      </section>

      {joueur && (
        <>
          <section>
            <div className="decision-carte">
              <Visuel src={joueur.image} nom={joueur.nom} taille={64} />
              <div>
                <h3>{joueur.nom}</h3>
                <p className="aide">{partie.titre(joueur.role)} · {joueur.vivant ? "en vie" : "hors jeu"}</p>
              </div>
            </div>
          </section>

          <section>
            <h3>Ses tags</h3>
            <div className="actions">
              {joueur.tags.filter(tag => tag.type !== "mort").map(tag => {
                const { icone, texte } = decouperTag(tag.type);
                return (
                  <button key={tag.type} className="bouton bouton-petit"
                    onClick={() => faire(() => manipulation.retirerTag(partie, joueur.id, tag.type), `Retrait de « ${tag.type} »`)}>
                    {icone} {texte} ✕
                  </button>
                );
              })}
              {joueur.tags.some(tag => tag.type !== "mort") ? (
                <button className="bouton bouton-petit bouton-discret"
                  onClick={() => faire(() => manipulation.retirerTousLesTags(partie, joueur.id), "Retrait des tags")}>
                  Tout retirer
                </button>
              ) : (
                <p className="aide">Aucun tag.</p>
              )}
            </div>
            <label className="champ-ligne champ-manipulation">
              Donner un tag
              {/* value="" : le menu revient à « Choisir » après chaque don, pour pouvoir redonner le même. */}
              <select className="champ" value="" onChange={e => donner(e.target.value)}>
                <option value="">Choisir…</option>
                {tagsPossibles.map(type => <option key={type} value={type}>{TAGS[type]}</option>)}
              </select>
            </label>
          </section>

          <section>
            <h3>Sa carte</h3>
            <label className="champ-ligne champ-manipulation">
              Carte
              <select className="champ" value={joueur.role}
                onChange={e => faire(() => manipulation.changerCarte(partie, joueur.id, e.target.value), `Carte de ${joueur.nom}`)}>
                {CARTES.map(role => <option key={role.alias} value={role.alias}>{partie.titre(role.alias)}</option>)}
              </select>
            </label>
            <button className="bouton bouton-large"
              onClick={() => faire(() => manipulation.changerCarte(partie, joueur.id, joueur.role), `Remise à neuf de ${joueur.nom}`)}>
              Remettre sa carte à neuf (potions, balle, charges)
            </button>
            {partie.phase === "nuit" && <p className="aide">Une nouvelle carte est appelée à partir de la nuit suivante.</p>}
            <p className="aide">{partie.role(joueur.role).description}</p>
          </section>

          <section>
            <h3>Sa place dans la partie</h3>
            <div className="actions">
              {joueur.vivant ? (
                <>
                  <button className="bouton" onClick={() => faire(() => {
                    // Une règle peut sauver le joueur (Loup vampire) : on le dit, plutôt que de ne rien faire en silence.
                    if (manipulation.tuer(partie, joueur.id) === "bloque") {
                      throw new Error(`${joueur.nom} y échappe : une règle le protège.`);
                    }
                  }, `Mort de ${joueur.nom}`)}>
                    Tuer (avec les règles)
                  </button>
                  <button className="bouton" onClick={() => faire(() => manipulation.sortirDuJeu(partie, joueur.id), `Départ de ${joueur.nom}`)}>
                    Sortir du jeu (sans effet)
                  </button>
                  <button className="bouton" disabled={partie.aTag(joueur, "maire")}
                    onClick={() => faire(() => partie.nommerMaire(joueur.id), `Écharpe de ${joueur.nom}`)}>
                    Nommer maire
                  </button>
                </>
              ) : (
                <button className="bouton" onClick={() => faire(() => manipulation.ramener(partie, joueur.id), `Retour de ${joueur.nom}`)}>
                  Ramener en jeu
                </button>
              )}
            </div>
          </section>
        </>
      )}

      {joueur && tagEnAttente && (
        <Modale fermer={() => setTagEnAttente(null)}>
          <h2>{joueur.nom}</h2>
          <p>{manipulation.TAGS_A_DEUX[tagEnAttente]}</p>
          <div className="table-manip">
            <Table centre={<span className="table-titre">Qui ?</span>} sieges={sieges} />
          </div>
        </Modale>
      )}
    </div>
  );
}
