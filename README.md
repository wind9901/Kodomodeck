# KodomoDeck 🎈

こどものための ゲーム あつめ — a playful kids' game platform (PWA).
Runs in any browser, installs to the home screen on iPhone / iPad / Android, and works offline.

## Games

| Game | Notes |
|------|-------|
| **2048** | Classic rules. Board size 4×4 / 5×5 / 6×6. Swipe or arrow keys (WASD too). Undo, best score and saved progress per size. |

UI languages: 日本語 (hiragana-first) / 繁體中文 — toggle on the home screen.

## Run locally

No build step. Serve the folder with any static server:

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy (GitHub Pages)

Settings → Pages → *Deploy from a branch* → `main` / `(root)`.
The site will be at `https://<user>.github.io/kodomodeck/`.
Open it on the phone/tablet and use “Add to Home Screen” to install.

## Adding a new game

1. Create `js/games/<id>.js` that exports:

   ```js
   export function mount(root, { t, lang, sfx, fx, store }) {
     // build UI inside `root`
     return { destroy() { /* remove window listeners, timers */ } };
   }
   ```

   - `t(key, ...args)` – strings from `js/i18n.js`
   - `sfx` – synthesized sounds (`tap`, `pop`, `merge(v)`, `cheer`, `win`, `lose`, …)
   - `fx` – confetti: `fx.burst(x, y)`, `fx.fromEl(el)`, `fx.rain()`
   - `store` – localStorage namespaced to the game id

2. Register it in `js/games/registry.js` (`GAMES` array: id, title, desc, colors, emoji or art, `load`).
3. Add its strings to `js/i18n.js`, and its file to `SHELL` in `sw.js` (bump `CACHE` version).

## Structure

```
index.html
css/style.css
js/app.js            home screen, routing (#/game/<id>), mascot, cards
js/games/registry.js game list
js/games/g2048.js    2048
js/i18n.js  js/sfx.js  js/fx.js  js/store.js
sw.js  manifest.webmanifest  icons/
```
