/* =====================================================================================
 *  Difficulte.tsx — la modale « Difficulté » de la page Options : tirer un mélange, le regarder, l'activer
 * =====================================================================================
 *
 *  FLUX :
 *    1. Options ouvre la modale ; un premier mélange est tiré pour le niveau Moyen et le nombre de joueurs
 *       assis (moteur/difficulte.ts, genererMelange) ;
 *    2. changer le niveau ou le nombre de joueurs, ou cliquer sur « Régénérer », tire un nouveau mélange ;
 *    3. « Activer » le passe à appliquerMelange (stockage.ts), puis à modifier : App enregistre les réglages,
 *       et la modale se ferme.
 *
 *  PATTERN : la modale garde son brouillon (le mélange affiché) dans son propre état. Rien ne touche les
 *  réglages avant « Activer » : fermer la modale, c'est tout annuler.
 *  POURQUOI tirer dans les gestionnaires d'événements, et pas dans un useEffect qui surveillerait le niveau :
 *  chaque tirage répond à un geste précis de l'oracle. Un effet ferait un rendu de plus avec l'ancien mélange,
 *  puis un autre avec le nouveau, pour rien.
 * ===================================================================================== */

import { useState } from "react";
import { definitionDuNiveau, genererMelange, NIVEAUX, noteDeLaCarte, type Melange, type Niveau } from "../moteur/difficulte";
import { LISTE_EVENEMENTS } from "../moteur/evenements";
import { MODES_HYBRIDES } from "../moteur/hybrides";
import { RELIQUES } from "../moteur/reliques";
import { ROLES } from "../moteur/roles";
import { Modale } from "./Modale";
import { appliquerMelange, type Donnees } from "./stockage";
import { Visuel } from "./Visuel";

const MIN_JOUEURS = 4;
const MAX_JOUEURS = 30;

/** Les trois colonnes de cartes, dans l'ordre d'affichage. Les solitaires regroupent les camps à une carte. */
const COLONNES: { titre: string; contient: (camp: string) => boolean }[] = [
  { titre: "Village", contient: camp => camp === "village" },
  { titre: "Loups", contient: camp => camp === "loups" },
  { titre: "Solitaires", contient: camp => camp !== "village" && camp !== "loups" }
];

/**
 * @param bloque la raison pour laquelle « Activer » est impossible (partie en cours, rôles verrouillés), ou
 *               undefined. On peut quand même tirer et regarder des mélanges.
 */
export function Difficulte({ donnees, modifier, bloque, fermer }: {
  donnees: Donnees;
  modifier: (d: Donnees) => void;
  bloque?: string;
  fermer: () => void;
}) {
  const assis = donnees.table.length || donnees.joueurs.length;
  const [niveau, setNiveau] = useState<Niveau>("moyen");
  const [nbJoueurs, setNbJoueurs] = useState(Math.min(MAX_JOUEURS, Math.max(MIN_JOUEURS, assis)));
  // CONCEPT : initialisation paresseuse (une fonction) : le premier tirage n'est fait qu'au montage.
  const [melange, setMelange] = useState<Melange>(() => genererMelange(niveau, nbJoueurs));

  function changerNiveau(nouveau: Niveau) {
    setNiveau(nouveau);
    setMelange(genererMelange(nouveau, nbJoueurs));
  }

  function changerNbJoueurs(texte: string) {
    // ATTENTION : un champ number vide donne "" ; on garde la valeur dans les bornes pour que le tirage tienne.
    const nombre = Math.min(MAX_JOUEURS, Math.max(MIN_JOUEURS, Number(texte) || MIN_JOUEURS));
    setNbJoueurs(nombre);
    setMelange(genererMelange(niveau, nombre));
  }

  function activer() {
    modifier(appliquerMelange(donnees, melange));
    fermer();
  }

  const titreDe = (alias: string) => donnees.cartes[alias]?.titre || ROLES[alias].titre;
  const imageDe = (alias: string) => donnees.cartes[alias]?.image || ROLES[alias].image;
  const relique = RELIQUES[melange.relique];
  const evenementsGardes = LISTE_EVENEMENTS.filter(e => !melange.evenementsDesactives.includes(e.alias));
  const o = melange.options;

  return (
    <Modale fermer={fermer}>
      <div className="difficulte">
        <h2>🎚️ Difficulté</h2>

        <div className="difficulte-niveaux" role="radiogroup" aria-label="Niveau">
          {NIVEAUX.map(d => (
            <button key={d.niveau} role="radio" aria-checked={d.niveau === niveau}
              className={d.niveau === niveau ? "bouton bouton-principal" : "bouton"} onClick={() => changerNiveau(d.niveau)}>
              {d.titre}
            </button>
          ))}
        </div>
        <label className="reglage-ligne">
          <span className="reglage-titre">Joueurs</span>
          <input className="champ champ-court" type="number" min={MIN_JOUEURS} max={MAX_JOUEURS} value={nbJoueurs}
            onChange={evenement => changerNbJoueurs(evenement.target.value)} />
        </label>
        <p className="aide">
          Cartes, options et événements notés jusqu'à {definitionDuNiveau(niveau).seuil} sur 10.
          {" "}{melange.nbLoups} loup{melange.nbLoups > 1 ? "s" : ""} pour {melange.nbJoueurs} joueurs ;
          note moyenne des cartes tirées : {melange.noteMoyenne.toFixed(1)}.
        </p>

        <h3>Cartes activées</h3>
        <div className="difficulte-colonnes">
          {COLONNES.map(colonne => {
            // Triées par note croissante : on lit d'abord ce qui est simple.
            const cartes = melange.cartes
              .filter(alias => colonne.contient(ROLES[alias].camp))
              .sort((a, b) => noteDeLaCarte(a, o) - noteDeLaCarte(b, o));
            if (!cartes.length) return null;
            return (
              <div key={colonne.titre}>
                <h4>{colonne.titre}</h4>
                <ul className="difficulte-cartes">
                  {cartes.map(alias => (
                    <li key={alias}>
                      <Visuel src={imageDe(alias)} nom={titreDe(alias)} taille={24} />
                      <span>{titreDe(alias)}</span>
                      <span className="badge">{noteDeLaCarte(alias, o)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
        <p className="aide">
          Préparer distribue ces cartes : chaque carte spéciale au plus une fois, complétées par des Loups-Garous et
          des Villageois.
        </p>

        <h3>Options</h3>
        <ul className="difficulte-options">
          <li>Choix de camp des hybrides : <strong>{o.choixHybride ? "oui" : "non"}</strong></li>
          <li>Hybrides des loups : <strong>{MODES_HYBRIDES.find(m => m.mode === o.hybrides)?.titre}</strong></li>
          <li>Prise d'otage du Conquistador : <strong>{o.priseDOtage ? "oui" : "non"}</strong></li>
          <li>Totem d'immunité : <strong>{o.totem ? "oui" : "non"}</strong></li>
          <li>Cartes fantômes : <strong>{o.cartesFantomes ? "oui" : "non"}</strong></li>
          <li>Relique : <strong>{relique?.image} {relique?.titre}</strong></li>
        </ul>

        <h3>Événements possibles ({evenementsGardes.length})</h3>
        <p className="aide">{evenementsGardes.map(e => e.titre).join(" · ")}</p>

        {bloque && <p className="erreur">{bloque}</p>}
        <div className="actions">
          <button className="bouton" onClick={() => setMelange(genererMelange(niveau, nbJoueurs))}>🎲 Régénérer</button>
          <button className="bouton bouton-principal" onClick={activer} disabled={bloque !== undefined}>Activer</button>
        </div>
        <p className="aide">
          Activer remplace les cartes activées, le nombre de loups, les options, la relique et les événements. Les
          joueurs, les titres et images des cartes et la durée du débat ne changent pas.
        </p>
      </div>
    </Modale>
  );
}
