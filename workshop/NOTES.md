# Notes: where things stand

(newest first; add a line for every release)

## Live (27 December 2026)
`news_all.json` has every release with its texts. The last ones:
- App 1.1: up to 120 pictures a second, real steps in Cardboard (`walk.js`, `Walk.java`; test `feet1.js`)
- All land drawn in one go; real render distance in chunks; simulation distance; no cap at 60 (`speed1.js`)
- Fire, flint and steel, TNT (`boom.js`; `boom1.js`, `mp26.js`); sand and gravel that fall (`falls.js`; `fall1.js`, `mp25.js`)
- Lava, fire and lanterns that move (`film.js`; `film1.js`)
- Pistons, observers, slime and honey (`pistons.js`; `pist1.js`, `mp24.js`), redstone, signs, sensors and beacons, the newest blocks, flower pots and corals, bells and copper, buttons and levers, beds, tools and food from packs, monsters by night, polar bears, pandas and armadillos, bees, parrots and bats

## Next
1. **Speed and heat.** Wait for his numbers with app 1.1 (Settings, Picture, Show frame rate). Ideas not done yet: reuse the poses of animals between two pictures when the screen runs at 120, all animal skins in one picture so that they need one order, fewer pixels when the phone is warm.
2. **Walking in Cardboard** has only been tested with a made-up person. Ask how it feels: too far, too short, shaking, late? The numbers to turn are at the top of `walk.js` (`CAMEYE`: where the phone's camera sits before the eyes) and in `strollStep` (how far it reckons ahead, how softly it follows).
3. His big wish: as many blocks and animals of the real game as possible, one release each:
   - tripwire and hooks; banners in 16 colours; skulls of classic monsters; cakes with candles; cocoa, pitcher plant, tall seagrass, stems; chipped and damaged anvils
   - chests that open and keep things; item frames; armor stands; bubble columns; portals
4. Small: thin seams at the rim of the menu board in Cardboard.

## Free numbers (check with tools/free.js)
971-1023, 1654-1659, 1762-1799, 2024-2047, 2057-2079, 2117-2143, 2248-2271, 2621-2655, 3292-3295, 3318-3327, 3755-3759, 3798-3799, 3816-3819, 4092-4095. (969 and 970 are lit TNT and only live for a moment.)
