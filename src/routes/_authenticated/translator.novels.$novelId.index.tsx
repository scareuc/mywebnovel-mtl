import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { listMyNovelChapters, deleteChapter } from "@/lib/chapters.functions";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/translator/novels/$novelId/")({
  head: () => ({ meta: [{ title: "Manage novel — Bilingua" }] }),
  component: Manage,
});

function Manage() {
  const { novelId } = Route.useParams();
  const list = useServerFn(listMyNovelChapters);
  const del = useServerFn(deleteChapter);
  const { data, refetch, isLoading } = useQuery({
    queryKey: ["my-novel-chapters", novelId],
    queryFn: () => list({ data: { novelId } }),
  });

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className="flex items-end justify-between">
          <div>
            <Link to="/translator" className="text-sm text-ink-soft hover:text-foreground">← Dashboard</Link>
            <h1 className="font-serif text-3xl">Chapters</h1>
          </div>
          <Button asChild>
            <Link to="/translator/novels/$novelId/chapters/new" params={{ novelId }}>New chapter</Link>
          </Button>
        </div>

        <div className="mt-6">
          {isLoading ? (
            <p className="text-ink-soft">Loading…</p>
          ) : (data?.chapters ?? []).length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-8 text-center text-ink-soft">
              No chapters yet.
            </p>
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border bg-card">
              {data!.chapters.map((c) => (
                <li key={c.id} className="flex items-center justify-between px-4 py-3">
                  <div className="font-serif">
                    <span className="text-ink-soft">#{c.number}</span> {c.title}
                    {!c.published && <span className="ml-2 text-xs text-destructive">(draft)</span>}
                  </div>
                  <div className="flex gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link to="/novels/$novelId/$chapter" params={{ novelId, chapter: String(c.number) }}>Preview</Link>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={async () => {
                        if (!confirm("Delete this chapter?")) return;
                        await del({ data: { id: c.id } });
                        toast.success("Deleted");
                        refetch();
                      }}
                    >Delete</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
