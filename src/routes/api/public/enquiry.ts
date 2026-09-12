import { createFileRoute } from "@tanstack/react-router";

/**
 * Thin proxy to the live WordPress `admin-ajax.php` endpoint.
 *
 * The browser cannot POST there directly because WordPress does not send
 * CORS headers. This route:
 *   1. Gets a fresh `nonce` and the `ajaxUrl` from the public HRC REST
 *      bootstrap endpoint. This avoids depending on WordPress page rendering.
 *   2. Forwards the submitted form fields as FormData with `action` +
 *      `nonce` set, exactly like the WordPress frontend does.
 *   3. Relays the JSON response back to the client unchanged.
 *
 * No new storage or business logic — WordPress remains the source of truth.
 */

const WP_REFERER = "https://cms.hyderabadrealtychoices.com/";
const WP_ENQUIRY_BOOTSTRAP =
  "https://cms.hyderabadrealtychoices.com/wp-json/hrc/v1/enquiry-bootstrap";

type HrcBootstrap = { ajaxUrl: string; nonce: string };

let cached: { data: HrcBootstrap; at: number } | null = null;
const CACHE_MS = 5 * 60_000;

async function getBootstrap(): Promise<HrcBootstrap> {
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.data;

  const res = await fetch(WP_ENQUIRY_BOOTSTRAP, {
    headers: {
      accept: "application/json",
      "User-Agent": "Mozilla/5.0 HRC-Headless",
    },
  });
  if (!res.ok) throw new Error(`WP bootstrap fetch failed: ${res.status}`);
  const parsed = (await res.json()) as Partial<HrcBootstrap>;
  if (!parsed.ajaxUrl || !parsed.nonce) {
    throw new Error("WP bootstrap missing ajaxUrl/nonce");
  }
  const data: HrcBootstrap = {
    ajaxUrl: parsed.ajaxUrl,
    nonce: parsed.nonce,
  };
  cached = { data, at: Date.now() };
  return data;
}

export const Route = createFileRoute("/api/public/enquiry")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let payload: Record<string, string>;
        try {
          payload = await request.json();
        } catch {
          return new Response(
            JSON.stringify({ success: false, data: { message: "Invalid JSON" } }),
            { status: 400, headers: { "content-type": "application/json" } },
          );
        }

        let bootstrap: HrcBootstrap;
        try {
          bootstrap = await getBootstrap();
        } catch (err) {
          return new Response(
            JSON.stringify({
              success: false,
              data: {
                message:
                  "Could not reach the enquiry service. Please try again in a moment.",
              },
              debug: (err as Error).message,
            }),
            { status: 502, headers: { "content-type": "application/json" } },
          );
        }

        const form = new URLSearchParams();
        form.set("action", "hrc_submit_lead");
        form.set("nonce", bootstrap.nonce);
        for (const key of [
          "name",
          "mobile",
          "email",
          "project",
          "visit_date",
          "message",
          "source",
          "project_id",
          "lead_source",
          "status",
          "lead_status",
          "page_url",
          "referrer",
          "submitted_at",
          "utm_source",
          "utm_medium",
          "utm_campaign",
          "utm_term",
          "utm_content",
        ] as const) {
          if (payload[key] != null) form.set(key, String(payload[key]));
        }
        if (!form.get("source")) form.set("source", "headless-web");

        const wpRes = await fetch(bootstrap.ajaxUrl, {
          method: "POST",
          headers: {
            "content-type": "application/x-www-form-urlencoded",
            accept: "application/json, */*",
            "user-agent": "Mozilla/5.0 HRC-Headless",
            referer: WP_REFERER,
            origin: WP_REFERER.replace(/\/$/, ""),
          },
          body: form.toString(),
        });

        const text = await wpRes.text();

        // If nonce expired, refresh once and retry.
        if (wpRes.status === 403 || text.trim() === "-1") {
          cached = null;
          try {
            bootstrap = await getBootstrap();
            form.set("nonce", bootstrap.nonce);
            const retry = await fetch(bootstrap.ajaxUrl, {
              method: "POST",
              headers: {
                "content-type": "application/x-www-form-urlencoded",
                accept: "application/json, */*",
                "user-agent": "Mozilla/5.0 HRC-Headless",
                referer: WP_REFERER,
                origin: WP_REFERER.replace(/\/$/, ""),
              },
              body: form.toString(),
            });
            const retryText = await retry.text();
            return new Response(retryText, {
              status: retry.status,
              headers: {
                "content-type":
                  retry.headers.get("content-type") ?? "application/json",
              },
            });
          } catch {
            /* fall through to original response */
          }
        }

        return new Response(text, {
          status: wpRes.status,
          headers: {
            "content-type":
              wpRes.headers.get("content-type") ?? "application/json",
          },
        });
      },
    },
  },
});
