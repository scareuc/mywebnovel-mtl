import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { applyAsTranslator, myApplications } from "@/lib/applications.functions";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/translator/apply")({
  head: () => ({ meta: [{ title: "Apply as translator — Bilingua" }] }),
  component: Page,
});

function Page() {
  const apply = useServerFn(applyAsTranslator);
  const mine = useServerFn(myApplications);
  const { data, refetch } = useQuery({ queryKey: ["my-apps"], queryFn: () => mine() });
  const [message, setMessage] = useState("");
  const [sample, setSample] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      await apply({ data: { message, sample_url: sample || null } });
      toast.success("Application submitted.");
      setMessage("");
      setSample("");
      refetch();
    } catch (e: any) {
      toast.error(e.message ?? "Failed to submit");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-2xl px-4 py-10">
        <h1 className="font-serif text-3xl">Apply as a translator</h1>
        <p className="mt-2 text-ink-soft">
          Tell us what you'd like to translate and link to a sample if you have one. An admin reviews applications.
        </p>
        <div className="mt-6 space-y-4 rounded-lg border border-border bg-card p-5">
          <div>
            <Label>Why you'd like to translate (min 20 chars)</Label>
            <Textarea rows={5} value={message} onChange={(e) => setMessage(e.target.value)} />
          </div>
          <div>
            <Label>Sample URL (optional)</Label>
            <Input value={sample} onChange={(e) => setSample(e.target.value)} placeholder="https://…" />
          </div>
          <Button onClick={submit} disabled={busy || message.length < 20}>Submit application</Button>
        </div>

        <h2 className="mt-10 font-serif text-xl">Your applications</h2>
        <ul className="mt-3 space-y-2">
          {(data?.applications ?? []).map((a) => (
            <li key={a.id} className="rounded border border-border bg-card p-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-ink-soft">{new Date(a.created_at).toLocaleString()}</span>
                <Badge variant={a.status === "approved" ? "default" : a.status === "rejected" ? "destructive" : "secondary"}>
                  {a.status}
                </Badge>
              </div>
              <p className="mt-2 whitespace-pre-line">{a.message}</p>
            </li>
          ))}
          {(data?.applications ?? []).length === 0 && (
            <li className="text-sm text-ink-soft">No applications yet.</li>
          )}
        </ul>
      </div>
    </div>
  );
}
