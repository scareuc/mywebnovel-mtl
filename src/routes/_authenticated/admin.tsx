import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { adminListApplications, adminReviewApplication } from "@/lib/applications.functions";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Admin — Bilingua" }] }),
  component: Admin,
});

function Admin() {
  const list = useServerFn(adminListApplications);
  const review = useServerFn(adminReviewApplication);
  const { data, refetch, isLoading, error } = useQuery({
    queryKey: ["admin-apps"],
    queryFn: () => list(),
    retry: false,
  });

  const act = async (id: string, approve: boolean) => {
    try {
      await review({ data: { id, approve } });
      toast.success(approve ? "Approved" : "Rejected");
      refetch();
    } catch (e: any) {
      toast.error(e.message ?? "Failed");
    }
  };

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="font-serif text-3xl">Translator applications</h1>
        {error && <p className="mt-3 text-destructive">{(error as Error).message}</p>}
        {isLoading ? (
          <p className="mt-6 text-ink-soft">Loading…</p>
        ) : (
          <ul className="mt-6 space-y-3">
            {(data?.applications ?? []).map((a) => (
              <li key={a.id} className="rounded-lg border border-border bg-card p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-serif">{a.display_name}</p>
                    <p className="text-xs text-ink-soft">{new Date(a.created_at).toLocaleString()}</p>
                  </div>
                  <Badge variant={a.status === "approved" ? "default" : a.status === "rejected" ? "destructive" : "secondary"}>
                    {a.status}
                  </Badge>
                </div>
                <p className="mt-3 whitespace-pre-line text-sm">{a.message}</p>
                {a.sample_url && (
                  <a href={a.sample_url} target="_blank" rel="noreferrer noopener" className="mt-2 inline-block text-sm text-primary hover:underline">
                    Sample ↗
                  </a>
                )}
                {a.status === "pending" && (
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" onClick={() => act(a.id, true)}>Approve</Button>
                    <Button size="sm" variant="outline" onClick={() => act(a.id, false)}>Reject</Button>
                  </div>
                )}
              </li>
            ))}
            {(data?.applications ?? []).length === 0 && !error && (
              <li className="text-sm text-ink-soft">No applications.</li>
            )}
          </ul>
        )}
        <p className="mt-8 text-xs text-ink-soft">
          To grant yourself admin, add a row to the user_roles table for your user with role = 'admin'.
        </p>
      </div>
    </div>
  );
}
