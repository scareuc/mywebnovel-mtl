import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { listNovels } from "@/lib/novels.functions";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { BookOpen, Languages, Heart } from "lucide-react";

const novelsQO = queryOptions({
  queryKey: ["novels", "home"],
  queryFn: () => listNovels(),
});

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Bilingua — Read AI-translated webnovels with the original" },
      {
        name: "description",
        content:
          "Discover Chinese and other webnovels translated by AI, with the original always one tap away.",
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(novelsQO),
  component: Home,
});

function Home() {
  const { data } = useSuspenseQuery(novelsQO);
  const novels = data.novels;
  const featured = novels.slice(0, 6);

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-16 md:py-24">
          <p className="font-serif text-sm uppercase tracking-[0.2em] text-primary">A bilingual library</p>
          <h1 className="mt-4 max-w-3xl font-serif text-4xl leading-tight md:text-6xl">
            Read translated webnovels with the original always at hand.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-ink-soft">
            Sentence-by-sentence alignment, carefully curated AI translations, and one-tap
            support for the work behind every chapter.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/novels">Browse the catalog</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            { icon: Languages, title: "Side-by-side reading", body: "Translated by default. Toggle to original or both, aligned sentence by sentence." },
            { icon: BookOpen, title: "Curated translations", body: "Hand-picked novels with consistent quality, chapter after chapter." },
            { icon: Heart, title: "Support directly", body: "Ko-fi and Patreon links on every novel — fund the translations you love." },
          ].map((f) => (
            <div key={f.title} className="rounded-lg border border-border bg-card p-6">
              <f.icon className="h-6 w-6 text-primary" />
              <h3 className="mt-3 font-serif text-lg font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm text-ink-soft">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="font-serif text-2xl">Recently updated</h2>
          <Link to="/novels" className="text-sm text-primary hover:underline">
            See all →
          </Link>
        </div>
        {featured.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-10 text-center text-ink-soft">
            No novels published yet. Check back soon.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-6">
            {featured.map((n) => (
              <Link
                key={n.id}
                to="/novels/$novelId"
                params={{ novelId: n.id }}
                className="group block"
              >
                <div className="aspect-[2/3] w-full overflow-hidden rounded-md border border-border bg-muted">
                  {n.cover_path ? (
                    <img src={n.cover_path} alt={n.title} className="h-full w-full object-cover transition group-hover:scale-105" />
                  ) : (
                    <div className="flex h-full items-center justify-center p-3 text-center font-serif text-sm text-ink-soft">
                      {n.title}
                    </div>
                  )}
                </div>
                <div className="mt-2 line-clamp-2 font-serif text-sm">{n.title}</div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
