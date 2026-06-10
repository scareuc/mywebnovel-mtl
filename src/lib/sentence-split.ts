// Split text into sentences. Supports CJK punctuation (。！？；) and Latin (.!?).
// Keeps trailing punctuation attached to each sentence.
export function splitSentences(input: string): string[] {
  const text = (input ?? "").replace(/\r\n/g, "\n").trim();
  if (!text) return [];
  const out: string[] = [];
  // Process paragraph by paragraph so we don't merge across blank lines.
  for (const para of text.split(/\n{2,}/)) {
    const lines = para.split(/\n+/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      // Split on sentence-ending punctuation, keeping the punctuation.
      const parts = trimmed.match(/[^。！？!?.;；]+[。！？!?.;；]+["'”’)）]?|[^。！？!?.;；]+$/g);
      if (parts) {
        for (const p of parts) {
          const s = p.trim();
          if (s) out.push(s);
        }
      } else {
        out.push(trimmed);
      }
    }
  }
  return out;
}

export type Pair = { original: string; translated: string };

export function pairsToTranslated(pairs: Pair[]): string {
  return pairs.map((p) => p.translated).join("\n\n");
}
export function pairsToOriginal(pairs: Pair[]): string {
  return pairs.map((p) => p.original).join("\n\n");
}
