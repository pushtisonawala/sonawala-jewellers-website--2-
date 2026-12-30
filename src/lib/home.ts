/** The arched tiles. "From" prices are read from the live catalogue. */
export const HOME_TILES = [
  { title: "22K Gold Rings", short: "22K Gold", craft: "22k-gold", category: "rings", image: "/images/cat_gold_rings.webp", mobile: true },
  { title: "Kundan Jhumkas", short: "Kundan", craft: "kundan-polki", category: "earrings", image: "/images/cat_kundan_earrings.webp", mobile: true },
  { title: "Diamond Pendants", short: "Diamond", craft: "diamond-studio", category: "pendants", image: "/images/cat_diamond_pendant.webp", mobile: false },
  { title: "925 Silver", short: "925 Silver", craft: "925-silver", category: undefined, image: "/images/cat_silver.webp", mobile: true },
  { title: "Bridal Bangles", short: "Bangles", craft: undefined, category: "bangles", image: "/images/cat_bridal_bangles.webp", mobile: false },
] as const;
export const tileHref = (t: { craft?: string; category?: string }) => `/collections?${new URLSearchParams(Object.entries({ craft: t.craft, category: t.category }).filter((e): e is [string, string] => Boolean(e[1])))}`;
