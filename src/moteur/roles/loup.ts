import type { Role } from "../types";

// Le loup DONNE "mordu". Il ne sait rien du Salvateur ni de l'Ancien :
// c'est le receveur qui décidera du sort de la morsure.
const loup: Role = {
  alias: "loup",
  titre: "Loup-Garou",
  image: "🐺",
  camp: "loups",
  description: "Des bêtes qui rôdent dans la nuit des Andes, sous le regard de Mama Killa. Chaque nuit, les loups désignent ensemble une victime.",
  explication: [
    "Chaque nuit (rang 120), les loups ouvrent les yeux ensemble et se mettent d'accord sur une victime.",
    "L'oracle clique sur la victime : elle reçoit une morsure, qui ne la tue qu'à l'aube.",
    "D'ici là, d'autres cartes peuvent changer son sort : le Salvateur bloque la morsure, la Sorcière peut la soigner, l'Ancien et le Beau Parleur y survivent une fois, le Fêtard qui fait la fête est introuvable.",
    "Les cartes qui « rejoignent » les loups (Loup voyante, Loup vampire, Fou…) se réveillent en même temps qu'eux et assistent au choix. Les cartes hybrides passées chez les loups (Rat-garou, Faux Parleur, Prêtre impur, Alux) suivent l'option « Hybrides » de la préparation.",
    "Si tous les loups qui votent sont enchantés, assommés, blessés (Paysan) ou horrifiés (Aberration), la meute ne mange personne cette nuit. Le Fou réveillé seul ne choisit pas de victime : son vote ne compte pas.",
    "Les loups gagnent dès qu'ils sont au moins aussi nombreux que les autres joueurs vivants."
  ],
  priorite: 120,
  appelNuit: true,

  decision: (partie) => {
    // Blessés par le Paysan qu'ils ont dévoré : ils se réveillent, mais ne chassent pas.
    // POURQUOI ici et pas avec "enchante" : seule la chasse est bloquée, pas les autres cartes
    // de ceux qui votent avec les loups (Loup savant, Loup succube).
    // Seuls comptent ceux qui votent (votantsDeLaMeute) : le Fou ou un hybride sans voix ne chasse pas seul.
    const meute = partie.votantsDeLaMeute();
    const tousBlesses = meute.every(j => partie.aTag(j, "blesse"));
    if (tousBlesses) {
      return { message: "Les loups se réveillent, blessés par le paysan : ils ne chassent pas cette nuit.", choix: [] };
    }
    // Horrifiés par l'Aberration : même règle (tous les porteurs), mais pour toujours.
    const tousHorrifies = meute.every(j => partie.aTag(j, "horrifie"));
    if (tousHorrifies) {
      return { message: "Les loups se réveillent, horrifiés par l'aberration : ils ne peuvent plus manger.", choix: [] };
    }
    // Option « Hybrides » éveillés : ils se réveillent avec la meute, mais leur avis ne compte pas.
    const sansVoix = partie.hybridesSansVoix().map(j => j.nom);
    const pluriel = sansVoix.length > 1;
    const rappel = sansVoix.length
      ? ` ${sansVoix.join(", ")} se réveille${pluriel ? "nt" : ""} avec la meute mais ne vote${pluriel ? "nt" : ""} pas : ne comptez pas ${pluriel ? "leur" : "son"} avis.`
      : "";
    return {
      message: `Les loups se réveillent et choisissent une victime.${rappel}`,
      choix: [{ id: "devorer", label: "Dévorer", cible: "un_joueur" }]
    };
  },

  agir: (choix) => ({
    donner: [{ tag: "mordu", a: choix.cibles[0] }]
  })
};

export default loup;
