# NULL SECTOR

A fast, tactical browser FPS. Built with Three.js, zero dependencies beyond the renderer.

**Live:** https://nathanoyewole.github.io/browser-fps/

## Run

```bash
cd /data/workspace/browser-fps
npm install
npm run dev
```

Open the URL Vite prints. Default: `http://localhost:5173`.

Build static site into `docs/` for GitHub Pages:

```bash
npm run build
```

GitHub Pages serves `docs/` on `main` at `https://nathanoyewole.github.io/browser-fps/`.

## Controls

| Key | Action |
|-----|--------|
| WASD / Arrows | Move |
| Shift | Sprint |
| Ctrl | Crouch |
| Space | Jump |
| Q / E | Lean left / right |
| Mouse | Aim |
| LMB | Fire |
| R | Reload |
| 1-4 | Switch weapon |
| P / Escape | Pause |
| L | Leaderboard (planned) |

## Weapons

| Weapon | Mag / Reserve | Fire Rate | Damage | Spread | Role |
|--------|---------------|-----------|--------|--------|------|
| Assault Rifle | 30 / 90 | 100ms | 28 | Low | Mid-range generalist |
| SMG | 35 / 105 | 70ms | 20 | High | Close-quarters |
| Sniper | 5 / 15 | 1200ms | 120 | Near-zero | Long-range precision |
| Shotgun | 8 / 24 | 800ms | 14×8 | Wide | Extreme close-range |

## Movement Tech

- **Slide** — Sprint + Crouch while moving
- **Air control** — 30% steering in air
- **Coyote time** — 120ms grace after leaving ground
- **Jump buffer** — 150ms early jump input queues
- **Lean** — Q/E to peek corners

## Architecture

```
src/
├── main.js                 # Game loop, renderer, scene setup
├── systems/
│   ├── InputManager.js     # Pointer lock, WASD, touch, lean, sprint
│   ├── WeaponSystem.js     # 4 weapons, recoil, spread, tracers, shells
│   └── UIManager.js        # HUD, minimap, hitmarkers, killfeed, shake
├── components/
│   ├── Player.js           # Movement, collision, stance, camera bob
│   └── World.js            # Map, lighting, minimap texture gen
└── utils/
    └── GameState.js        # Player/weapon/match state, damage calc
```

## Design Language

- **ink** `#050505` — Background
- **paper** `#F5F4F0` — Primary text
- **signal** `#FF4438` — Red accent (hitmarkers, killfeed, critical)
- **line** `#232320` — Borders, grid
- **muted** `#8a8a85` — Secondary text
- **Radius 0** — No rounded corners
- **No gradients, glow, blur** — Flat, dense, audit-document aesthetic
- **Typography** — Oswald (display), IBM Plex Mono (data/body)

## Roadmap v1.1+

See [v1.1 Roadmap](#v11-roadmap) below.

## License

MIT — build whatever.