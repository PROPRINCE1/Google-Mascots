# Mascots — Google Universe Arcade

An instant-play, zero-setup browser minigame starring 5 iconic Google-universe mascots (**Rex**, **Droidy**, **Gophy**, **Dashy**, and **Sparky**), built with zero external dependencies for instant loading on mobile & desktop, offline PWA play, and 1-command Firebase Hosting deployment.

## Play Locally in Seconds

From `Mascots/`:

```bash
npx -y serve public
```

Or using Python:

```bash
python -m http.server 8080 --directory public
```

Then open `http://localhost:8080` (or test via Firebase Emulator on port `5000`).

## Controls

- **Jump / Double-Jump (Triple for Dashy):** `Tap` anywhere, `Click`, `Space`, `↑`, or `W`
- **Glide (Droidy):** Hold jump while falling
- **Fast-Drop Slam (Shockwave Stomp for Rex):** `Swipe Down`, tap `↓ SLAM`, `↓`, or `S`
- **Pause / Mute:** `P` or `Esc` / `M`

## Deploy to Firebase Hosting

1. Copy `.firebaserc.example` to `.firebaserc` and put your Firebase Project ID in `"default"`.
2. Sign in (if not already authenticated):
   ```bash
   npx -y firebase-tools@latest login
   ```
3. Preview or deploy live:
   ```bash
   npx -y firebase-tools@latest hosting:channel:deploy preview --expires 7d
   npx -y firebase-tools@latest deploy --only hosting
   ```

See `Skills.md` for AI agent workflows and `PLAN_PROMPT.md` for a ready-to-run prompt.
