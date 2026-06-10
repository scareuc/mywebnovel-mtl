import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { getChapter } from "@/lib/novels.functions";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Coffee, Heart } from "lucide-react";
import type { Pair } from "@/lib/sentence-split";

type ViewMode = "translated" | "original" | "both";

const qo = (novelId: string, number: number) =>
  queryOptions({
    queryKey: ["chapter", novelId, number],
    queryFn: () => getChapter({ data: { novelId, number } }),
  });

export const Route = createFileRoute("/novels/$novelId/$chapter")({
  loader: async ({ context, params }) => {
    const num = Number(params.chapter);
    if (!Number.isFinite(num)) throw notFound();
    const data = await context.queryClient.ensureQueryData(qo(params.novelId, num));
    if (!data.chapter) throw notFound();
    return data;
  },
  head: ({ loaderData }) => ({
    meta: loaderData?.chapter
      ? [
          {
            title: `${loaderData.novel?.title ?? "Chapter"} — Ch. ${loaderData.chapter.number}: ${loaderData.chapter.title}`,
          },
          { name: "description", content: loaderData.chapter.translated_text.slice(0, 160) },
        ]
      : [{ title: "Chapter" }],
  }),
  notFoundComponent: () => (
    <div className="min-h-screen"><SiteHeader /><div className="mx-auto max-w-3xl px-4 py-24 text-center"><h1 className="font-serif text-3xl">Chapter not found</h1></div></div>
  ),
  errorComponent: ({ error }) => (
    <div className="min-h-screen"><SiteHeader /><div className="mx-auto max-w-3xl px-4 py-12"><p className="text-destructive">{error.message}</p></div></div>
  ),
  component: ChapterReader,
});

function ChapterReader() {
  const { novelId, chapter: chapterParam } = Route.useParams();
  const num = Number(chapterParam);
  const { data } = useSuspenseQuery(qo(novelId, num));
  const { novel, chapter, prev, next } = data;
  const [view, setView] = useState<ViewMode>("translated");
  const [fontScale, setFontScale] = useState(1);

  useEffect(() => {
    const stored = typeof window !== "undefined" ? localStorage.getItem("reader.view") : null;
    if (stored === "translated" || stored === "original" || stored === "both") setView(stored);
  }, []);
  useEffect(() => {
    if (typeof window !== "undefined") localStorage.setItem("reader.view", view);
  }, [view]);

  if (!chapter || !novel) return null;
  const pairs = (chapter.pairs as Pair[]) ?? [];
  const kofi = novel.kofi_url ?? null;
  const patreon = novel.patreon_url ?? null;

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-3xl px-4 py-8">
        <Link to="/novels/$novelId" params={{ novelId }} className="text-sm text-ink-soft hover:text-foreground">
          ← {novel.title}
        </Link>
        <h1 className="mt-2 font-serif text-3xl">
          <span className="text-ink-soft">#{chapter.number}</span> {chapter.title}
        </h1>

        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-3">
          <ToggleGroup
            type="single"
            value={view}
            onValueChange={(v) => v && setView(v as ViewMode)}
            className="border border-border rounded-md"
          >
            <ToggleGroupItem value="translated" className="px-3 text-xs">Translated</ToggleGroupItem>
            <ToggleGroupItem value="original" className="px-3 text-xs">Original</ToggleGroupItem>
            <ToggleGroupItem value="both" className="px-3 text-xs">Both</ToggleGroupItem>
          </ToggleGroup>
          <div className="flex items-center gap-1 text-xs text-ink-soft">
            <Button variant="outline" size="sm" onClick={() => setFontScale((s) => Math.max(0.8, s - 0.1))}>A−</Button>
            <Button variant="outline" size="sm" onClick={() => setFontScale((s) => Math.min(1.6, s + 0.1))}>A+</Button>
          </div>
          <div className="ml-auto flex gap-2">
            {kofi && (
              <Button asChild variant="ghost" size="sm">
                <a href={kofi} target="_blank" rel="noreferrer noopener"><Coffee className="mr-1 h-4 w-4" />Ko-fi</a>
              </Button>
            )}
            {patreon && (
              <Button asChild variant="ghost" size="sm">
                <a href={patreon} target="_blank" rel="noreferrer noopener"><Heart className="mr-1 h-4 w-4" />Patreon</a>
              </Button>
            )}
          </div>
        </div>

        <article
          className="prose-reader mt-8"
          style={{ fontSize: `${1.125 * fontScale}rem` }}
        >
          {view === "both" ? (
            <div className="space-y-6">
              {pairs.map((p, i) => (
                <div key={i} className="grid grid-cols-1 gap-2 md:grid-cols-2 md:gap-6">
                  <p className="text-ink-soft" lang={novel.source_language}>{p.original}</p>
                  <p>{p.translated}</p>
                </div>
              ))}
            </div>
          ) : view === "original" ? (
            <div className="space-y-5" lang={novel.source_language}>
              {pairs.map((p, i) => (
                <p key={i}>{p.original}</p>
              ))}
            </div>
          ) : (
            <div className="space-y-5">
              {pairs.map((p, i) => (
                <p key={i}>{p.translated}</p>
              ))}
            </div>
          )}
        </article>

        <nav className="mt-12 flex items-center justify-between border-t border-border pt-6">
          {prev ? (
            <Button asChild variant="outline">
              <Link to="/novels/$novelId/$chapter" params={{ novelId, chapter: String(prev) }}>
                <ChevronLeft className="mr-1 h-4 w-4" /> Previous
              </Link>
            </Button>
          ) : <span />}
          {next ? (
            <Button asChild>
              <Link to="/novels/$novelId/$chapter" params={{ novelId, chapter: String(next) }}>
                Next <ChevronRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          ) : <span />}
        </nav>
      </div>
    </div>
  );
}
