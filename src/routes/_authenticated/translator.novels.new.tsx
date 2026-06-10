import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { createNovel } from "@/lib/novels.functions";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/translator/novels/new")({
  head: () => ({ meta: [{ title: "New novel — Bilingua" }] }),
  component: NewNovel,
});

function NewNovel() {
  const create = useServerFn(createNovel);
  const navigate = useNavigate();
  const [f, setF] = useState({
    title: "",
    original_title: "",
    source_language: "zh",
    synopsis: "",
    cover_path: "",
    tags: "",
    kofi_url: "",
    patreon_url: "",
  });
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      const res = await create({
        data: {
          title: f.title,
          original_title: f.original_title || null,
          source_language: f.source_language,
          synopsis: f.synopsis || null,
          cover_path: f.cover_path || null,
          tags: f.tags.split(",").map((t) => t.trim()).filter(Boolean),
          kofi_url: f.kofi_url || null,
          patreon_url: f.patreon_url || null,
          status: "ongoing",
        },
      });
      toast.success("Novel created.");
      navigate({ to: "/translator/novels/$novelId", params: { novelId: res.novel.id } });
    } catch (e: any) {
      toast.error(e.message ?? "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-2xl px-4 py-10">
        <h1 className="font-serif text-3xl">New novel</h1>
        <div className="mt-6 space-y-3 rounded-lg border border-border bg-card p-5">
          <Field label="Title"><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
          <Field label="Original title"><Input value={f.original_title} onChange={(e) => setF({ ...f, original_title: e.target.value })} /></Field>
          <Field label="Source language code (e.g. zh, ja, ko)"><Input value={f.source_language} onChange={(e) => setF({ ...f, source_language: e.target.value })} /></Field>
          <Field label="Synopsis"><Textarea rows={5} value={f.synopsis} onChange={(e) => setF({ ...f, synopsis: e.target.value })} /></Field>
          <Field label="Cover image URL"><Input value={f.cover_path} onChange={(e) => setF({ ...f, cover_path: e.target.value })} placeholder="https://…" /></Field>
          <Field label="Tags (comma separated)"><Input value={f.tags} onChange={(e) => setF({ ...f, tags: e.target.value })} placeholder="xianxia, cultivation" /></Field>
          <Field label="Ko-fi URL"><Input value={f.kofi_url} onChange={(e) => setF({ ...f, kofi_url: e.target.value })} placeholder="https://ko-fi.com/…" /></Field>
          <Field label="Patreon URL"><Input value={f.patreon_url} onChange={(e) => setF({ ...f, patreon_url: e.target.value })} placeholder="https://patreon.com/…" /></Field>
          <Button onClick={submit} disabled={busy || !f.title}>Create</Button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Label>{label}</Label>
      {children}
    </div>
  );
}
