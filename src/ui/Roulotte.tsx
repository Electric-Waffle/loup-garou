/* =====================================================================================
 *  Roulotte.tsx — le disque du Pok-ta-pok et de la roulotte maléfique
 * =====================================================================================
 *
 *  Rôle : dessiner la roue, la faire tourner jusqu'à la case tirée par le moteur, puis dire ce qui s'est passé.
 *
 *  FLUX : le moteur tire la case dans Evenement.agir() (roulotte.ts) et la range dans partie.etatDuJour.roulotte.
 *  Ce composant ne tire RIEN : il lit le résultat. Le même résultat s'affiche donc à chaque rendu, et l'animation
 *  ne peut pas contredire la règle.
 *  CONCEPT : une animation CSS (@keyframes) joue une fois, au montage de l'élément. Ici, la roue est démontée
 *  quand l'écran passe de la décision à l'étape de jour : sans précaution, elle retournerait. DEJA_MONTREE retient
 *  les roues déjà jouées, et la roue est alors dessinée à l'arrêt.
 *  RELANCE : tant que l'oracle n'a pas accepté, il peut relancer. Chaque lancer a sa clé (balle.lancers) : la
 *  prop key de React démonte l'ancienne <Roue> et en monte une neuve, donc l'animation rejoue.
 *  ATTENTION : on note la roue « vue » dans un useEffect, jamais pendant le rendu. En développement, StrictMode
 *  rend chaque composant deux fois : noté au rendu, le second rendu croyait la roue déjà jouée et l'arrêtait.
 * ===================================================================================== */

import { useEffect, useState } from "react";
import type { Partie } from "../moteur/partie";
import { CASES_DE_LA_ROUE, NOM_DE_COULEUR, type CouleurRoulotte, type ResultatRoulotte } from "../moteur/evenements/roulotte";

const COULEURS: Record<CouleurRoulotte, string> = {
  rouge: "#c0392b",
  noir: "#2c2c34",
  vert: "#2e9e5b"
};

/**
 * Les roues déjà animées, par partie.
 * POURQUOI un WeakMap et pas un Set global : la clé est la partie, qui disparaît avec elle ; deux parties
 * successives ne se marchent pas dessus, et rien ne reste en mémoire.
 * shortcut : un état caché hors de React. Le vrai équivalent serait un champ « animationVue » dans la partie.
 */
const DEJA_MONTREE = new WeakMap<Partie, Set<string>>();

/** Un point du cercle, à l'angle donné (en degrés, 0 = en haut, sens des aiguilles d'une montre). */
function point(angle: number, rayon: number): string {
  const radians = ((angle - 90) * Math.PI) / 180;
  return `${(100 + rayon * Math.cos(radians)).toFixed(2)} ${(100 + rayon * Math.sin(radians)).toFixed(2)}`;
}

/** Une part de la roue : un quartier de 72° entre deux angles. */
function chemin(index: number): string {
  const debut = index * 72;
  return `M 100 100 L ${point(debut, 90)} A 90 90 0 0 1 ${point(debut + 72, 90)} Z`;
}

export function Roulotte({ partie }: { partie: Partie }) {
  const balle = partie.etatDuJour.roulotte as ResultatRoulotte | undefined;
  if (!balle) return null;
  const cle = `${partie.tour}:${balle.lancers}`;
  return <Roue key={cle} partie={partie} balle={balle} cle={cle} />;
}

function Roue({ partie, balle, cle }: { partie: Partie; balle: ResultatRoulotte; cle: string }) {
  // PATTERN : useState(() => …) lit la valeur UNE fois, au montage. Les rendus suivants (minuteur, clics)
  // ne la recalculent pas : la roue qui tourne continue de tourner.
  const [dejaJouee] = useState(() => DEJA_MONTREE.get(partie)?.has(cle) ?? false);
  useEffect(() => {
    const vues = DEJA_MONTREE.get(partie) ?? new Set<string>();
    vues.add(cle);
    DEJA_MONTREE.set(partie, vues);
  }, [partie, cle]);

  // La roue s'arrête avec le CENTRE de la case tirée sous le repère du haut : tourner de l'opposé de son angle,
  // plus quatre tours complets pour la montrer tourner.
  const arret = 1800 - (balle.caseTombee * 72 + 36);

  // Le résultat n'apparaît qu'une fois la roue arrêtée, sinon il la spoilerait.
  // Avant « accepter », rien n'est encore arrivé : on montre seulement le pari et la case, sans annonce.
  const infos = balle.etape === "accepter"
    ? [`Misé : ${NOM_DE_COULEUR[balle.demande]} · tombé : ${NOM_DE_COULEUR[balle.tombee]}`]
    : partie.infosPubliques(["evenement"]);
  return (
    <div className={dejaJouee ? "roulotte roulotte-arretee" : "roulotte"}>
      <svg className="roulotte-svg" viewBox="0 0 200 200" role="img" aria-label={`La balle s'arrête sur le ${balle.tombee}`}>
        {/* style : la variable CSS --arret porte l'angle d'arrêt jusqu'aux @keyframes (voir styles.css). */}
        <g className="roulotte-roue" style={{ ["--arret" as string]: `${arret}deg` }}>
          {CASES_DE_LA_ROUE.map((couleur, index) => (
            <path key={index} d={chemin(index)} fill={COULEURS[couleur]} stroke="#e8c870" strokeWidth="2" />
          ))}
          <circle cx="100" cy="100" r="14" fill="#e8c870" />
        </g>
        {/* Le repère et la balle : ils ne tournent pas. */}
        <polygon points="91,0 109,0 100,15" fill="#e8c870" />
        <circle className="roulotte-balle" cx="100" cy="22" r="6" fill="#fff8e8" stroke="#8a6d2f" strokeWidth="1.5" />
      </svg>

      <div className="roulotte-verdict">
        {infos.map((texte, index) => <p key={index} className="info-publique">{texte}</p>)}
        {/* Pour l'oracle seulement : ce qu'il montre sans un mot, ou ce qui change cette nuit. */}
        {balle.notesOracle.map((note, index) => <p key={index} className="aide">🤫 {note}</p>)}
        {balle.etape === "accepter" && <p className="aide">🤫 Rien n'arrive avant « Accepter » : relancez en secret à volonté.</p>}
      </div>
    </div>
  );
}
