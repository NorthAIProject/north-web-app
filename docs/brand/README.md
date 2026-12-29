# Rumosol brand — "A brighter you"

The product was called Khepri until 2026-12. The name and the logo changed; the
palette, the typography and the motto did not. The mark is the Orbit: a figure
with raised arms and a bright star at its core, held by ribbons that join four
badges: training, food, sleep and plan. It replaced the Turning Arc, a ring and
a sun, on 2026-12-28. The companion is a round navy robot with a sun orb over its head.

The web theme (`src/lib/styles/app.css`) is the only source of colour. iOS
generates its colour sets from it with `scripts/sync-theme.py` in north-ios-app.

## Provenance — what is original and what is not

The logo files come from the orbit kit of 2026-12-28, kept with its generator
scripts outside this repository, in the North workspace's
`marketing/assets/rumosol-orbit-kit/`. Its README says how each one was made and
lists the app slots. The wordmark and the mascot come from the kit before it,
`marketing/assets/rumosol-kit/`. Nothing here generates logo files any more: the old
`scripts/brand/build.py` drew the Khepri emblem and was removed, so running it
cannot put the old mark back.

| Asset | Status |
|---|---|
| Emblem (`static/assets/brand/solar/rumosol-emblem-*`) | **Vector redraw** of a picture the owner supplied (`source/orbit-original.png` in the kit). Ribbons traced from it, badges and symbols redrawn. |
| Wordmark | "Rumosol" set in Marcellus (OFL) and converted to outlines. |
| App icon, favicon, PWA icons, OG card | Built from the emblem by the kit. |
| Notification badge (`badge-96.png`) | The small figure and star in white on transparent. Android draws only its alpha, so a colour icon shows as a solid block. |
| Mascot (`static/assets/brand/solar/mascot/`, `hero/rumosol-mascot.webp`) | **Cut from a generated comp**, idle pose only. See "Mascot" below. |
| Legacy scarab mark and North marks | Kept in `static/assets/brand/legacy/`. They are no longer referenced. |

## Palette

Proportion: about 70% navy and neutrals, 20% ivory and silver, 10% gold.

| Name | Hex | Role |
|---|---|---|
| Obsidian Navy | `#0B111C` | dark `--background` |
| Midnight Steel | `#121C2B` | dark `--card`, `--north-surface` |
| Armor Navy | `#1B2A40` | dark `--secondary`/`--muted`, light `--primary`, the ring on light |
| Titanium Slate | `#344258` | dark `--border` (at 70%) |
| Solar Gold | `#E8B65C` | dark `--north-signal`: the accent |
| Radiant Amber | `#FFC978` | highlights, focus on the offline page |
| Solar Core | `#FFE0A1` | the sun's highlight, the mascot's orb |
| Warm Ivory | `#F6F2EA` | dark `--foreground`, light `--background`, the ring on dark |
| Muted Silver | `#A6AFBD` | dark `--muted-foreground` |
| Antique Gold | `#8A6118` | light `--north-signal` |
| Steel Blue | `#7FAACB` / `#3F6C8F` | `--north-agent` (the coach's voice), dark / light |
| Copper | `#E08A4F` / `#A8572A` | `--north-ember` (effort, streaks), dark / light |
| Success / Warning / Error / Info | `#69BFA0` / `#E6A45B` / `#E07979` / `#7FAACB` | semantic |

**Gold is spent on one thing per view:** the primary action, where you are in
the navigation, the focus ring, or the number that matters. It is not used for
borders, headings or secondary buttons. The user's chat bubble is navy, not
gold.

**Light mode** uses Antique Gold rather than Solar Gold. Signal is also link
and number text, and Solar Gold on ivory is 1.7:1.

**Contrast:** `node scripts/brand/contrast.mjs src/lib/styles/app.css` prints
every text and control pair in both modes. All pass WCAG AA as of 2026-10-30
(text ≥ 4.5:1, control boundaries ≥ 3:1).

Data colours (the `sport-*` and `day-*` tokens, the body figure) are a separate
palette for legibility and were not changed. Strength and sleep keep the violet
they had when `agent` was violet.

## Typography

- **Marcellus** (`font-display`, iOS `Font.northDisplay`) is for brand moments
  only: the wordmark, the landing headline and section titles, the welcome,
  celebrations and recap headlines. It has one weight, so never bold it.
- **Geist** and **Geist Mono** handle everything else: navigation, controls,
  forms, data and long text.

## Logo use

| File | Use |
|---|---|
| `rumosol-lockup-horizontal-{dark,light,mono}.svg` | Headers and documents. Minimum 96 px wide. |
| `rumosol-lockup-vertical-{dark,light,mono}.svg` | Covers and splash. |
| `rumosol-lockup-vertical-tagline-{dark,light}.svg` | The same, with the motto. |
| `rumosol-emblem-{dark,light}.svg` | The detailed emblem, 48 px and up. |
| `rumosol-emblem-small{,-light}.svg` | The figure and its star only, below 48 px: brighter colours on dark, deeper ones on ivory. |
| `rumosol-emblem-mono.svg`, `rumosol-emblem-small-mono.svg`, `rumosol-wordmark-mono.svg` | One colour (`currentColor`). |
| `rumosol-wordmark-{dark,light}.svg` | The name alone. |
| `favicon.svg`, `favicon.ico` | The small cut on a pale tile. `/favicon.ico` redirects to the `.ico`. |

- **Clear space:** at least the width of the figure's head on every side.
- **Minimum size:** 24 px for the emblem (use the small cut below 48 px) and
  96 px wide for a lockup.
- **Backgrounds:** use dark variants on Obsidian, Midnight or Armor, and light
  variants on Ivory or Stone. Don't place the emblem on photographs or gold.
- **Never** recolour the emblem, stretch it, add glow, or rotate it. The soft
  glow belongs to the app icons only.

The 3D emblem of the login screen (ADR 0005) showed the Khepri mark. It is
retired on the web since 2026-12-21: `EMBLEM_3D_MODEL_URL` is empty and the
login screen shows the flat SVG. The renderer (`src/lib/emblem3d/`) and its
motion data in `design/` are still here and stay off.

## Mascot

The mascot is a compact, round navy robot with gold trim, amber eyes, a solar
core in its chest and a gold orb floating over its head. Its personality is
curious, calm and supportive. `components/khepri/Mascot.svelte` (web) and
`KhepriMascot` (iOS) map states to poses; the component and folder names are
internal and keep the old name. Motion is gentle hovering, static under reduced
motion.

**Always on a dark ground.** The orb and its glow wash out on ivory. In light
mode the mascot stands on a dark plate, Midnight to Obsidian like the app icon:
`.north-mascot`, the coach avatar and the landing card's `.mascot-plate` in
`app.css`. Dark mode needs none. Never place it straight on ivory.

Only the **idle** pose exists. Every other mood is the idle art moved and lit
differently: tilt, core glow, dimming. A new pose needs the owner's approval
before use. The idle art is 590×590 px, sharp up to about 200 CSS px.

The 3D mascot of onboarding (ADR 0006) showed the scarab. It is retired on the
web since 2026-12-21: `MASCOT_3D_MODEL_URL` is empty and onboarding shows the
flat idle art. `src/lib/mascot3d/` stays, switched off.

## Motion

| Kind | Duration |
|---|---|
| Micro-interaction (press, toggle) | 120–180 ms |
| Component transition | 180–280 ms |
| View transition | 250–400 ms |
| Mascot idle | slow (6 s cycle), small amplitude |

The logo's star inside a turning arc (`ui/spinner`) is the one loading motif.
Everything honours `prefers-reduced-motion` and iOS Reduce Motion.

## Checking and syncing

```sh
node scripts/brand/contrast.mjs src/lib/styles/app.css
# iOS: python3 scripts/sync-theme.py ../north-web-app/src/lib/styles/app.css (in north-ios-app/khepri)
```

To rebuild a logo file, use the kit's `generator/` folder and copy the result
into `static/assets/brand/`.
