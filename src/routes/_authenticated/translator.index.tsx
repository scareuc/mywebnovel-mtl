import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { listMyNovels } from "@/lib/novels.functions";
import { myRoles } from "@/lib/applications.functions";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/translator/")({
  head: () => ({ meta: [{ title: "Translator dashboard — Bilingua" }] }),
  component: Dash,
});

function Dash() {
  const list = useServerFn(listMyNovels);
  const roles = useServerFn(myRoles);
  const r = useQuery({ queryKey: ["my-roles"], queryFn: () => roles() });
  const { data, isLoading } = useQuery({ queryKey: ["my-novels"], queryFn: () => list() });
  const approved = (r.data?.roles ?? []).some((x) => x === "translator" || x === "admin");

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-5xl px-4 py-10">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="font-serif text-3xl">Translator dashboard</h1>
            <p className="mt-1 text-ink-soft">Manage your novels and chapters.</p>
          </div>
          {approved && (
            <Button asChild>
              <Link to="/translator/novels/new">New novel</Link>
            </Button>
          )}
        </div>

        {!approved && (
          <div className="mt-8 rounded-lg border border-dashed border-border bg-card p-6">
            <p>You're not yet an approved translator.</p>
            <Button asChild className="mt-3" size="sm">
              <Link to="/translator/apply">Apply now</Link>
            </Button>
          </div>
        )}

        {approved && (
          <div className="mt-8">
            {isLoading ? (
              <p className="text-ink-soft">Loading…</p>
            ) : (data?.novels ?? []).length === 0 ? (
              <p className="rounded-lg border border-dashed border-border p-8 text-center text-ink-soft">
                No novels yet. Create your first one.
              </p>
            ) : (
              <ul className="divide-y divide-border rounded-lg border border-border bg-card">
                {data!.novels.map((n) => (
                  <li key={n.id} className="flex items-center justify-between px-4 py-3">
                    <div>
                      <p className="font-serif">{n.title}</p>
                      <p className="text-xs text-ink-soft">{n.source_language} · {n.status}</p>
                    </div>
                    <Button asChild variant="outline" size="sm">
                      <Link to="/translator/novels/$novelId" params={{ novelId: n.id }}>Manage</Link>
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
