# Google Universe Arcade — Mascots

A lightweight browser minigame featuring five Google-universe-inspired mascots: **Rex, Droidy, Gophy, Dashy, and Sparky**. The game is designed for quick play on desktop and mobile, with keyboard, mouse, and touch controls.

The playable application and its detailed instructions are in the `Mascots/` directory.

## Quick Start

You do not need to install project dependencies. Serve the static game files from the `Mascots/public` directory.

From the repository root, run:

```bash
python -m http.server 8080 --directory Mascots/public
```

Then open [http://localhost:8080](http://localhost:8080).

Alternatively, from the `Mascots/` directory:

```bash
npx -y serve public
```

## Gameplay Controls

| Action | Controls |
| --- | --- |
| Jump / double jump | Tap, click, `Space`, `↑`, or `W` |
| Glide (Droidy) | Hold the jump input while falling |
| Fast-drop / slam | Swipe down, use the on-screen slam control, `↓`, or `S` |
| Pause | `P` or `Esc` |
| Mute | `M` |

Character-specific movement can vary; for example, Dashy supports an additional jump and Rex has a shockwave-style stomp.

## Features

- Five selectable mascot characters.
- Keyboard, mouse, and touch input.
- Character-specific movement abilities.
- Browser-based audio.
- Responsive layout for mobile and desktop.
- Web app manifest and service worker for Progressive Web App (PWA) support.
- Static frontend with no external JavaScript framework or runtime dependency.

## Project Structure

```text
Google-Mascots/
└── Mascots/
    ├── README.md
    └── public/
        ├── index.html
        ├── styles.css
        ├── manifest.webmanifest
        ├── sw.js
        ├── icon.svg
        └── js/
            ├── audio.js
            ├── engine.js
            ├── main.js
            └── mascots.js
```

## Firebase Hosting

The project documentation in [Mascots/README.md](Mascots/README.md) includes the Firebase Hosting deployment steps. In brief:

1. Configure the Firebase project using the example Firebase configuration file, if present in the project checkout.
2. Authenticate with Firebase CLI.
3. Deploy the static site using Firebase Hosting.

For the full setup, deployment commands, and additional project notes, see **[Mascots/README.md](Mascots/README.md)**.

## Technologies

- HTML
- CSS
- Vanilla JavaScript
- Browser APIs (including service workers and web app manifest support)
- Optional Firebase Hosting for deployment

## Notes

This repository contains a nested application directory rather than placing the game files at the repository root. Run the local server from the paths shown above so that the game is served from `Mascots/public`.