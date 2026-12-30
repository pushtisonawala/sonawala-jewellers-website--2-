/** Homepage tiles and menu links. "From" prices are read from the live catalogue. */
export const HOME_TILES = [
  { title: "Earrings", category: "earrings", image: "/images/studio_jhumka.webp" },
  { title: "Rings", category: "rings", image: "/images/studio_ring.webp" },
  { title: "Necklaces", category: "necklaces", image: "/images/studio_haar.webp" },
  { title: "Bangles", category: "bangles", image: "/images/studio_bangles.webp" },
  { title: "Pendants", category: "pendants", image: "/images/studio_pendant.webp" },
  { title: "Silver", craft: "925-silver", image: "/images/studio_payal.webp" },
] as const;
export const tileHref = (t: { craft?: string; category?: string }) => `/collections?${new URLSearchParams(Object.entries({ craft: t.craft, category: t.category }).filter((e): e is [string, string] => Boolean(e[1])))}`;
