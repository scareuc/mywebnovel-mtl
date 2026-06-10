import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type NovelSummary = {
  id: string;
  title: string;
  original_title: string | null;
  source_language: string;
  synopsis: string | null;
  cover_path: string | null;
  status: string;
  tags: string[];
  updated_at: string;
  owner_id: string;
  kofi_url: string | null;
  patreon_url: string | null;
};

export const listNovels = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ novels: NovelSummary[] }> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("novels")
      .select(
        "id,title,original_title,source_language,synopsis,cover_path,status,tags,updated_at,owner_id,kofi_url,patreon_url"
      )
      .eq("published", true)
      .order("updated_at", { ascending: false })
      .limit(60);
    if (error) throw error;
    return { novels: (data ?? []) as NovelSummary[] };
  }
);

export const getNovel = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: novel, error } = await supabaseAdmin
      .from("novels")
      .select("*")
      .eq("id", data.id)
      .eq("published", true)
      .maybeSingle();
    if (error) throw error;
    if (!novel) return { novel: null, chapters: [], owner: null };

    const { data: chapters } = await supabaseAdmin
      .from("chapters")
      .select("id,number,title,updated_at")
      .eq("novel_id", data.id)
      .eq("published", true)
      .order("number", { ascending: true });

    const { data: owner } = await supabaseAdmin
      .from("profiles")
      .select("id,display_name,kofi_url,patreon_url,avatar_url")
      .eq("id", novel.owner_id)
      .maybeSingle();

    return { novel, chapters: chapters ?? [], owner };
  });

export const getChapter = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) =>
    z.object({ novelId: z.string().uuid(), number: z.coerce.number().int().min(1) }).parse(d)
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: novel } = await supabaseAdmin
      .from("novels")
      .select("id,title,source_language,owner_id,kofi_url,patreon_url,published")
      .eq("id", data.novelId)
      .maybeSingle();
    if (!novel || !novel.published) return { novel: null, chapter: null, prev: null, next: null };

    const { data: chapter } = await supabaseAdmin
      .from("chapters")
      .select("id,number,title,pairs,translated_text,original_text,updated_at,published")
      .eq("novel_id", data.novelId)
      .eq("number", data.number)
      .eq("published", true)
      .maybeSingle();

    const { data: neighbors } = await supabaseAdmin
      .from("chapters")
      .select("number")
      .eq("novel_id", data.novelId)
      .eq("published", true)
      .order("number", { ascending: true });
    const nums = (neighbors ?? []).map((n) => n.number as number);
    const idx = nums.indexOf(data.number);
    const prev = idx > 0 ? nums[idx - 1] : null;
    const next = idx >= 0 && idx < nums.length - 1 ? nums[idx + 1] : null;

    return { novel, chapter, prev, next };
  });

// Authenticated (translator/admin) operations
const NovelInput = z.object({
  title: z.string().min(1).max(300),
  original_title: z.string().max(300).optional().nullable(),
  source_language: z.string().min(1).max(40).default("zh"),
  synopsis: z.string().max(5000).optional().nullable(),
  cover_path: z.string().url().max(500).optional().nullable(),
  status: z.enum(["ongoing", "completed", "hiatus", "dropped"]).default("ongoing"),
  tags: z.array(z.string().min(1).max(40)).max(20).default([]),
  kofi_url: z.string().url().max(300).optional().nullable(),
  patreon_url: z.string().url().max(300).optional().nullable(),
});

export const createNovel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => NovelInput.parse(d))
  .handler(async ({ data, context }) => {
    const { data: roles } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    const ok = (roles ?? []).some((r) => r.role === "translator" || r.role === "admin");
    if (!ok) throw new Error("Only approved translators can create novels.");
    const { data: novel, error } = await context.supabase
      .from("novels")
      .insert({ ...data, owner_id: context.userId })
      .select()
      .single();
    if (error) throw error;
    return { novel };
  });

export const updateNovel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    NovelInput.partial().extend({ id: z.string().uuid() }).parse(d)
  )
  .handler(async ({ data, context }) => {
    const { id, ...rest } = data;
    const { error } = await context.supabase.from("novels").update(rest).eq("id", id);
    if (error) throw error;
    return { ok: true };
  });

export const listMyNovels = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("novels")
      .select("id,title,status,updated_at,source_language")
      .eq("owner_id", context.userId)
      .order("updated_at", { ascending: false });
    if (error) throw error;
    return { novels: data ?? [] };
  });
