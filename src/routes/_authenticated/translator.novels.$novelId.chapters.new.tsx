import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { createChapter } from "@/lib/chapters.functions";
import { aiTranslateChapter } from "@/lib/ai-translate.functions";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useState } from "react";
import { toast } from "sonner";
import { splitSentences, type Pair } from "@/lib/sentence-split";

export const Route = createFileRoute("/_authenticated/translator/novels/$novelId/chapters/new")({
  head: () => ({ meta: [{ title: "New chapter — Bilingua" }] }),
  component: NewChapter,
});

function NewChapter() {
  const { novelId } = Route.useParams();
  const navigate = useNavigate();
  const create = useServerFn(createChapter);
  const aiTranslate = useServerFn(aiTranslateChapter);

  const [number, setNumber] = useState(1);
  const [title, setTitle] = useState("");
  const [original, setOriginal] = useState("");
  const [translated, setTranslated] = useState("");
  const [pairs, setPairs] = useState<Pair[]>([]);
  const [busy, setBusy] = useState(false);
  const [language, setLanguage] = useState("Chinese");

  const buildManual = () => {
    const o = splitSentences(original);
    const t = splitSentences(translated);
    const len = Math.max(o.length, t.length);
    const next: Pair[] = [];
    for (let i = 0; i < len; i++) next.push({ original: o[i] ?? "", translated: t[i] ?? "" });
    setPairs(next);
  };

  const runAi = async () => {
    if (!original.trim()) return toast.error("Paste original text first");
    setBusy(true);
    try {
      const res = await aiTranslate({ data: { text: original, sourceLanguage: language } });
      setPairs(res.pairs);
      toast.success(`Translated ${res.pairs.length} sentences.`);
    } catch (e: any) {
      toast.error(e.message ?? "AI translation failed");
    } finally {
      setBusy(false);
    }
  };

  const save = async (publish: boolean) => {
    if (pairs.length === 0) return toast.error("Build or generate pairs first.");
    setBusy(true);
    try {
      await create({
        data: {
          novel_id: novelId,
          number,
          title: title || `Chapter ${number}`,
          pairs,
          published: publish,
        },
      });
      toast.success(publish ? "Chapter published." : "Draft saved.");
      navigate({ to: "/translator/novels/$novelId", params: { novelId } });
    } catch (e: any) {
      toast.error(e.message ?? "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="font-serif text-3xl">New chapter</h1>
        <div className="mt-6 grid grid-cols-1 gap-3 rounded-lg border border-border bg-card p-5 md:grid-cols-[120px,1fr]">
          <div><Label>Number</Label><Input type="number" min={1} value={number} onChange={(e) => setNumber(Number(e.target.value))} /></div>
          <div><Label>Title</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        </div>

        <Tabs defaultValue="ai" className="mt-6">
          <TabsList>
            <TabsTrigger value="ai">AI translate</TabsTrigger>
            <TabsTrigger value="manual">Manual</TabsTrigger>
          </TabsList>
          <TabsContent value="ai" className="space-y-3 pt-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr,200px]">
              <div>
                <Label>Original text</Label>
                <Textarea rows={10} value={original} onChange={(e) => setOriginal(e.target.value)} />
              </div>
              <div>
                <Label>Source language</Label>
                <Input value={language} onChange={(e) => setLanguage(e.target.value)} placeholder="Chinese" />
                <Button onClick={runAi} disabled={busy} className="mt-3 w-full">{busy ? "Translating…" : "Translate with AI"}</Button>
              </div>
            </div>
          </TabsContent>
          <TabsContent value="manual" className="space-y-3 pt-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <Label>Original</Label>
                <Textarea rows={10} value={original} onChange={(e) => setOriginal(e.target.value)} />
              </div>
              <div>
                <Label>Translated</Label>
                <Textarea rows={10} value={translated} onChange={(e) => setTranslated(e.target.value)} />
              </div>
            </div>
            <Button onClick={buildManual} variant="outline">Build pairs</Button>
          </TabsContent>
        </Tabs>

        {pairs.length > 0 && (
          <div className="mt-8">
            <h2 className="font-serif text-xl">Aligned pairs ({pairs.length})</h2>
            <p className="text-sm text-ink-soft">Edit either column. Empty rows are okay.</p>
            <div className="mt-3 space-y-2">
              {pairs.map((p, i) => (
                <div key={i} className="grid grid-cols-1 gap-2 rounded border border-border bg-card p-2 md:grid-cols-2">
                  <Textarea
                    rows={2}
                    value={p.original}
                    onChange={(e) => {
                      const next = pairs.slice();
                      next[i] = { ...next[i], original: e.target.value };
                      setPairs(next);
                    }}
                  />
                  <Textarea
                    rows={2}
                    value={p.translated}
                    onChange={(e) => {
                      const next = pairs.slice();
                      next[i] = { ...next[i], translated: e.target.value };
                      setPairs(next);
                    }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <Button onClick={() => save(true)} disabled={busy}>Publish</Button>
              <Button onClick={() => save(false)} variant="outline" disabled={busy}>Save as draft</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
