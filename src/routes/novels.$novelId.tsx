import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { getNovel } from "@/lib/novels.functions";
import { SiteHeader } from "@/components/SiteHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Coffee, Heart } from "lucide-react";

const qo = (id: string) =>
  queryOptions({ queryKey: ["novel", id], queryFn: () => getNovel({ data: { id } }) });

export const Route = createFileRoute("/novels/$novelId")({
  loader: async ({ context, params }) => {
    const data = await context.queryClient.ensureQueryData(qo(params.novelId));
    if (!data.novel) throw notFound();
    return data;
  },
  head: ({ loaderData }) => ({
    meta: loaderData?.novel
      ? [
          { title: `${loaderData.novel.title} — Bilingua` },
          { name: "description", content: (loaderData.novel.synopsis ?? "Read on Bilingua.").slice(0, 160) },
          { property: "og:title", content: loaderData.novel.title },
          { property: "og:description", content: (loaderData.novel.synopsis ?? "").slice(0, 160) },
          ...(loaderData.novel.cover_path ? [{ property: "og:image", content: loaderData.novel.cover_path }] : []),
        ]
      : [{ title: "Novel — Bilingua" }],
  }),
  notFoundComponent: () => (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="font-serif text-3xl">Novel not found</h1>
        <p className="mt-2 text-ink-soft">It may have been unpublished.</p>
      </div>
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="min-h-screen"><SiteHeader /><div className="mx-auto max-w-3xl px-4 py-12"><p className="text-destructive">{error.message}</p></div></div>
  ),
  component: NovelPage,
});

function NovelPage() {
  const { novelId } = Route.useParams();
  const { data } = useSuspenseQuery(qo(novelId));
  const { novel, chapters, owner } = data;
  if (!novel) return null;

  const kofi = novel.kofi_url ?? owner?.kofi_url ?? null;
  const patreon = novel.patreon_url ?? owner?.patreon_url ?? null;

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-5xl px-4 py-10">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-[200px,1fr]">
          <div className="aspect-[2/3] overflow-hidden rounded-lg border border-border bg-muted">
            {novel.cover_path ? (
              <img src={novel.cover_path} alt={novel.title} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center p-4 text-center font-serif text-ink-soft">{novel.title}</div>
            )}
          </div>
          <div>
            <h1 className="font-serif text-3xl md:text-4xl">{novel.title}</h1>
            {novel.original_title && <p className="mt-1 font-serif text-ink-soft">{novel.original_title}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge variant="secondary">{novel.source_language}</Badge>
              <Badge variant="outline">{novel.status}</Badge>
              {(novel.tags ?? []).map((t: string) => (
                <Badge key={t} variant="outline">{t}</Badge>
              ))}
            </div>
            <p className="mt-4 whitespace-pre-line text-ink">{novel.synopsis ?? "No synopsis yet."}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              {chapters[0] && (
                <Button asChild>
                  <Link to="/novels/$novelId/$chapter" params={{ novelId, chapter: String(chapters[0].number) }}>
                    Start reading
                  </Link>
                </Button>
              )}
              {kofi && (
                <Button asChild variant="outline">
                  <a href={kofi} target="_blank" rel="noreferrer noopener">
                    <Coffee className="mr-2 h-4 w-4" /> Ko-fi
                  </a>
                </Button>
              )}
              {patreon && (
                <Button asChild variant="outline">
                  <a href={patreon} target="_blank" rel="noreferrer noopener">
                    <Heart className="mr-2 h-4 w-4" /> Patreon
                  </a>
                </Button>
              )}
            </div>
          </div>
        </div>

        <section className="mt-12">
          <h2 className="font-serif text-2xl">Chapters</h2>
          {chapters.length === 0 ? (
            <p className="mt-4 rounded-lg border border-dashed border-border p-8 text-center text-ink-soft">
              No chapters published yet.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-border rounded-lg border border-border bg-card">
              {chapters.map((c) => (
                <li key={c.id}>
                  <Link
                    to="/novels/$novelId/$chapter"
                    params={{ novelId, chapter: String(c.number) }}
                    className="flex items-center justify-between px-4 py-3 hover:bg-accent/40"
                  >
                    <span className="font-serif">
                      <span className="text-ink-soft">#{c.number}</span> &nbsp; {c.title}
                    </span>
                    <span className="text-xs text-ink-soft">{new Date(c.updated_at).toLocaleDateString()}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
