import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { listNovels } from "@/lib/novels.functions";
import { SiteHeader } from "@/components/SiteHeader";
import { useState, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

const qo = queryOptions({ queryKey: ["novels", "all"], queryFn: () => listNovels() });

export const Route = createFileRoute("/novels/")({
  head: () => ({
    meta: [
      { title: "Browse novels — Bilingua" },
      { name: "description", content: "Browse the bilingual webnovel catalog." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(qo),
  component: Browse,
});

function Browse() {
  const { data } = useSuspenseQuery(qo);
  const [q, setQ] = useState("");
  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return data.novels;
    return data.novels.filter(
      (n) =>
        n.title.toLowerCase().includes(t) ||
        (n.original_title ?? "").toLowerCase().includes(t) ||
        n.tags.some((tag) => tag.toLowerCase().includes(t))
    );
  }, [q, data.novels]);

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="font-serif text-3xl">Browse novels</h1>
        <p className="mt-2 text-ink-soft">{data.novels.length} novel{data.novels.length === 1 ? "" : "s"} in the library.</p>
        <div className="mt-6 max-w-md">
          <Input placeholder="Search by title, original title, or tag" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {filtered.length === 0 ? (
          <p className="mt-10 rounded-lg border border-dashed border-border p-10 text-center text-ink-soft">
            No novels match your search.
          </p>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {filtered.map((n) => (
              <Link
                key={n.id}
                to="/novels/$novelId"
                params={{ novelId: n.id }}
                className="flex gap-4 rounded-lg border border-border bg-card p-4 transition hover:border-primary/40"
              >
                <div className="aspect-[2/3] w-24 shrink-0 overflow-hidden rounded border border-border bg-muted">
                  {n.cover_path ? (
                    <img src={n.cover_path} alt={n.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center p-2 text-center font-serif text-xs text-ink-soft">
                      {n.title}
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="font-serif text-lg">{n.title}</h2>
                  {n.original_title && <p className="text-sm text-ink-soft">{n.original_title}</p>}
                  <p className="mt-2 line-clamp-3 text-sm text-ink-soft">{n.synopsis ?? "—"}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{n.source_language}</Badge>
                    <Badge variant="outline">{n.status}</Badge>
                    {n.tags.slice(0, 3).map((t) => (
                      <Badge key={t} variant="outline">{t}</Badge>
                    ))}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
