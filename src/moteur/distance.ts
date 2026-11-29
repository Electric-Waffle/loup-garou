import type { Partie } from "./partie";
import type { Joueur } from "./types";

/**
 * Plus petite distance (en places, autour de la table des VIVANTS) entre `joueur` et un AUTRE
 * non-villageois vivant (loup, Fou, Skinwalker, Aberration…). 0 s'il n'y en a aucun autre.
 *
 * RÉUTILISABLE : le Sourcier teste un joueur avec, le Pok-ta-pok (roulotte) l'offre au maire qui tombe
 * juste sur le vert. Un seul calcul pour les deux : si la règle change, elle change partout.
 * CONCEPT : la table est un cercle ; on compte dans les deux sens et on garde le plus court.
 */
export function distanceDuPlusProche(partie: Partie, joueur: Joueur): number {
  const table = partie.vivants(); // dans l'ordre des sièges, sans les morts
  const depart = table.indexOf(joueur);
  const distances = table
    .filter(j => j.id !== joueur.id && partie.roleDe(j).camp !== "village")
    .map(j => {
      const ecart = Math.abs(table.indexOf(j) - depart);
      return Math.min(ecart, table.length - ecart); // les deux sens du cercle
    });
  return distances.length ? Math.min(...distances) : 0;
}
