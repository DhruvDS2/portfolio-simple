import { NextRequest, NextResponse } from "next/server";
import { SPOTIFY_REDIRECT_URI, SPOTIFY_TOKEN_URL, basicAuth, saveRefreshTokenLocally } from "@/lib/spotify";

export const dynamic = "force-dynamic";

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

function page(status: number, title: string, body: string) {
  const html = `<!doctype html><meta charset="utf-8"><title>${escapeHtml(title)}</title><body style="font:16px/1.5 system-ui;max-width:42rem;margin:3rem auto;padding:0 1rem"><h1>${escapeHtml(title)}</h1>${body}</body>`;
  return new NextResponse(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}

const fail = (message: string, status = 400) => {
  const res = page(status, "Spotify setup failed", `<p>${escapeHtml(message)}</p>`);
  res.cookies.delete({ name: "spotify_state", path: "/api/spotify" });
  return res;
};

export async function GET(req: NextRequest) {
  if (process.env.SPOTIFY_SETUP !== "1") return new NextResponse("Not found", { status: 404 });

  const params = req.nextUrl.searchParams;
  const expected = req.cookies.get("spotify_state")?.value;
  const error = params.get("error");
  const code = params.get("code");

  if (!expected || params.get("state") !== expected) {
    return fail("State mismatch. Start again from http://127.0.0.1:3000/api/spotify/login in the same browser.");
  }
  if (error) {
    return fail(
      error === "access_denied"
        ? "Spotify access was denied (access_denied). Start again and approve the request."
        : `Spotify returned an error: ${error}`,
    );
  }
  if (!code) return fail("Spotify did not send a code. Start again from the login URL.");

  const id = process.env.SPOTIFY_CLIENT_ID;
  const secret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!id || !secret) return fail("Set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in .env.local and restart.", 500);

  let res: Response;
  try {
    res = await fetch(SPOTIFY_TOKEN_URL, {
      method: "POST",
      headers: { Authorization: basicAuth(id, secret), "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: SPOTIFY_REDIRECT_URI }),
      cache: "no-store",
    });
  } catch {
    return fail("Could not reach Spotify. Check your connection and try again.", 502);
  }

  const text = await res.text();
  let json: { refresh_token?: string; error?: string; error_description?: string } = {};
  try {
    json = JSON.parse(text);
  } catch {}

  if (!res.ok || !json.refresh_token) {
    if (res.status === 403 || /user not registered/i.test(text)) {
      return fail(
        "This Spotify account is not registered for the app. In the Spotify developer dashboard, open the app, go to User Management and add your Spotify account email, then start again.",
        403,
      );
    }
    const detail = json.error_description ?? json.error ?? `status ${res.status}`;
    return fail(`Spotify rejected the code exchange: ${detail}`, 502);
  }

  const saved = await saveRefreshTokenLocally(json.refresh_token);
  const out = page(
    200,
    "Spotify connected",
    `<p>${
      saved
        ? "Saved to .env.local as SPOTIFY_REFRESH_TOKEN. Remove SPOTIFY_SETUP=1, then restart. Set the same token on the host."
        : "Copy this into .env.local as SPOTIFY_REFRESH_TOKEN=, remove SPOTIFY_SETUP=1, then restart preview."
    }</p><pre style="padding:1rem;background:#eee;color:#111;white-space:pre-wrap;word-break:break-all;user-select:all">${escapeHtml(json.refresh_token)}</pre>`,
  );
  out.cookies.delete({ name: "spotify_state", path: "/api/spotify" });
  return out;
}
