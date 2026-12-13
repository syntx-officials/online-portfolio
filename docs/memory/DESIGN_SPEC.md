# Design spec — reference landing page (canvas 1440px wide)

Measurements were taken from the reference screenshots scaled to 1440px wide (factor ≈ 2.62). Built values are in the components. If something looks off, compare against this file first.

## Tokens
| Token | Value | Use |
|---|---|---|
| ink | #0d0d0d | text, cart block, black buttons, mission band, footer |
| paper | #f2f2f0 | header + hero panels |
| bone | #ebebe8 | collection section bg |
| stone | #e2e2df | feature strip bg |
| line | #cfcfca | 1px hairlines on light; on dark use white/15 |
| card | #1b1b1b | carousel cards |
| orange | #ff5a1f | accent: "DESIGNED FOR NEXT.", arrows, 003, cart count, overall score, carousel arrows, ADD TO CART (card), newsletter submit |
| Font | Barlow 300/400/500/600/700 | everything |
| `.label` | 11px, 500, uppercase, tracking .16em | all micro labels |
| Motion | ease-out cubic-bezier(.23,1,.32,1); UI ≤ 300ms; carousel 480ms ease-in-out (.77,0,.175,1) | |

## 1. Header (h 56, sticky, bottom hairline)
Cells left→right separated by vertical hairlines: logo cell 225w (wordmark "IAN ASSER" bold 19px — reference had "TERRAIN®"; ® deliberately dropped) | "SHOP" cell 104w (button → "coming soon" popover: ink panel, 10px caret, 7px orange square + label text, 10px below header, scale .95→1 + fade 200ms ease-out) | nav "+ COLLECTIONS  + MISSION  + JOURNAL  + ABOUT" (gap 52, small plus icon before each) | spacer | "SEARCH" + magnifier, 152w, left hairline | CART block 162w black: "CART ( 02 )" white with orange 02.

## 2. Hero (min-h 860; grid 32 | 497fr | 532fr | 379; NO bottom border, columns meet the black band directly)
- **Left rail 32w:** × at top; vertical text "003 / SS24" centred (reads bottom→top).
- **Copy column** (pad 34, top 84): 2-line label — now the user's tagline "DON’T LET ME HOLD YOUR TOOLS" / "OR YOUR VEHICLES WILL GET WINGS" (reference had "SPRING / SUMMER 2024" / "COLLECTION 003"). Each line ≤ ~265px so it clears the orange mark (starts at 364px at 1280 wide). Orange registration mark top-right (horizontal + vertical thin orange lines with small crosshair). H1 max 76px, weight 500, uppercase, lh .95. Now 3 lines: "IAN ASSER C." ink / "MECHANICAL" / "ENGINEER" orange (reference had "BUILT / FOR NOW." + "DESIGNED™ / FOR NEXT."; ™ dropped). Size = clamp(34px, 100cqw/6, 76px) via container query on the h1, so the longest line ("MECHANICAL" ≈ 5.9em) always fits the column; lines are nowrap. Below: target/crosshair-circle icon (58px) + 4-line blurb "Technical apparel for / a changing world. / Sustainable. Functional. / Uncompromising." 13px. Outlined button "EXPLORE COLLECTION" + orange → (h58, w372). "SCROLL TO DISCOVER ↓" small.
- **Photo column:** blank photo (mid grey #a9a9a5). Overlays in white: thin + crosshair upper-left (left 54, top 104); vertical "LOOKBOOK 003 ↑" near right edge lower half; × bottom-right.
- **Product panel** (pad 38, top 52, left hairline): × top-right; "003" orange; "ECO-TEC SHELL JACKET" 19px semibold tracked; "$299.00 USD"; "Waterproof. Windproof. Made from 100% recycled nylon." (muted 13px, max 230w); hairline; "COLOR" label + select (h44, black swatch, "OBSIDIAN BLACK", chevron); "SIZE" label + select "SELECT SIZE" shown OPEN with list XS S M L XL XXL (rows 35h) — now "CREDENTIALS" / "SELECT CREDENTIAL" (CV, Government ID, Biography), starts closed, list floats over content; black "ADD TO CART" button h52 with orange →; ruler icon + "SIZE GUIDE"; expand icon bottom-right.

## 3. Mission band (black, h 256; grid 262 | 157 | 4×1fr; white/15 dividers)
"OUR MISSION" + 3 lines ("To reduce impact." "To rethink production." "To inspire change.") + outlined-light "LEARN MORE →" (h40). Round badge 104px: ring + circular text + leaf icon centre (static). Stats: label (10px) / big value 48px light / unit label: CARBON OFFSET 12.4K "KG CO₂ SAVED"; WATER SAVED 8.7M "LITERS"; RECYCLED MATERIALS 78% "OF ALL PRODUCTS". Last cell "CERTIFIED B CORP" + B-corp style mark (Certified / circled B / rule / CORPORATION).

## 4. Collection (bone, h 600)
- Left column (left 46, top 78, 240w): "THE COLLECTION" 15px semibold + orange +; "VIEW ALL" + orange →; blurb "Each piece is engineered with purpose. Explore the future of fashion." 14px (top ~ +84); bottom: globe icon + "22.3193° N / 114.1694° E".
- Carousel: 5 dark cards, positions relative to page centre (x offset of card's left edge from 50%, top, w, h):
  - −2: −437, 118, 157×367 · −1: −280, 79, 141×446 · 0: −139, 24, 401×552 · +1: 262, 79, 141×446 · +2: 403, 118, 157×367
  - Implemented as scale (h/552) + clip on a fixed 401×552 card: ±1 → s .808, clip 226; ±2 → s .665, clip 165. Left cards clip their right side, right cards clip their left side (clean shadows), see global.css.
  - Card top: name (label) + price, "[00n]" top-right. Active card: larger price (16px), "SUSTAINABILITY SCORECARD" with rows MATERIALS / WATER SAVED / CARBON OFFSET / DURABILITY / OVERALL SCORE (orange), values "x.x/10"; bottom buttons "QUICK VIEW →" (outlined white) + "ADD TO CART →" (orange fill).
  - Products: 001 Utility Cargo Pant $180 · 002 Tech Woven Hoodie $150 · 003 Eco-Tec Shell Jacket $299 (active) · 004 Modular Crossbody $95 · 005 Tech Cap $45.
- Controls: two stacked orange 36px squares (← / →) at right 24, top 264.

## 5. Feature strip (stone, 4 cells × h115, hairline dividers)
Icon 38px + title + 2 lines: leaf SUSTAINABLE "Made with recycled / & organic materials." · diamond DURABLE "Built to last. / Designed to evolve." · eye TRANSPARENT "Ethical factories. / Open processes." · cycle CIRCULAR "Take back. Renew. / Reduce waste."

## 6. Footer (black, h 272; grid 309 | 215 | 236 | 262 | 1fr; white/15 dividers)
"IAN ASSER" 26px top-left (no ®; ~205px of the 217px content width in the 309 cell — a longer name needs a smaller size), "© 2024 IAN ASSER / ALL RIGHTS RESERVED" bottom-left. Columns SHOP (All Products, New Arrivals, Best Sellers, Accessories), COMPANY (About Us, Sustainability, Careers, Press), SUPPORT (FAQ, Shipping, Returns, Contact). STAY IN THE LOOP: "Exclusive drops. Impact updates. / Stories from the field." + bordered email input with orange square submit (→) + "IG TW FB YT".

Note: the magnifier circle at the bottom-right of reference image 2 is a screenshot-tool overlay, NOT part of the design.

## Responsive (not in reference; our own)
< 1280: hero stacks. < 1024: carousel shows only active card; mission/footer go to 2–3 columns.
