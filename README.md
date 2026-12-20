# portfolio-simple

Dhruv Sharma's recruiting portfolio. Dark, multi-page, a few strong motion moments.

Pages: Intro · About · Projects · Experience · Life · Say Hi

## Run
```bash
npm install
npm run dev        # http://localhost:3000
npm run screens    # Playwright screenshots → docs/gates/screens/
npm run build
```

## Where things live
- Words, links, media paths: `content/site.ts`
- Look: `design/tokens.css`
- Rules for agents: `CLAUDE.md`, `RULES.md`
- Plan and status: `PROGRESS.md`, `docs/gates/decisions.md`

## Adding a project
Add an entry to `projects` in `content/site.ts`, drop its image or video in `public/media/`, set `featured: true` to put it in the 3D fly-through. The case study page builds itself.

## Spotify setup
The Life section's Spotify widget reads your own account through the Spotify API. It shows an offline state until these are set.

1. Create an app at developer.spotify.com. Add the redirect URI `http://127.0.0.1:3000/api/spotify/callback` (127.0.0.1, not localhost). In the app's User Management, add your Spotify account email.
2. Put `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` from the app, plus `SPOTIFY_SETUP=1`, in `.env.local`, then start the site on port 3000.
3. Open `http://127.0.0.1:3000/api/spotify/login` and approve. The callback saves the refresh token to `.env.local` as `SPOTIFY_REFRESH_TOKEN` and shows it.
4. Remove `SPOTIFY_SETUP=1` and restart. The login and callback routes return 404 unless `SPOTIFY_SETUP=1`.
5. When deploying, set `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET` and `SPOTIFY_REFRESH_TOKEN` on the host. Never set `SPOTIFY_SETUP` there.
6. Spotify ends refresh tokens 180 days after you approve. Re-run steps 2 to 4 before then, or whenever the widget goes offline, then set the new token on the host and redeploy.
