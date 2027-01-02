# ProdMaxx

A personal planner that runs on your own Cloudflare account, at `prodmaxx.superakash.workers.dev`.

- `app/` is what runs in the browser. `store.js` saves and syncs, `sw.js` makes it open offline.
- `app/reels.js` is the daily reel: its steps, the bank of finished reels, and its page at `#reels`.
- `src/` is the Worker. It serves the app and the `/api/items` address that reads and writes the D1 database.
- `shared/` is used by both. `app/pace.js` is a link to `shared/pace.js`.
- `migrations/` is the database layout.
- `android/` is the Android app. It opens the site full screen in the phone's Chrome.

## Sign-in

One password opens the planner. It is the Worker secret `PASSWORD`, at least 12 characters, and it is never in this repository. Without it the planner stays locked. A device stays signed in until it goes unused for a year. Changing the password signs every device out.

## Talking to it

The Talk button records speech, `app/ear.js` and `app/talk.js` send it to the Worker in pieces, and `src/talk.js` has two Cloudflare models turn it into words and then into changes: Whisper large v3 turbo and Gemma 4 26B. They run on Workers AI in the same account, through the `AI` binding, so there is no key to set. Nothing said is stored or logged.

The free plan allows 10,000 neurons a day, and a minute of talking uses roughly 90. Past that, talking stops until 00:00 UTC and nothing is charged. On the Workers Paid plan, extra use costs $0.011 per 1,000 neurons.

Cloudflare retires models from time to time. If talking stops working, check the two names at the top of `src/talk.js` against the Workers AI catalog.

## Water

Each drink is one entry in its day, `drinks: { id: { ml, at } }`, so two devices can add drinks at the same moment. `shared/pace.js` spreads the daily goal from waking up until an hour and a half before bed, adds water for walking past 5 km and for workouts, and never asks for more than half a litre at once. Days from before that hold a count of glasses in `water`, which still counts.

## The Daily 4

`app/four.js` puts writing, walking, water and the reel in one card on Today, decides the one next thing on the day card, closes the day, and draws the week at `#week`. `shared/four.js` holds the rules, and `app/four-rules.js` is a link to it.

- Each thing is open, small or done. The small version (100 words, 1 km, 1 litre, one step on any reel) is for hard days and can be changed on the card.
- A day counts when everything asked for that day reached at least its small version. Light days neither add nor break.
- One missed day in any seven is forgiven. Two in a row start the count over.
- Times, cues and small versions are in `settings.four`. A closed day has `shut` and `win`. A week's review is an item of kind `review`.

`app/objects.js` draws the four objects: a book whose lines fill with the day's words and whose pages thicken with the whole book, a hill with a peg for each kilometre, a glass, and a film reel with a frame for each step. Untouched ones are grey. Their colors come from the look, in `app/four.css`, so a new look needs nothing extra.

When the last of the four is done, the objects fly to one ring and close it. That plays once a day on each device (`prodmaxx-finish` in its storage), waits for an open dialog, and can be played again from the card.

On a phone, an object opens its own card and the other trackers wait behind one button. That is only CSS, at the end of `app/four.css`.

## Covers

`app/cover.js` puts a picture on the book and on each goal on the Year page. Without a photo it draws a place with a road that lights up with progress, always the same hills for the same goal. A photo is shrunk on the device to about 200 KB and saved as its own item, `pic-<id of the goal or book>`, so it syncs and is in backups.

## Motion

`app/motion.js` holds what happens once, such as a card arriving. The loops that never stop are under "Live" in `app/style.css`. Keep those to `transform` and `opacity`, so a phone's graphics chip can run them without the page doing any work, and add `var(--go,running)` so they rest off the screen and behind dialogs. Setup, Colors has the switch, kept per device. Scroll motion is under "Scrolling" in the same file and follows the scroll position. Large gradients fade in eased steps and carry a faint grain, so screens don't show stripes.

Nothing in the planner may scroll sideways: wrap it or make it fit.

## Opening

Every opening of the planner starts with a 3D scene, for at least 1.5 seconds and for as long as loading takes. It also plays when someone returns after five minutes away. `app/stage.js` draws (WebGL 2, no library), `app/scene.js` is the scene, and `app/opening.js` decides when it leaves. Those three load before everything else, so they stay small and use nothing from the other files. The colors come from the look last used on the device. Without WebGL 2 the mark turns in CSS, and with reduced motion or Moving off in Setup the scene stands still and fades.

## Nudges

Notifications that go out only when something is still left to do. The Worker checks every five minutes (`triggers` in `wrangler.jsonc`), and the ones it sends work in the browser, the installed app and the Android app. There is nothing to set up: the Worker makes its own key pair on first use and keeps it in the database.

To add a topic, write `src/nudges/<topic>.js` and add it to `TOPICS` in `src/nudges/index.js`. The top of that file says what a topic holds. Setup shows a switch for each one by itself. A nudge can carry two buttons that save something without opening the planner.

## First setup

1. The D1 database `prodmaxx` exists, has the layout from `migrations/`, and its id is in `wrangler.jsonc`.
2. In Cloudflare, open the `prodmaxx` Worker, Settings, Variables and Secrets. Add `PASSWORD` with the type Secret. A plain text variable would be removed by the next publish.
3. In Settings, Builds, this repository is connected with `main` as the production branch. Every change to `main` goes live by itself.
4. In the old planner, download a backup in Setup. Restore it in Setup here.

A new file in `migrations/` has to be applied before the code that needs it goes live: `npx wrangler d1 migrations apply DB --remote`.

## Working on it

`npm install`, put `PASSWORD=some-long-password` in a file named `.dev.vars`, then `npm run dev` for a local copy with its own database, and `npm test` for the tests. Talking in the local copy uses the real models, so it needs `npx wrangler login` first. The tests use a stand-in.

## Walks

`app/walk.js` measures a walk, draws the walk card and holds the map screen. Each finished walk is one item, `walk-<start time>`, in the private database. The map comes from OpenStreetMap's free public server, which is fine for one person's use and needs no key. It must keep showing the OpenStreetMap credit, and maps must not be downloaded ahead.

A browser stops following a walk when the phone locks. The Android app doesn't: it shows the same map screen from files packed into the app, follows the walk with `WalkService`, and hands the finished walk to the planner in the part of the address after `#`, which is never sent to a server. `WalkTrack.java` and `WalkMath` in `walk.js` must follow the same rules, and `npm test` compares them.

`app/diary.js` shows a day's walks together on one map, and every month at `#walks`. The paths, times and steps in the walk items are the record. The pictures are drawn from them on each device when a day comes into view, kept in that device's cache (`prodmaxx-walk-pictures`) and deleted on signing out. A saved picture must keep the OpenStreetMap credit. Besides the path `p`, a walk can hold `t`, the seconds between its points, and `s`, the steps the phone counted. Without `s`, steps are estimated from the distance and shown with a `~`.

## Android app

The app shows the live site, so a change to the site needs no new app. A new app is only needed when something in `android/` changes, or when the walk screen changes and the app should show it. Then raise `versionCode`, let the "Android app" workflow build the unsigned APK, and sign it with the ProdMaxx key using `apksigner`. The key is not in this repository. `src/files.js` holds its fingerprint, and the app shows an address bar if the two don't match.
