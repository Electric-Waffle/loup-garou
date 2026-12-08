/* =====================================================================================
 *  Khipu.tsx — la liste de nombres du Khipu maudit, lisible au téléphone
 * =====================================================================================
 *
 *  Deux usages, un seul dessin (une grille de cases numérotées) :
 *    - LECTURE (écran de l'événement) : l'oracle lit les cases une à une, le numéro l'aide à ne pas sauter
 *      de case ;
 *    - RÉCITATION (décision « khipu », après le débat) : chaque fois que le village dit le bon nombre,
 *      l'oracle touche sa case. Seule la case suivante est active : on ne peut pas en sauter une.
 *      Toucher une case déjà cochée revient en arrière (erreur de doigt).
 *  « Voir en grand » ouvre la même grille dans une modale : au téléphone, le panneau n'en montre que deux lignes.
 *
 *  FLUX : la liste vient du moteur (partie.etatDuJour.khipu). Ce qui est coché ne regarde que l'écran :
 *  le moteur n'attend que le verdict, donné par les boutons de la décision (« juste » ou « faux »).
 *  POURQUOI un état React et pas un champ de la partie : cocher n'a aucun effet sur la règle. Si l'écran se
 *  recharge, on perd les coches, pas la partie.
 *  PATTERN : l'état « recites » vit dans Khipu, AU-DESSUS des deux grilles (panneau et modale) : cocher
 *  dans l'une se voit dans l'autre, sans rien synchroniser.
 * ===================================================================================== */

import { useEffect, useRef, useState } from "react";
import { Modale } from "./Modale";

export function Khipu({ nombres, recitation = false }: { nombres: number[]; recitation?: boolean }) {
  // Combien de nombres ont été récités juste, depuis le début. La case suivante a donc l'index « recites ».
  const [recites, setRecites] = useState(0);
  const [enGrand, setEnGrand] = useState(false);

  const toucher = (index: number) => setRecites(index < recites ? index : index + 1);
  const fini = recites === nombres.length;

  const progression = recitation && (
    <p className={fini ? "khipu-progression khipu-fini" : "khipu-progression"} aria-live="polite">
      {/* La consigne au départ, puis le compteur : la phrase courte tient sur une ligne au téléphone. */}
      {fini ? "✅ Tout est récité !" : recites === 0 ? "Touchez chaque nombre dit juste." : `Dits juste : ${recites} / ${nombres.length}`}
    </p>
  );
  const grille = (
    <Grille nombres={nombres} recitation={recitation} recites={recites} toucher={toucher} />
  );

  return (
    <div className="khipu">
      {/* Une seule ligne au-dessus de la grille : au téléphone, chaque ligne gagnée est une rangée de cases visible. */}
      <div className="khipu-entete">
        {progression}
        <button className="bouton bouton-petit" onClick={() => setEnGrand(true)}>⛶ En grand</button>
      </div>
      {grille}
      {enGrand && (
        <Modale fermer={() => setEnGrand(false)}>
          <div className="khipu khipu-grand">
            <h2>🪢 Khipu maudit</h2>
            {recitation ? progression : <p className="aide">À lire lentement, une seule fois. Personne n'écrit.</p>}
            {grille}
          </div>
        </Modale>
      )}
    </div>
  );
}

function Grille({ nombres, recitation, recites, toucher }: {
  nombres: number[];
  recitation: boolean;
  recites: number;
  toucher: (index: number) => void;
}) {
  const suivante = useRef<HTMLButtonElement>(null);

  // La grille défile (panneau ou modale) : on garde la prochaine case à l'écran.
  // CONCEPT : block "nearest" ne fait défiler que si la case est cachée ; sinon, rien ne bouge.
  useEffect(() => {
    if (recitation) suivante.current?.scrollIntoView({ block: "nearest" });
  }, [recitation, recites]);

  return (
    <ol className="khipu-grille">
      {nombres.map((nombre, index) => {
        const contenu = (
          <>
            <span className="khipu-rang">{index + 1}</span>
            <span className="khipu-nombre">{nombre}</span>
          </>
        );
        if (!recitation) return <li key={index} className="khipu-case">{contenu}</li>;
        const etat = index < recites ? "khipu-case khipu-dit" : index === recites ? "khipu-case khipu-attendu" : "khipu-case";
        return (
          <li key={index} className="khipu-place">
            <button
              ref={index === recites ? suivante : undefined}
              className={etat}
              // Seules la case attendue et les cases déjà dites répondent : impossible de sauter un nombre.
              disabled={index > recites}
              aria-pressed={index < recites}
              aria-label={`Nombre ${index + 1} : ${nombre}`}
              onClick={() => toucher(index)}
            >
              {contenu}
            </button>
          </li>
        );
      })}
    </ol>
  );
}
