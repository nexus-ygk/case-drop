# Case Drop

A simple, just-for-fun **CS2-style case opening simulator** for Chrome and Brave (Manifest V3).
By **w8eyzzz** · GitHub [nexus-ygk](https://github.com/nexus-ygk)

> **Simulator only. No real money or items.**
> Coins are fake. Items are fake. Nothing can be bought, traded, withdrawn or cashed out.
> No network calls, no accounts, no ads, no tracking. Not affiliated with Valve or Counter-Strike.
> All art is drawn with CSS and inline SVG. Case and skin names are made up.

## Features

- **3 made-up cases:** Higanbana Case, Neon Breach Case, Nexus Case
- **Contents view** with rarity colors and the odds for each tier
- **Reel spin:** a horizontal strip eases for about 5 seconds and lands on your rolled item
- **Fair rolls:** every roll uses `crypto.getRandomValues` with unbiased rejection sampling
- **Reveal card:** wear tier, a float from 0 to 1 with a wear bar, StatTrak™ (10% chance), and a value in fake coins
- **Inventory** saved in `chrome.storage.local`: sort it, see the total value, sell items back for coins, or sell every Mil-Spec at once
- **Economy:** start with 1000 coins, each case costs 25, and a **Daily bonus** gives +250 once per calendar day
- **Stats:** cases opened, best drop, drops per rarity next to the expected odds, and a **luck score** (value unboxed vs the expected value of your openings)
- **Settings:** tick sound on or off (WebAudio, no audio files), a 2s quick spin, and **Reset**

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

1. Unzip `case-drop.zip`.
2. Open `chrome://extensions` (or `brave://extensions`).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and pick the `case-drop` folder.
5. Pin **Case Drop** and click the crate icon.

## Files

| File | What it is |
|---|---|
| `manifest.json` | MV3 manifest, `storage` permission only, CSP blocks all network connections |
| `popup.html` / `popup.css` / `popup.js` | The popup UI, reel animation, inventory, stats and settings |
| `data.js` | Cases, skins, odds, wear table and roll logic (shared with the tests) |
| `tests.js` | Node tests |
| `icon16.png` / `icon48.png` / `icon128.png` | Crimson crate icons |

## Tests

```bash
node tests.js
```

They check that the odds sum to 100%, that 100k rolls land within 5σ of each tier's odds (plus a chi-square test), the float → wear boundaries, wear and StatTrak rates, unique item ids, expected value vs the case cost, that the code has no network APIs, and that the manifest is valid.

## Privacy

Case Drop stores your fake coins, inventory and settings locally in `chrome.storage.local`. It makes no network requests (the CSP sets `connect-src 'none'`) and asks for no host permissions.

## License

MIT © 2026 w8eyzzz
