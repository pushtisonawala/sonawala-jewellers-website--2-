/** Homepage tiles and menu links. "From" prices are read from the live catalogue. */
export const HOME_TILES = [
  { title: "Earrings", category: "earrings", image: "/images/studio_jhumka.webp" },
  { title: "Rings", category: "rings", image: "/images/studio_ring.webp" },
  { title: "Necklaces", category: "necklaces", image: "/images/studio_haar.webp" },
  { title: "Bangles", category: "bangles", image: "/images/studio_bangles.webp" },
  { title: "Pendants", category: "pendants", image: "/images/studio_pendant.webp" },
  { title: "Silver", craft: "925-silver", image: "/images/studio_payal.webp" },
] as const;
export const METAL_TILES = [
  { title: "22K gold", craft: "22k-gold", image: "/images/cut_bangles.webp", tone: "bg-primary text-white" },
  { title: "Kundan", craft: "kundan-polki", image: "/images/cut_jhumka.webp", tone: "bg-gulabi text-white" },
  { title: "Diamond", craft: "diamond-studio", image: "/images/cut_pendant.webp", tone: "bg-white text-ink" },
  { title: "925 silver", craft: "925-silver", image: "/images/cut_payal.webp", tone: "bg-[#24505A] text-white" },
] as const;
/** Pictures for the category pages' banners. */
export const CATEGORY_ART = [
  { category: "earrings", image: "/images/cut_jhumka.webp", tone: "bg-gulabi text-white" }, { category: "rings", image: "/images/cut_ring.webp", tone: "bg-gulabi-soft text-ink" },
  { category: "necklaces", image: "/images/cut_haar.webp", tone: "bg-primary text-white" }, { category: "bangles", image: "/images/cut_bangles.webp", tone: "bg-gulabi text-white" },
  { category: "pendants", image: "/images/cut_pendant.webp", tone: "bg-gulabi-soft text-ink" }, { category: "anklets", image: "/images/cut_payal.webp", tone: "bg-[#24505A] text-white" },
] as const;
export const tileHref = (t: { craft?: string; category?: string }) => `/collections?${new URLSearchParams(Object.entries({ craft: t.craft, category: t.category }).filter((e): e is [string, string] => Boolean(e[1])))}`;
