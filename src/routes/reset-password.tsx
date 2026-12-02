import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
export const Route = createFileRoute("/reset-password")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Reset Password — Hyderabad Realty Choices" },
      { name: "description", content: "Choose a new password for your assistant access account." },
      { property: "og:title", content: "Reset Password — Hyderabad Realty Choices" },
      { property: "og:description", content: "Securely reset your assistant access password." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPassword,
});
function ResetPassword() {
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setReady(Boolean(data.session)));
    const { data } = supabase.auth.onAuthStateChange((_event, session) =>
      setReady(Boolean(session)),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  return (
    <main className="mx-auto w-full max-w-md px-5 py-16">
      <h1 className="mb-8 text-3xl font-semibold">Reset password</h1>
      {!ready ? (
        <p>Open the password reset link from your email to continue.</p>
      ) : (
        <form
          className="space-y-5"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              const { error } = await supabase.auth.updateUser({ password });
              if (error) throw error;
              setMessage("Your password has been updated.");
            } catch (error) {
              setMessage(error instanceof Error ? error.message : "Please try again.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <Label htmlFor="new-password">New password</Label>
          <Input
            id="new-password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Button type="submit" disabled={busy}>
            Save password
          </Button>
        </form>
      )}
      {message && (
        <p className="mt-5" role="status">
          {message}
        </p>
      )}
    </main>
  );
}
