# Her Garden — love you Ishhu maa (Night → Day)

An interactive **360°** Three.js flower garden with **no UI controls**: it opens in starry **Night** (`04:00 ☾`) over a glowing bioluminescent flower quilt and **120,000** wind-swept blades of grass, sweeps a full 360° around the bouquet as the moon sets and a rose-coral **dawn** rises into a bright morning **Day** (`07:30 ☀`), surrounds the garden with a 3D ring of floating hearts, and reveals **`love you / Ishhu maa`** cleanly in the sky above the bouquet.

`garden.neverWilts = true;`

---

## What Changed in v4

- **Reversed transition to Night → Dawn → Day:**
  - Opens in starry indigo **Night** (`Night · 04:00 ☾`) with twinkling stars, high moon, bioluminescent night-twin flowers, soft bloom auras, and glowing meadow fireflies.
  - Transitions smoothly through rose-coral **Dawn** (`4.6s → 12.2s`) as stars dim, the moon sets, the morning sun rises above the horizon, and each flower switches individually into sunlit daytime petals.
  - Flips the top-center pill from **`Night · 05:59 ☾`** to **`Day · 06:00 ☀`** at sunrise, settling into fresh golden morning light (**`Day · 07:30 ☀`**) with a soft champagne-to-sky-blue horizon.
- **High-contrast Day readability for text & hearts:**
  - Switched `textGlowMesh`, `textFlies`, and the 8 floating hearts to **`NormalBlending`** with `uNight`-aware color crossfades so nothing washes out against the bright morning sky.
  - **`love you / Ishhu maa`** crossfades from radiant warm-ivory glow at Night into velvet **rose-burgundy calligraphy** with a soft cream sunlit halo by Day (>6:1 contrast against the morning sky).
  - Hearts shift from soft glowing pink at Night to vibrant **crimson-rose** by Day; ambient fireflies soften gracefully into sunlit golden pollen motes.
- **Kept from v3:** Zero controls UI, locked **120,000** blades of grass across devices, WebGL1-safe `smoothstep` math, infinite **360°** drag/touch/wheel/pinch/arrow orbit with Y-billboarded text centered above the bouquet, and exact **`love you / Ishhu maa`** phrasing.

---

## How to Run

Unzip `her-garden-v4.zip` and double-click **`index.html`** or **`single-file.html`** in Chrome, Safari, Edge, or Firefox (or serve locally with `python3 -m http.server 8000`). Keep an internet connection on first load so Three.js (`r128`) and Google Fonts (`Great Vibes`, `Cormorant Garamond`, `Inter`) load cleanly.
