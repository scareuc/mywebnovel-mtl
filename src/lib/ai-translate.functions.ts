import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { splitSentences, type Pair } from "./sentence-split";

const Input = z.object({
  text: z.string().min(1).max(50000),
  sourceLanguage: z.string().min(1).max(40).default("Chinese"),
});

export const aiTranslateChapter = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }): Promise<{ pairs: Pair[] }> => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("LOVABLE_API_KEY missing");

    const sentences = splitSentences(data.text);
    if (sentences.length === 0) return { pairs: [] };

    // Number sentences and ask for JSON.
    const numbered = sentences.map((s, i) => `${i + 1}. ${s}`).join("\n");
    const sys =
      "You are a careful literary translator for web novels. Translate the given sentences from " +
      data.sourceLanguage +
      " to natural, idiomatic English. Preserve names, tone, and meaning. Return ONLY a JSON object of the form {\"translations\":[{\"i\":1,\"t\":\"...\"}, ...]} with one entry per input sentence, in order.";

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Lovable-API-Key": apiKey,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: sys },
          { role: "user", content: numbered },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!res.ok) {
      if (res.status === 429) throw new Error("AI rate limit reached. Try again shortly.");
      if (res.status === 402) throw new Error("AI credits exhausted. Add credits to continue.");
      throw new Error(`AI gateway error: ${res.status}`);
    }
    const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const content = json.choices?.[0]?.message?.content ?? "{}";

    let parsed: { translations?: Array<{ i: number; t: string }> };
    try {
      parsed = JSON.parse(content);
    } catch {
      // Strip code fences and retry
      const cleaned = content.replace(/```json|```/g, "").trim();
      parsed = JSON.parse(cleaned);
    }
    const tMap = new Map<number, string>();
    for (const item of parsed.translations ?? []) {
      if (typeof item.i === "number" && typeof item.t === "string") tMap.set(item.i, item.t);
    }
    const pairs: Pair[] = sentences.map((s, i) => ({
      original: s,
      translated: tMap.get(i + 1) ?? "",
    }));
    return { pairs };
  });
