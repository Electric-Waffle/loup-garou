import { distribuerLaBraise } from "../patate";
import type { Evenement } from "../types";

/**
 * BRAISE DE KINICH AHAU (la patate chaude) : un joueur tient la braise du dieu-soleil et la passe pendant le
 * débat. Elle finit par exploser dans les mains de quelqu'un, qui meurt comme par un vote ; le vote saute.
 * Toute la logique, et le secret des nombres d'explosion, sont dans moteur/patate.ts.
 *
 * `minuteur: 5` : la braise doit pouvoir exploser par le temps (de 3 à 8 minutes). Avec les 3 minutes du
 * réglage par défaut, le temps ne jouerait jamais ; l'événement fixe donc un débat plus long.
 */
const patateChaude: Evenement = {
  alias: "patate-chaude",
  titre: "Braise de Kinich Ahau",
  image: "🔥",
  description: "Une braise sacrée passe de main en main pendant le débat. Elle explose à un moment secret, et celui qui la tient meurt. Si elle explose, il n'y a pas de vote.",
  explication: [
    "Au début du débat, un joueur est désigné : il reçoit la braise de Kinich Ahau, le dieu-soleil. Le débat dure 5 minutes.",
    "Au bout de 10 secondes, il peut la donner à quelqu'un d'autre : l'oracle appuie sur « Passer la braise », puis touche le joueur qui la reçoit. Le minuteur s'arrête le temps de choisir, et seulement ce temps-là.",
    "La braise peut exploser de deux façons, que seul l'oracle ignore autant que les joueurs : au bout d'un certain nombre de passages (entre 4 et 15), ou après un certain temps de débat (à partir de 3 minutes).",
    "Celui qui garde la braise plus de 20 secondes avant de la passer ne risque pas l'explosion au passage : elle n'éclate que dans les mains de qui se dépêche. Au 20e passage, elle explose quoi qu'il arrive.",
    "L'oracle peut aussi la recevoir : n'importe quel joueur peut la lui passer. Il ne la passe ensuite qu'au maire, ou à un joueur au hasard s'il n'y a pas de maire. Si elle lui explose entre les mains, il « meurt » : personne n'est éliminé, mais c'est l'apocalypse. Plus d'autre événement que le Soleil, tous les pouvoirs perdus (loups simples, villageois simples), nuits réduites à la morsure. Seule la mort de l'oracle la déclenche.",
    "Celui qui la tient quand elle explose meurt comme s'il avait été voté : le Loup vampire meurt, celui qui est ignifugé résiste, celui qui a des fèves de cacao les dépense et la braise est rechargée. Le débat s'arrête, il n'y a pas de vote : la nuit tombe.",
    "Si elle n'a pas explosé quand le débat se termine, le vote a lieu comme d'habitude."
  ],
  minuteur: 5,
  rappelDebat: "Braise de Kinich Ahau : le porteur peut la passer au bout de 10 secondes. Si elle explose, le débat s'arrête et on saute le vote.",

  appliquer(partie) {
    const id = distribuerLaBraise(partie);
    if (!id) return;
    return { donner: [{ tag: "braise", a: id, meta: { expire: "aube" as const } }] };
  }
};

export default patateChaude;
