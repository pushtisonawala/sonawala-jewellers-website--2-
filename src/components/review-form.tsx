"use client";
import { ApiForm } from "./api-form";
import { area, field, Field } from "./ui";

export const ReviewForm = ({ slug }: { slug: string }) => (
  <ApiForm url={`/api/products/${slug}/reviews`} submit="Submit Review" done="Thank you. Your review will appear once our team has read it." numbers={["rating"]} reset className="rounded-lg border border-line bg-bright p-4">
    <h3 className="text-title-md">Review this piece</h3>
    <Field label="Rating"><select name="rating" defaultValue="5" className={field}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} out of 5</option>)}</select></Field>
    <Field label="Your review"><textarea name="body" rows={4} required className={area} /></Field>
  </ApiForm>
);
