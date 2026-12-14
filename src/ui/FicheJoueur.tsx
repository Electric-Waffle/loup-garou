import type { Partie } from "../moteur/partie";
import type { Joueur } from "../moteur/types";
import { LIBELLES_CAMPS } from "./libelles";
import { Modale } from "./Modale";
import { Visuel } from "./Visuel";

/**
 * La fenêtre d'un joueur en partie (appui long sur son siège) : sa carte, ce qu'elle fait, et un bouton
 * « Manipuler » pour tout le reste.
 *
 * POURQUOI un composant à part de FicheCarte : FicheCarte est la fiche COMPLÈTE d'une carte (explications,
 * conseils), lue à tête reposée dans Explications. En pleine partie, l'oracle veut un coup d'œil : le
 * résumé, et un bouton sous le pouce.
 */
export function FicheJoueur({ partie, joueur, fermer, manipuler }: {
  partie: Partie;
  joueur: Joueur;
  fermer: () => void;
  /** Ouvre la page Manip sur ce joueur ; absent = plus de corrections (partie terminée). */
  manipuler?: () => void;
}) {
  const role = partie.role(joueur.role);
  return (
    <Modale fermer={fermer}>
      <div className="fiche-express">
        <p className="fiche-express-nom">{joueur.nom}{!joueur.vivant && " ⚰️"}</p>
        <Visuel src={partie.image(joueur.role)} nom={partie.titre(joueur.role)} taille={112} />
        <h2>{partie.titre(joueur.role)}</h2>
        <span className={`badge camp-${role.camp}`}>{LIBELLES_CAMPS[role.camp]}</span>
        <p>{role.description}</p>
        {manipuler && (
          <button className="bouton bouton-principal bouton-large bouton-manipuler" onClick={manipuler}>
            🛠 Manipuler
          </button>
        )}
      </div>
    </Modale>
  );
}
