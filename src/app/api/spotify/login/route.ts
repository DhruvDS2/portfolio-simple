import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { SPOTIFY_AUTHORIZE_URL, SPOTIFY_REDIRECT_URI, SPOTIFY_SCOPE } from "@/lib/spotify";

export const dynamic = "force-dynamic";

export async function GET() {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  if (process.env.SPOTIFY_SETUP !== "1") return new NextResponse("Not found", { status: 404 });
  if (!clientId) return new NextResponse("Set SPOTIFY_CLIENT_ID in .env.local and restart.", { status: 500 });

  const state = randomBytes(16).toString("hex");
  const url = new URL(SPOTIFY_AUTHORIZE_URL);
  url.search = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    scope: SPOTIFY_SCOPE,
    redirect_uri: SPOTIFY_REDIRECT_URI,
    state,
  }).toString();

  const res = NextResponse.redirect(url);
  res.cookies.set("spotify_state", state, {
    httpOnly: true,
    sameSite: "lax",
    path: "/api/spotify",
    maxAge: 600,
  });
  return res;
}
