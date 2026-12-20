export type SpotifyTrack = {
  id: string;
  name: string;
  artists: string;
  albumArt: string | null;
  url: string;
  playedAt?: string;
  progressMs?: number;
  durationMs?: number;
  isPlaying?: boolean;
};

export type SpotifyData = {
  nowPlaying: SpotifyTrack | null;
  recent: SpotifyTrack[] | null;
  top: SpotifyTrack[] | null;
  offline: boolean;
};

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

if (typeof window !== "undefined") {
  throw new Error("src/lib/spotify.ts is server-only");
}

const API = "https://api.spotify.com/v1";
export const SPOTIFY_TOKEN_URL = "https://accounts.spotify.com/api/token";
export const SPOTIFY_AUTHORIZE_URL = "https://accounts.spotify.com/authorize";
export const SPOTIFY_REDIRECT_URI = "http://127.0.0.1:3000/api/spotify/callback";
export const SPOTIFY_SCOPE = "user-read-currently-playing user-read-recently-played user-top-read";

type Credentials = { id: string; secret: string; refresh: string };

type RawImage = { url: string; width: number | null };
type RawTrack = {
  type?: string;
  id?: string;
  name?: string;
  duration_ms?: number;
  external_urls?: { spotify?: string };
  artists?: { name: string }[];
  album?: { images?: RawImage[] };
};

let cached: { token: string; expiresAt: number } | null = null;
let pending: Promise<string | null> | null = null;
let rotated: { from: string; token: string } | null = null;

function readCredentials(): Credentials | null {
  const id = process.env.SPOTIFY_CLIENT_ID;
  const secret = process.env.SPOTIFY_CLIENT_SECRET;
  const refresh = process.env.SPOTIFY_REFRESH_TOKEN;
  return id && secret && refresh ? { id, secret, refresh } : null;
}

export function basicAuth(id: string, secret: string) {
  return `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`;
}

export async function saveRefreshTokenLocally(token: string) {
  if (process.env.VERCEL) return false;
  const file = path.join(process.cwd(), ".env.local");
  try {
    const text = await readFile(file, "utf8").catch(() => "");
    const line = `SPOTIFY_REFRESH_TOKEN=${token}`;
    const pattern = /^SPOTIFY_REFRESH_TOKEN=.*$/m;
    await writeFile(file, pattern.test(text) ? text.replace(pattern, () => line) : `${text.trimEnd()}\n${line}\n`);
    return true;
  } catch {
    return false;
  }
}

async function getAccessToken(): Promise<string | null> {
  const creds = readCredentials();
  if (!creds) return null;
  if (cached && Date.now() < cached.expiresAt) return cached.token;
  pending ??= refreshAccessToken(creds).finally(() => {
    pending = null;
  });
  return pending;
}

// Spotify may answer a refresh with a new refresh token, and then the old one stops working.
async function refreshAccessToken(creds: Credentials): Promise<string | null> {
  const refresh = rotated?.from === creds.refresh ? rotated.token : creds.refresh;
  try {
    const res = await fetch(SPOTIFY_TOKEN_URL, {
      method: "POST",
      headers: {
        Authorization: basicAuth(creds.id, creds.secret),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: refresh }),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error(`Spotify token refresh failed: ${res.status} ${await res.text().catch(() => "")}`);
      return null;
    }
    const json = (await res.json()) as { access_token?: string; expires_in?: number; refresh_token?: string };
    if (!json.access_token) return null;
    if (json.refresh_token && json.refresh_token !== refresh) {
      rotated = { from: creds.refresh, token: json.refresh_token };
      if (!(await saveRefreshTokenLocally(json.refresh_token))) {
        console.error(
          "Spotify rotated the refresh token. This instance keeps the new one in memory; SPOTIFY_REFRESH_TOKEN on the host is now stale, so run /api/spotify/login locally and set the new token.",
        );
      }
    }
    cached = { token: json.access_token, expiresAt: Date.now() + ((json.expires_in ?? 3600) - 60) * 1000 };
    return cached.token;
  } catch {
    return null;
  }
}

async function spotifyGet<T>(path: string): Promise<T | null> {
  const token = await getAccessToken();
  if (!token) return null;
  try {
    const res = await fetch(`${API}${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      next: { revalidate: 60 },
    });
    if (res.status === 401) cached = null;
    if (res.status === 204 || !res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function pickArt(images: RawImage[] = []): string | null {
  const sized = images.filter((i) => (i.width ?? 0) >= 64).sort((a, b) => (a.width ?? 0) - (b.width ?? 0));
  return sized[0]?.url ?? images[0]?.url ?? null;
}

function toTrack(raw: RawTrack | null | undefined): SpotifyTrack | null {
  if (!raw || raw.type !== "track" || !raw.id || !raw.name) return null;
  return {
    id: raw.id,
    name: raw.name,
    artists: (raw.artists ?? []).map((a) => a.name).join(", "),
    albumArt: pickArt(raw.album?.images),
    url: raw.external_urls?.spotify ?? `https://open.spotify.com/track/${raw.id}`,
    durationMs: raw.duration_ms,
  };
}

function compact(tracks: (SpotifyTrack | null)[]): SpotifyTrack[] {
  return tracks.filter((t): t is SpotifyTrack => t !== null);
}

export async function getNowPlaying(): Promise<SpotifyTrack | null> {
  const json = await spotifyGet<{ is_playing?: boolean; progress_ms?: number; item?: RawTrack }>(
    "/me/player/currently-playing",
  );
  const track = toTrack(json?.item);
  if (!json || !track) return null;
  return { ...track, progressMs: json.progress_ms, isPlaying: json.is_playing };
}

export async function getRecent(): Promise<SpotifyTrack[] | null> {
  const json = await spotifyGet<{ items?: { played_at?: string; track?: RawTrack }[] }>(
    "/me/player/recently-played?limit=10",
  );
  if (!json?.items) return null;
  return compact(
    json.items.map((item) => {
      const track = toTrack(item.track);
      return track ? { ...track, playedAt: item.played_at } : null;
    }),
  );
}

export async function getTop(): Promise<SpotifyTrack[] | null> {
  const json = await spotifyGet<{ items?: RawTrack[] }>("/me/top/tracks?time_range=short_term&limit=10");
  if (!json?.items) return null;
  return compact(json.items.map(toTrack));
}

export async function getSpotifyData(): Promise<SpotifyData> {
  const [nowPlaying, recent, top] = await Promise.all([getNowPlaying(), getRecent(), getTop()]);
  return { nowPlaying, recent, top, offline: nowPlaying === null && recent === null && top === null };
}
