import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { myRoles } from "@/lib/applications.functions";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: "Profile — Bilingua" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const fetchRoles = useServerFn(myRoles);
  const { data } = useQuery({ queryKey: ["my-roles"], queryFn: () => fetchRoles() });
  const roles = data?.roles ?? [];
  const isTranslator = roles.includes("translator");
  const isAdmin = roles.includes("admin");

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="font-serif text-3xl">Your profile</h1>
        <p className="mt-2 text-ink-soft">Roles: {roles.length ? roles.join(", ") : "loading…"}</p>

        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          {isTranslator ? (
            <Card title="Translator dashboard" body="Manage your novels and publish new chapters." href="/translator" cta="Open dashboard" />
          ) : (
            <Card title="Become a translator" body="Apply to post AI-translated webnovels on Bilingua." href="/translator/apply" cta="Apply now" />
          )}
          {isAdmin && (
            <Card title="Admin" body="Review translator applications." href="/admin" cta="Open admin" />
          )}
        </div>
      </div>
    </div>
  );
}

function Card({ title, body, href, cta }: { title: string; body: string; href: string; cta: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <h3 className="font-serif text-lg">{title}</h3>
      <p className="mt-1 text-sm text-ink-soft">{body}</p>
      <Button asChild className="mt-4" size="sm">
        <Link to={href}>{cta}</Link>
      </Button>
    </div>
  );
}
