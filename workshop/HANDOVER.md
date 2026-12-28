# Cardboard Blocks VR: handover to the next chat

This folder is the workshop of the game: sources, tests, tools and notes. The game itself is `index.html` in the root of this repository, one self-contained page that GitHub Pages serves. It is **built** from `workshop/src`. Never edit `index.html` by hand.

Read this letter first, then `NOTES.md` (state of things, what is next, numbers that are free). Everything below was learned the hard way.

## 1. What the owner wants (his standing rules)

- It is a **fan game**: it should feel and work as much like Minecraft Java Edition as possible, but with **our own art**. No textures, sounds, music or files of Mojang or Microsoft, ever. No sounds at all. The name stays Cardboard Blocks VR.
- **Study first.** Look up how the real thing works (wiki, public data, model measurements) before writing a line. Shapes, unfolded picture layouts, timing and rules are matched so that Java texture packs fit. What is looked at for study never goes into the game or into this repository.
- Creatures that Mojang invented (Creeper, Enderman, villagers, Sniffer, Warden and so on) stay out. Real animals and classic monsters (zombie, skeleton, spider, slime) are in. Own player characters must not look like Steve or Alex.
- **One thing at a time.** Every finished thing becomes its own release, so that he can try it at once. Do not save things up. Each release tells the player inside the game what is new (`news.json`, page What's new, also in Cardboard).
- Everything must work with: fingers on an Android phone (landscape, about 832 x 384 CSS pixels), Google Cardboard, a DualSense controller, iPhone Safari, and with friends in the same world.
- Every new block, animal and thing must also wear Java **texture packs** (old and new versions). Packs must not dress the players.
- Worlds, statues and skins of earlier versions must keep working. **Numbers in saves never change their meaning.**
- Animals and players are never killed, monsters do no harm.
- He writes from his phone and likes short, plain messages. Say what is new and how to try it. Say "live" or "updated". Do not explain the machinery.
- Work on for a long time by yourself, but show finished things as they come.
- **Speed and heat come first.** He plays on a Galaxy S24 FE with a 120 Hz screen and wants as many pictures a second as it can show, without the phone getting hot, and without anything looking worse. The only thing that may look simpler is land far away. Animals must look the same from any distance.

## 2. How to work (this is what makes the results good)

1. **Study** the real thing: rules, numbers, shapes, special cases. Write down what matters.
2. Build it in `src/`. Every name at top level must be unique, because all files are joined into one script. Comments explain why, in plain words.
3. Paint our own pictures by rule in `stuff.js` (blocks) or `hides.js` (animals). Look at them large (`sheetpic.js`), and in the world (`gal.js`), in all three looks (Artwork, Vanilla and Cinematic), with our own art **and** with a pack.
4. Write a test for it (see `tests/`): real play through the page's own functions, not only units. Two-phone tests with `room3.js` for everything that others can see.
5. **Look at screenshots yourself.** Many mistakes are only visible.
6. Run the older tests that could be touched. When a test fails, first find out whether the game or the test is wrong.
7. Copy `dev.html` to `rc.html` and `src` to `src_rc`, run the checks on that copy, and go on in `src` meanwhile.
8. Run `tools/chk.js`: "changed" must be 0. It compares all numbers with the version that is live.
9. Release with `tools/ship.sh`, tell the owner in two or three sentences, note it in `NOTES.md`, and refresh this folder with `tools/pack_workshop.sh`.

A page that comes up black or white on his phone is the worst case. So always run `bar.js`, `upgrade.js` (a phone with a world and a pack from the version before opens the new one) and `heal.js` before a release. `before.html` keeps the version before.

## 3. Setting up

`bash workshop/setup.sh` puts everything where the scripts expect it: `/home/claude/vr` (sources, tests), `/tmp` (tools), `/home/claude/broker` (a small meeting point for two-phone tests). It needs node, python3 and Playwright's Chromium. The path of Chromium stands in `tests/lib.js`, `tests/room3.js`.

Texture packs for testing are not in here. Ask the owner to attach the default pack again, or take a free pack that allows it. Put them at `/home/claude/packs/new.zip` (newest version) and `/home/claude/packs/old.zip` (1.9 or 1.12). Never commit them.

- Build: `PAGE=dev.html bash /tmp/build.sh` (checks for double names, joins the files, checks the syntax). `SRC=src_rc PAGE=rc.html python3 build.py` builds a copy.
- One test: `PAGE=dev.html node red1.js`. Several, two at a time, with the three release checks at the end: `bash /tmp/regressQ.sh rc.html speed1 red1 sign1`. Older ways: `bash /tmp/regressC.sh rc.html red1 sign1` (short check, about 8 minutes), `bash /tmp/partyR.sh rc.html` (two phones), `bash /tmp/regress4.sh rc.html` (menus, Cardboard, AR), `bash /tmp/regress.sh rc.html` (everything about animals).
- Release: `bash /tmp/ship.sh /home/claude/vr/rc.html "Name of it" "how to try it" "one more line"`, with the absolute path. It stamps the version, writes `index.html`, `version.txt`, `news.json`, `before.html`, commits, pushes `main` and waits for Pages. Then `rm -rf src_live; cp -r src_rc src_live`.
- Lines in the output about an agent proxy, `game.test` or mqtt are harmless. Some tests depend on chance or on a quiet machine (mp15, mp18, mp19, zoo1, zoo2, zoo3, zoo4, lie1): run them again, alone, before you worry. `lib.js` and `room3.js` switch the weather to Clear for every test, or it rains into the pictures by the clock.
- Safari: `cd /tmp/wk && node t1.js /home/claude/vr/rc.html` runs the page in WebKit (needs `apt install webkit2gtk-driver xvfb`); `err: 0` is what you want. If it says "Maximum number of active sessions", an old WebKitWebDriver of yours is still running.

## 4. The sources, from the ground up

`build.py` holds the order in which they are joined. The most important ones:

- `kinds.js`: every block, plant and fitting with its number, shape and pictures. `engine.js`: land, light and meshes; the same source also runs in background workers. `stuff.js`, `textures.js`: all pictures of blocks. `gfx.js`, `vanilla.js`, `bloom.js`, `cine.js`: drawing in WebGL 2, in three looks (see 4b).
- `world.js`: chunks and changes (`edits`, `changeBlock`, `putBlock`). `tides.js`: water and lava. `aim.js`: placing, breaking, tapping. `items.js`, `bag.js`: names, categories, inventory. `saves.js`, `statues.js`, `garden.js`: worlds, statues, the plate in Cardboard.
- `film.js`: pictures that move (lava, fire, lanterns), our own and those of a pack. `falls.js`: sand, gravel, anvils that fall. `boom.js`: fire, flint and steel, TNT.
- `weather.js`: rain, snow and thunderstorms (from the clock, so friends have the same; `topsOf` knows how high every column is and what falls on it).
- `grow.js`, `trees.js`: crops, bone meal, hoe, saplings that become trees in the shapes of the original. `rails.js`, `carts.js`, `boats.js`: what one can ride on. `boxes.js`: chests, barrels and shulker boxes that open and keep things.
- `gear.js`: beds, buttons, levers, plates, bells, sensors, beacons, cauldrons. `redstone.js`: dust, repeaters, comparators, torches. `pistons.js`: pistons, observers. `signs.js`: signs one can write on.
- `mobart.js`, `bodies.js`, `hides.js`, `beasts.js`: shapes, skins and movements of animals. `brain.js`, `mobs.js`, `zoo.js`, `air.js`, `wilds.js`, `night.js`: what they do.
- `pack.js`, `packs.js`: Java texture packs, old and new layouts, and the shelf of packs. A kept pack is read again by itself whenever the game knows more pictures than before.
- `wire.js`, `direct.js`, `mates.js`, `pace.js`: playing together, from phone to phone. What one phone changes is told to the others as `[x, y, z, number, clock]`, and a sign adds a sixth value.
- `head.js`, `pad.js`, `app.js`: motion sensor, controller, Android app. `walk.js`: real steps in Cardboard, with the places the app sends (`shell.where()`). `ar.js`, `track.js`: AR. `menu.js`, `sight.js`, `title.js`, `show.js`: menus, the menu in Cardboard, the islands behind it.
- `page.html`, `style.css`: the page itself. Every new thing gets a help text there (`data-topic`).

## 4b. The three looks

- **Artwork** is the first one: light edges, a cast sun shadow, haze, and warm colours in the blossom lands (`bloom.js`, the same programs once more with `#define BLOOM`).
- **Vanilla** has programs of its own (`vanilla.js`): light levels 0 to 15 for sky and lamps in a 3D texture around the player, smooth corners, the hours of the day.
- **Cinematic** (`cine.js`) was made after a video the owner sent, by measuring it: sand in the sun, sand in the shade, stone, leaves, sky, water. The programs of Artwork are compiled once more with `#define CINE`. Colours are turned into light (`c*c`), light is added up, and `film()` turns it back. The numbers are in `CINE_LIGHT` (noon, soft day, sunset), `CINE_NIGHT`, `CINE_DEEP`. All that moves is drawn into a small shadow map of its own (`castHerd`), also the player's own body (`poseMe`). The levels of light come from `vanilla.js` (`levels9()`), so torches shine and caves are dark. `makeWaves` paints the waves of the sea.
- `prog(name)` gives the right program for the moment. A uniform must be set for every look that has it (`use()` in `gfx.js`). A new program has to be added to `G.recipes`, or the blossom lands and Cinematic crash without it.
- Pictures for comparing: `cinepic.js` (beach, forest, a set like the one in the video), `castpic.js`, `lamppic.js`, `rainpic.js`, `rainpic2.js`, `bagpic.js`, `gal.js`.

## 5. Numbers of blocks

- Blocks have numbers below 4096, plants and fittings go from 4096 on, things you use from 8192 on.
- New plants and fittings are only added at the very end of their list, directly before the comment "Whole blocks carry the number of their picture".
- Blocks may take any free range. `tools/free.js` lists them. **128 to 255 look free there but are taken** by the first slabs, stairs and fences, which the engine makes itself.
- Boxes are written in sixteenths of a block. Pictures in `fine` have 32 points and count their parts in thirty-seconds.

## 6. Speed (what was measured, and what to keep)

- All near land lies in one store on the graphics chip (`G.land`, `G.bits`, `G.tiles` in `gfx.js`), and is drawn with a handful of orders through `WEBGL_multi_draw`; without that extension it falls back to one order per piece. Never go back to one buffer per chunk.
- Settings, Picture: render distance in chunks (`FAR_STEPS`), simulation distance (`SIM_STEPS`: farther animals stand still and cost nothing), frame rate (`RATES`, 0 is unlimited). The haze closes exactly at the render distance.
- `tune()` in `loop.js` lowers the sharpness only down to 65 % for the sake of more than 60 pictures; for 60 it may go lower.
- Big worlds are saved as a whole only now and then; in between only the changes (`journal` in `saves.js`, key `cbvr2+`).
- Measure before you change anything: `perf5.js` (the game's own work at a true 120 pictures a second, by function), `calls1.js` (orders to the chip), `perf3.js` (cost of drawing), `distpic.js` (what the render distances look like), `losec.js` (the chip forgets everything).
- The line under Show frame rate: pictures a second and what the screen does · work of the game and of the chip for one picture · orders, animals that move of those around, sharpness. Ask him for a screenshot of it.

## 7. The Android app

`android/` in the root of the repository is the source of version 1.1, which is live as `Cardboard-Blocks-VR.apk`. It is a full-screen WebView around the page of the site and fetches newer pages by itself, so a new app is only needed for what a page cannot do.

- Building: `android/build.sh` with the tools of Debian/Ubuntu (the first lines say which). For walking it needs Google's library: unzip `Assets/GoogleARCore/SDK/Plugins/arcore_client.aar` out of github.com/google-ar/arcore-unity-sdk and point `ARCORE` to that folder. It is Google's, so it does not lie here.
- **Never give the app `appCategory="game"`**: since Android 15 games are held at 60 pictures a second. That was why app 1.0 was stuck at 60.
- Raise `versionCode`, and when the page needs the new app also `version()` in `MainActivity.java` together with `APP_NOW` in `boot.js`: then older apps show "New app: get …" in the main menu.
- An update has to be signed with the same key as before, otherwise it does not install over the old one. **The key and its password are not in this repository and must never be put here.** The owner has the key file (`cardboard-blocks-app-key.p12`, sent to him in the first chat). Ask him to attach it when an app has to be built, and ask him whether you may look up the password in that first chat.
- There is no phone here. Say plainly what could only be tested with a made-up phone.

## 8. Things to keep out

Keys, passwords, texture packs, pictures or files of Mojang, private details of the owner. This repository is public.
