# Changelog

## 1.1.0 — art & design update

### Art
- **New weapon art engine (`art.js`).** Detailed inline SVG silhouettes for 21 weapon types: AK-47, M4A4, M4A1-S, AWP, Desert Eagle, USP-S, Glock-18, P250, MP9, MAC-10, P90, UMP-45, Galil AR, FAMAS, SSG 08, Nova, Karambit, Butterfly Knife, Bayonet, M9 Bayonet and gloves. Painted parts, darker grips/stocks and bare-metal parts are drawn separately, with panel lines, drop shadow, gloss and a faint rim.
- **Procedural finishes.** Every skin now has its own finish defined in `data.js` (`pattern`, three colours, plus optional `scale`, `angle`, `accent`, `lilies`, `pixel`). 16 patterns: camo (and digital camo), hex, marble fade, tiger stripes, damascus, crimson web with spider lilies, neon circuit, carbon fibre, fade, spider lily, synthwave grid, glitch, ink wash, seigaiha waves (with koi), stripes and vortex.
- **Wear you can see.** A wear overlay (paint chips showing bare metal, grime, scratches) grows with the float: Factory New is clean and glossy, Battle-Scarred is visibly beaten up. Every owned item uses its own pattern seed, so two drops of the same skin don't look identical.
- **3D crates** for each case (CSS 3D box with lid, latch, rim light and floor glow), each with its own emblem and colours: Higanbana (crimson/black, spider lily), Neon Breach (cyan/magenta, glitch bolt), Nexus (steel/red, node network).

### Opening
- Opening animation: the crate shakes, the lid pops off, a light burst fills the stage, then the reel takes over.
- New reel: CS2-style strip of item cards with rarity bar and glow, a gold centre marker, directional motion blur while fast, a smooth ease-out that lands at a random spot inside the winning card, and ticks that slow down with the reel.
- Rare specials appear in the reel as gold ★ cards with a shimmer.
- Landing: the winning card lights up, the rest dim, and rarity-coloured particles burst out.

### Reveal
- Big reveal card: art over rotating light rays, name, wear name and exact float, a five-segment wear bar with a float marker, a StatTrak™ counter badge, value, and **Sell / Keep / Open another**.
- Covert and Rare Special drops add a screen flash and confetti in the rarity colour.

### UI
- Reworked dark UI with crimson accent, system font stack and tabular numbers.
- Tabs with icons and an inventory count badge.
- Animated coin counter with a floating +/− amount.
- Toast notifications replace the old status line.
- **Case contents** preview grid with art, grouped by rarity, with the odds for each tier and per item, plus an odds bar and the case's expected value.
- Inventory: art thumbnail grid (with wear), rarity filter chips with counts, sort, hover tilt, click an item for its detail card (sell from there). Large inventories load 48 at a time.
- Stats: best drop shown with its art.
- Settings: toggle switches; disclaimer kept in Settings and in the footer.
- Popup is 400px wide; checked for horizontal overflow on every tab.
- Respects `prefers-reduced-motion`.

### Data
- Case line-ups now use only weapons that have dedicated art (some v1.0 skins moved to a different weapon; names, rarities and values are unchanged, so odds and expected value are unchanged). Nexus case recoloured to steel/red.
- Items saved by v1.0 keep working: their art falls back to the closest silhouette and the skin's finish is found by name.

### Tests
- 11 new tests (31 total): finish params on every skin, unique finishes, every pattern used, all 21 silhouettes present and valid, no fallback art for any case weapon, 216 renders checked for NaN and dangling ids, wear grows with float, deterministic seeds, v1.0 item compatibility, crate emblems, script order and version.

## 1.0.0
- First release: 3 cases, odds, wear/float, StatTrak™, inventory, coins, daily bonus, stats, settings.
