/* ============================================================================
   FICHIER : AssetImages.ts
   Rôle : Dictionnaire centralisé des assets via import.meta.glob (Vite)
   ============================================================================ */

// On demande à Vite de charger toutes les images du dossier assets/images
const imagesModules = import.meta.glob<{ default: string }>(
  "/src/assets/images/**/*.{jpg,jpeg,png,webp}",
  { eager: true },
);

export interface AssetMapping {
  label: string;
  filename: string;
}

// Fonction utilitaire pour récupérer le chemin sécurisé par Vite
export const getAssetPath = (path: string): string => {
  const module = imagesModules[path];
  return module ? module.default : path;
};

export const AssetImages: AssetMapping[] = [
  // Logo & Entrées / Divers
  { label: "Logo", filename: getAssetPath("/src/assets/images/id_0_logo.jpg") },
  {
    label: "Salade césar poulet",
    filename: getAssetPath("/src/assets/images/id_1_salade_cesar_poulet.jpeg"),
  },
  {
    label: "Velouté potiron châtaignes",
    filename: getAssetPath(
      "/src/assets/images/id_2_veloute_potiron_chataignes.jpeg",
    ),
  },
  {
    label: "Bruschetta tomates et mozzarella",
    filename: getAssetPath(
      "/src/assets/images/id_4_bruschetta_tomates_et_mozzarella.jpeg",
    ),
  },
  {
    label: "Carpaccio tomates basilic",
    filename: getAssetPath(
      "/src/assets/images/id_33_carpaccio_tomates_basilic.jpg",
    ),
  },
  {
    label: "Gaspacho",
    filename: getAssetPath("/src/assets/images/id_34_gaspacho.jpeg"),
  },

  // Plats principaux & Viandes / Poissons / Pâtes
  {
    label: "Tartare bœuf et frites",
    filename: getAssetPath(
      "/src/assets/images/id_5_tartare_boeuf_et_frites.jpeg",
    ),
  },
  {
    label: "Côte de bœuf",
    filename: getAssetPath("/src/assets/images/id_6_cote_de_boeuf.jpg"),
  },
  {
    label: "Magret de canard miel épices",
    filename: getAssetPath(
      "/src/assets/images/id_7_magret_de_canard_miel_epices.jpg",
    ),
  },
  {
    label: "Tournedos rossini",
    filename: getAssetPath("/src/assets/images/id_8_tournedos_rossini.webp"),
  },
  {
    label: "Fish and chips",
    filename: getAssetPath("/src/assets/images/id_9_fish_and_chips.jpg.jpg"),
  },
  {
    label: "Tartare de thon et mangue",
    filename: getAssetPath(
      "/src/assets/images/id_10_tartare_de_thon_et_mangue.webp",
    ),
  },
  {
    label: "Moules frites",
    filename: getAssetPath("/src/assets/images/id_11_moules_frites.jpg"),
  },
  {
    label: "Gambas rôties et piment doux",
    filename: getAssetPath(
      "/src/assets/images/id_12_gambas_roties_et_piment_doux.jpg",
    ),
  },
  {
    label: "Linguine alle vongole",
    filename: getAssetPath(
      "/src/assets/images/id_13_linguine_alle_vongole.jpg",
    ),
  },
  {
    label: "Linguine encre de seiche et crevettes",
    filename: getAssetPath(
      "/src/assets/images/id_14_linguine_encre_de_seiche_et_crevettes.webp",
    ),
  },
  {
    label: "Tagliatelle foie gras",
    filename: getAssetPath(
      "/src/assets/images/id_15_tagliatelle_foie_gras.jpg",
    ),
  },
  {
    label: "Penne all'arrabbiata",
    filename: getAssetPath("/src/assets/images/id_16_penne_all_arrabbiata.jpg"),
  },
  {
    label: "Risotto aux champignons des bois",
    filename: getAssetPath(
      "/src/assets/images/id_17_risotto_aux_champignons_des_bois.webp",
    ),
  },

  // Végétarien & Bowls
  {
    label: "Poke bowl avocat tofu",
    filename: getAssetPath(
      "/src/assets/images/id_18_poke_bowl_avocat_tofu.jpeg",
    ),
  },
  {
    label: "Burger végétarien",
    filename: getAssetPath("/src/assets/images/id_19_burger_vegetarien.jpeg"),
  },
  {
    label: "Lasagnes végétariennes",
    filename: getAssetPath(
      "/src/assets/images/id_20_lasagnes_vegetariennes.jpeg",
    ),
  },
  {
    label: "Wok légumes",
    filename: getAssetPath("/src/assets/images/id_35_wok_legumes.jpeg"),
  },
  {
    label: "Tian",
    filename: getAssetPath("/src/assets/images/id_36_tian.jpeg"),
  },

  // Desserts
  {
    label: "Fondant au chocolat",
    filename: getAssetPath("/src/assets/images/id_22_fondant.jpeg"),
  },
  {
    label: "Tarte au citron",
    filename: getAssetPath("/src/assets/images/id_23_tarte_citron.jpeg"),
  },
  {
    label: "Café gourmand",
    filename: getAssetPath("/src/assets/images/id_24_cafe_gourmand.jpg"),
  },

  // Boissons
  {
    label: "Liptonic",
    filename: getAssetPath("/src/assets/images/id_25_liptonic.webp"),
  },
  {
    label: "Ice Tea pêche",
    filename: getAssetPath("/src/assets/images/id_26_ice_tea_peche.jpg"),
  },
  {
    label: "Jus d'orange",
    filename: getAssetPath("/src/assets/images/id_27_jus_d_orange.jpeg"),
  },
  {
    label: "Nectar d'abricot",
    filename: getAssetPath("/src/assets/images/id_28_nectar_abricot.jpeg"),
  },
  {
    label: "Bière locale",
    filename: getAssetPath("/src/assets/images/id_29_bierre_locale.jpeg"),
  },
  {
    label: "Verre de vin rouge",
    filename: getAssetPath("/src/assets/images/id_30_verre_vin_rouge.jpeg"),
  },
  {
    label: "Verre de vin blanc (Chardonnay)",
    filename: getAssetPath(
      "/src/assets/images/id_31_verre_vin_blanc_chardonnay.jpg",
    ),
  },
  {
    label: "Eau plate St George",
    filename: getAssetPath("/src/assets/images/id_32_eau_plate_st_george.webp"),
  },
];

export default AssetImages;
