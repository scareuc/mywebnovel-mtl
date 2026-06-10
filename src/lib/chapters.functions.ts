import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { pairsToOriginal, pairsToTranslated, type Pair } from "./sentence-split";

const PairSchema = z.object({ original: z.string(), translated: z.string() });

const ChapterInput = z.object({
  novel_id: z.string().uuid(),
  number: z.number().int().min(1).max(100000),
  title: z.string().min(1).max(300),
  pairs: z.array(PairSchema).min(1).max(5000),
  published: z.boolean().default(true),
});

export const createChapter = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => ChapterInput.parse(d))
  .handler(async ({ data, context }) => {
    const pairs = data.pairs as Pair[];
    const { data: chapter, error } = await context.supabase
      .from("chapters")
      .insert({
        novel_id: data.novel_id,
        number: data.number,
        title: data.title,
        pairs,
        translated_text: pairsToTranslated(pairs),
        original_text: pairsToOriginal(pairs),
        published: data.published,
      })
      .select()
      .single();
    if (error) throw error;
    // bump novel updated_at
    await context.supabase
      .from("novels")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", data.novel_id);
    return { chapter };
  });

export const updateChapter = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    ChapterInput.partial().extend({ id: z.string().uuid() }).parse(d)
  )
  .handler(async ({ data, context }) => {
    const { id, pairs, ...rest } = data;
    const patch = {
      ...rest,
      ...(pairs
        ? {
            pairs,
            translated_text: pairsToTranslated(pairs as Pair[]),
            original_text: pairsToOriginal(pairs as Pair[]),
          }
        : {}),
    };
    const { error } = await context.supabase.from("chapters").update(patch).eq("id", id);
    if (error) throw error;
    return { ok: true };
  });

export const listMyNovelChapters = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ novelId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: chapters, error } = await context.supabase
      .from("chapters")
      .select("id,number,title,published,updated_at")
      .eq("novel_id", data.novelId)
      .order("number", { ascending: true });
    if (error) throw error;
    return { chapters: chapters ?? [] };
  });

export const deleteChapter = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("chapters").delete().eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });
