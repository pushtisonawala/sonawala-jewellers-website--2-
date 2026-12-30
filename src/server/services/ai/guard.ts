/** Rupee amounts in a text, in paise. Understands ₹1,42,000, ₹1.5 lakh and ₹50k. */
export function rupeeAmounts(text: string) {
  return [...text.matchAll(/(?:₹|rs\.?\s?|inr\s?)\s*([\d,]+(?:\.\d+)?)\s*(lakhs?|lacs?|l\b|k\b)?/gi)].map((m) => {
    const unit = (m[2] ?? "").toLowerCase();
    return Math.round(Number(m[1].replace(/,/g, "")) * (unit.startsWith("l") ? 100_000 : unit === "k" ? 1000 : 1) * 100);
  });
}

/**
 * True when every rupee figure in a reply came from the catalogue, today's rates or the
 * customer. Sums and differences of the pieces on show are allowed too.
 */
export function pricesAreGrounded(reply: string, known: Iterable<number>, shown: number[]) {
  const ok = new Set(known);
  for (const a of shown) for (const b of shown) if (a !== b) { ok.add(a + b); ok.add(Math.abs(a - b)); }
  if (shown.length > 2) ok.add(shown.reduce((x, y) => x + y, 0));
  return rupeeAmounts(reply).every((n) => ok.has(n));
}
