import { notFound } from "@/server/errors";
import { route } from "@/server/http";
import { getProduct, recommend } from "@/server/services/catalogue";

export const GET = route({ limit: [240, 60] }, async ({ params }) => {
  const p = await getProduct(params.slug);
  if (!p) throw notFound("That piece");
  const { row, rates: _rates, ...card } = p;
  return {
    ...card, description: row.description, certification: row.certification, careNotes: row.careNotes, makingLabel: row.makingLabel,
    images: row.images.map(({ url, alt }) => ({ url, alt })), attributes: row.attributes.map(({ name, value }) => ({ name, value })), stones: row.gemstones.map(({ type, details }) => ({ type, details })),
    recommended: await recommend(card),
  };
});
