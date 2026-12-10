import type { ReactNode } from "react";

/**
 * Un réglage : son titre à gauche, son contrôle à droite, son explication dessous.
 * Utilisé par Options (les réglages de la partie) et Préparer (le nombre de loups).
 *
 * PATTERN : composition par `children`. Le réglage ne sait pas quel contrôle il contient (une case, un
 * nombre, une liste) : il impose seulement la MISE EN PAGE. Avant, chaque réglage avait la sienne (la case
 * à gauche et le texte poussé à droite, la liste à droite, l'explication flottant entre deux) ; une seule
 * forme, écrite une fois, ne peut plus dériver.
 * POURQUOI un <label> autour du titre ET du contrôle : toucher le titre agit sur le contrôle (coche la
 * case, place le curseur dans le champ). Au téléphone, toute la ligne devient une cible pour le doigt.
 * RÉUTILISABLE : pour n'importe quelle page de réglages ; seul le CSS de .reglage est à reprendre.
 */
export function Reglage({ titre, aide, children }: { titre: string; aide?: string; children: ReactNode }) {
  return (
    <div className="reglage">
      <label className="reglage-ligne">
        <span className="reglage-titre">{titre}</span>
        {children}
      </label>
      {aide && <p className="aide">{aide}</p>}
    </div>
  );
}
