# Case Drop

A simple, just-for-fun **CS2-style case opening simulator** for Chrome and Brave (Manifest V3).
By **w8eyzzz** · GitHub [nexus-ygk](https://github.com/nexus-ygk)

> **Simulator only. No real money or items.**
> Coins are fake. Items are fake. Nothing can be bought, traded, withdrawn or cashed out.
> No network calls, no accounts, no ads, no tracking. Not affiliated with Valve or Counter-Strike.
> All art is drawn with CSS and inline SVG. Case and skin names are made up.

## Features

- **3 made-up cases:** Higanbana Case, Neon Breach Case, Nexus Case, each drawn as its own 3D crate
- **Weapon art:** detailed inline SVG silhouettes for 21 weapon types, and every skin has its own procedural finish (camo, hex, marble fade, tiger stripes, damascus, crimson web with spider lilies, neon circuit, carbon and more). Wear shows on the art: chips, grime and scratches grow with the float
- **Case contents** preview grid with art, grouped by rarity, with odds per tier and per item
- **Opening animation:** the crate shakes, the lid pops, a light burst, then the reel
- **Reel spin:** a CS2-style strip with a gold centre line, motion blur while fast, ticks that slow down with it, and a landing somewhere inside the winning card. Rare specials show as gold ★ cards
- **Fair rolls:** every roll uses `crypto.getRandomValues` with unbiased rejection sampling
- **Reveal card:** big art, wear tier, a float from 0 to 1 on a wear bar, a StatTrak™ counter (10% chance), a value in fake coins, and Sell / Keep / Open another. Covert and gold drops add a flash and confetti
- **Inventory** saved in `chrome.storage.local`: art thumbnails, rarity filters, sort, total value, click an item to view or sell it, or sell every Mil-Spec at once
- **Economy:** start with 1000 coins, each case costs 25, and a **Daily bonus** gives +250 once per calendar day
- **Stats:** cases opened, best drop, drops per rarity next to the expected odds, and a **luck score** (value unboxed vs the expected value of your openings)
- **Settings:** tick sound on or off (WebAudio, no audio files), a 2s quick spin, and **Reset**

## Screenshots

Screenshots of v1.1 (rendered headless with Playwright at 400px wide) cover:

- **Cases tab:** the three crates, the big crate on the stage, and the case contents grid with odds
- **Opening:** crate shake and lid pop with the light burst
- **Reel:** motion blur at full speed, and the landed card with its particles
- **Reveal:** a Covert drop, a Rare Special (gold) drop with StatTrak™, and a regular Mil-Spec drop
- **Inventory:** art grid with wear tags and rarity filter chips, and an item's detail card
- **Stats** and **Settings**

## Odds

| Rarity | Color | Odds |
|---|---|---|
| Mil-Spec | blue | 79.92% |
| Restricted | purple | 15.98% |
| Classified | pink | 3.20% |
| Covert | red | 0.64% |
| Rare Special (★ knife / gloves) | gold | 0.26% |

Wear: a tier is picked by weight (FN 3%, MW 24%, FT 33%, WW 24%, BS 16%), then the float is drawn uniformly inside that tier's range:

| Wear | Float range | Value multiplier |
|---|---|---|
| Factory New | 0.00 – 0.07 | ×1.6 |
| Minimal Wear | 0.07 – 0.15 | ×1.25 |
| Field-Tested | 0.15 – 0.38 | ×1.0 |
| Well-Worn | 0.38 – 0.45 | ×0.85 |
| Battle-Scarred | 0.45 – 1.00 | ×0.7 |

StatTrak™ multiplies value by ×1.8 (gloves can't be StatTrak). The expected value of a case is a bit under its 25-coin cost, so the daily bonus keeps you going.

## Install (unpacked)

1. Unzip `case-drop-v1.1.zip`.
2. Open `chrome://extensions` (or `brave://extensions`).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and pick the `case-drop` folder.
5. Pin **Case Drop** and click the crate icon.

## Files

| File | What it is |
|---|---|
| `manifest.json` | MV3 manifest, `storage` permission only, CSP blocks all network connections |
| `popup.html` / `popup.css` / `popup.js` | The popup UI, crate and reel animation, reveal effects, inventory, stats and settings |
| `data.js` | Cases, skins (with their finish params), odds, wear table and roll logic (shared with the tests) |
| `art.js` | Weapon silhouettes, procedural finish patterns, wear overlay and case emblems (inline SVG, shared with the tests) |
| `CHANGELOG.md` | What changed in each version |
| `tests.js` | Node tests |
| `icon16.png` / `icon48.png` / `icon128.png` | Crimson crate icons |

## Tests

```bash
node tests.js
```

They check that the odds sum to 100%, that 100k rolls land within 5σ of each tier's odds (plus a chi-square test), the float → wear boundaries, wear and StatTrak rates, unique item ids, expected value vs the case cost, that every skin has valid and unique finish params, that all 21 silhouettes exist and every case weapon has its own, that every skin renders to clean SVG at several floats, that wear gets heavier as the float rises, that v1.0 saves still render, that the code has no network APIs, and that the manifest is valid.

## Skin finishes

Each skin in `data.js` carries its finish:

```js
s('AK-47', 'Red Lily', 520, f('web', ['#120708', '#a00a1f', '#ff2440'], { lilies: true, accent: '#ffd6dc' }))
```

`f(pattern, [base, pattern colour, highlight], { scale, angle, accent, lilies, pixel })`. Patterns: camo, hex, marble, tiger, damascus, web, circuit, carbon, fade, lily, grid, glitch, ink, waves, stripes, vortex.

## Privacy

Case Drop stores your fake coins, inventory and settings locally in `chrome.storage.local`. It makes no network requests (the CSP sets `connect-src 'none'`) and asks for no host permissions.

## License

MIT © 2026 w8eyzzz
