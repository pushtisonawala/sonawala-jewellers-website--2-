import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/page-shell";
import { getContent } from "@/server/services/content";
import { pageBySlug } from "@/lib/content";

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  return { title: pageBySlug((await params).slug)?.title };
}
export default async function Info({ params }: P) {
  const block = pageBySlug((await params).slug);
  if (!block) notFound();
  const c = await getContent(block.key);
  return (
    <PageShell site>
      <article className="mx-auto max-w-2xl py-4 lg:py-8">
        <h1 className="mb-6 font-serif text-display-sm lg:text-display-lg">{c.title}</h1>
        <div className="flex flex-col gap-4 text-body-lg text-muted">{c.body.split(/\n\s*\n/).map((p, i) => <p key={i} className="whitespace-pre-line text-pretty">{p}</p>)}</div>
      </article>
    </PageShell>
  );
}
