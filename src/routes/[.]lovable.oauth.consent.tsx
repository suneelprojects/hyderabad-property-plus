import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/.lovable/oauth/consent")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>) => ({
    authorization_id: typeof s["authorization_id"] === "string" ? s["authorization_id"] : "",
  }),
  head: () => ({
    meta: [
      { title: "Authorize Assistant — Hyderabad Realty Choices" },
      {
        name: "description",
        content: "Review and approve a connected assistant’s access to property research tools.",
      },
      { property: "og:title", content: "Authorize Assistant — Hyderabad Realty Choices" },
      {
        property: "og:description",
        content: "Approve or deny secure access for a connected assistant.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  beforeLoad: async ({ search, location }) => {
    if (!search.authorization_id)
      throw new Error(
        "Missing authorization request. Start the connection again from your assistant.",
      );
    const { data } = await supabase.auth.getSession();
    if (!data.session)
      throw redirect({ to: "/login", search: { next: location.pathname + location.searchStr } });
  },
  loader: async ({ location }) => {
    const id = new URLSearchParams(location.searchStr).get("authorization_id");
    if (!id) throw new Error("Missing authorization request.");
    const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(id);
    if (error) throw error;
    if (data && "redirect_url" in data) throw redirect({ href: data.redirect_url });
    if (!data) throw new Error("This request has expired. Start the connection again.");
    const { data: session } = await supabase.auth.getSession();
    return { details: data, email: session.session?.user.email };
  },
  component: Consent,
  errorComponent: ({ error }) => (
    <main className="mx-auto max-w-lg px-5 py-16">
      <h1 className="text-2xl font-semibold">Unable to authorize</h1>
      <p role="alert" className="mt-4">
        {error instanceof Error
          ? error.message
          : "Unable to load this authorization request. Please start the connection again."}
      </p>
    </main>
  ),
});
function Consent() {
  const { details, email } = Route.useLoaderData();
  const { authorization_id } = Route.useSearch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function decide(approve: boolean) {
    setBusy(true);
    setError("");
    try {
      const result = approve
        ? await supabase.auth.oauth.approveAuthorization(authorization_id)
        : await supabase.auth.oauth.denyAuthorization(authorization_id);
      if (result.error) throw result.error;
      if (!result.data?.redirect_url)
        throw new Error("No return address was provided. Start the connection again.");
      window.location.assign(result.data.redirect_url);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to complete authorization. Please try again.",
      );
      setBusy(false);
    }
  }
  if ("redirect_url" in details) return null;
  return (
    <main className="mx-auto w-full max-w-lg px-5 py-16 text-foreground">
      <h1 className="text-3xl font-semibold">
        Connect {details.client.name} to Hyderabad Realty Choices
      </h1>
      <p className="mt-5 text-sm">Signed in as {email}</p>
      <p className="mt-5 break-all text-sm">Client address: {details.redirect_uri}</p>
      <p className="mt-5">This lets {details.client.name} use property research tools as you.</p>
      <p className="mt-3 text-sm">
        Access: locations, project details, available flats and property search. No lead or customer
        information is shared.
      </p>
      <p className="mt-3 text-sm">Requested identity permissions: {details.scope}</p>
      <p className="mt-3 text-sm">Your account permissions still apply.</p>
      {error && (
        <p role="alert" className="mt-5 text-destructive">
          {error}
        </p>
      )}
      <div className="mt-8 flex flex-wrap gap-3">
        <Button disabled={busy} onClick={() => decide(true)}>
          Approve connection
        </Button>
        <Button variant="outline" disabled={busy} onClick={() => decide(false)}>
          Cancel connection
        </Button>
        <Button
          variant="link"
          disabled={busy}
          onClick={async () => {
            await supabase.auth.signOut();
            window.location.reload();
          }}
        >
          Switch account
        </Button>
      </div>
    </main>
  );
}
