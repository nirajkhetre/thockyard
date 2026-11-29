<a href="https://nirajkhetre.github.io/thockyard/"><img src="docs/media/banner.webp" alt="thockyard: mechanical keyboard sounds for any keyboard. Free and open source for Windows, Linux and macOS." width="100%"></a>

<h1 align="center">thockyard</h1>

<p align="center">
  <b>Mechanical keyboard sounds for the keyboard you already have.</b><br>
  A free, open-source typing sound app for Windows, Linux and macOS. Every switch is synthesized, never recorded.
</p>

<p align="center">
  <a href="https://github.com/nirajkhetre/thockyard/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/nirajkhetre/thockyard?include_prereleases&style=flat-square&color=ffb23e&labelColor=1c1e22"></a>
  <a href="https://github.com/nirajkhetre/thockyard/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/nirajkhetre/thockyard/total?style=flat-square&color=ffb23e&labelColor=1c1e22"></a>
  <img alt="Windows, Linux, macOS" src="https://img.shields.io/badge/Windows%20%C2%B7%20Linux%20%C2%B7%20macOS-1c1e22?style=flat-square">
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/github/license/nirajkhetre/thockyard?style=flat-square&color=ffb23e&labelColor=1c1e22"></a>
</p>

<p align="center">
  <a href="https://github.com/nirajkhetre/thockyard/releases/latest"><b>Download</b></a> ·
  <a href="https://nirajkhetre.github.io/thockyard/"><b>Hear it in your browser</b></a> ·
  <a href="#faq">FAQ</a> ·
  <a href="CONTRIBUTING.md">Contribute a switch</a>
</p>

<p align="center"><img src="docs/media/demo.gif" alt="thockyard typing demo: the dot-matrix display counts words per minute while the switch diagram presses down with every key, then the switch changes from Butterscotch to Deep Cocoa" width="860"></p>

## Why thockyard

Typing on a laptop or a membrane keyboard doesn't have to sound flat. thockyard plays the sound of a real mechanical switch on every key you press: the deep **thock** of a lubed linear on a gasket mount, the crisp **clack** of a brass plate, the snap of a clicky.

- **Synthesized, not sampled.** Each switch is modelled from its parts: the crack of the stem bottoming out, the low thud of the case, the plate and keycap resonances, the spring, the stabilizer rattle on big keys, and its own release. No two presses are identical, and the space bar sounds like a space bar.
- **Build your own switch.** The Forge is a parts bench. Change the stem, housing, plate, mount, case, keycaps, spring, lube and foam, and hear each change as you type.
- **Works with what you have.** Any Mechvibes sound pack plays in thockyard, and any switch you forge exports as a Mechvibes pack.
- **Free, private, offline.** No account, no subscription, no telemetry, no network requests.

## Features

### 31 mechanical switches

<img src="docs/media/switches.webp" alt="The thockyard switch library laid out like a switch tester: Butterscotch, Deep Cocoa, Marble Run, Ink and Brass, Cloud Nine and more" width="100%">

Signature thock builds, linears, tactiles, clickies, silent switches and vintage boards: a buckling spring, a beam spring, a rubber dome, and a typewriter whose return key rings the bell. Press and hold any switch in the tester to hear it go down and come back up.

### The Forge: build a switch from real parts

<img src="docs/media/forge-navy.webp" alt="The Forge: choose stem, housing, plate, mount, case, keycaps and profile, with a labelled exploded diagram of the switch" width="100%">

Eight parts and three sliders, each pushing the sound the way it would on a real board: POM stems are creamy, PC plates are deep, brass is sharp, foam tightens, lube removes scratch and spring ping. Save it to your library, share it as a one-line code, or export it as a Mechvibes pack.

### Sound that knows where you are

<img src="docs/media/rules.webp" alt="Rules: call detection, quiet hours, a different switch per app, full-screen apps and headphones-only mode" width="100%">

- **On a call?** thockyard notices when another app opens the microphone and plays softer or goes silent until the call ends.
- **A switch per app:** something crisp in your editor, something soft in your notes, nothing at all in Figma.
- **Quiet hours**, **step aside for full-screen games and films**, and **headphones only**.
- **Spatial audio:** left-hand keys play on the left and right-hand keys on the right. Mouse clicks play where your cursor is.
- **Tone pad:** drag one dot between thock and clack and between felt and open, plus a room from booth to hall.
- **Hush anywhere** with <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>K</kbd>. Cycle favourites with <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>]</kbd> and <kbd>[</kbd>. On a Mac, use <kbd>⌘</kbd>+<kbd>⌥</kbd>.

### Fingerprint: how you type

<img src="docs/media/fingerprint.webp" alt="Fingerprint: today's key presses and top speed in a sentence, and a heatmap of the keys you use most" width="100%">

Key presses, top speed, time in the zone, a heatmap of your keyboard and your day hour by hour. thockyard counts *which* keys and *how often*, never what you typed.

### Extras

<img src="docs/media/weather.webp" alt="Living weather: rain, ocean, fire, night, vinyl and brown noise soundscapes" width="100%">

- **Living weather:** rain, ocean, fire, night, vinyl and brown noise, all generated. They follow your pace: the rain gets heavier while you sprint and eases off when you stop to think.
- **Score:** a soft chord follows your typing and every key plays a note that fits it.
- **Just for fun:** ten tuned toys (marimba, kalimba, pixel, bubble...) on their own shelf, for when you want your keyboard to be an instrument.
- **The island:** an optional pill at the top of the screen showing your speed while you type. Off by default.

### Six case finishes

<img src="docs/media/finishes.webp" alt="Case finishes: Graphite, Silver, E-White, Navy and Brass, Lilac and Moss" width="100%">

The app is drawn as a keyboard case on a desk mat, with anodized panels, sculpted keycaps, a dot-matrix display and a rotary volume knob. Pick Graphite, Silver, E-White, Navy & Brass, Lilac or Moss.

## Download

Get the installer for your system from **[Releases](https://github.com/nirajkhetre/thockyard/releases/latest)**:

| System | File | First launch |
|---|---|---|
| **Windows** 10 and 11 | `thockyard-setup-0.1.0-x64.exe`, or the portable `thockyard-portable-0.1.0.exe` | The build isn't code-signed yet, so SmartScreen asks once: **More info → Run anyway**. |
| **Linux** | Installers (`.AppImage`, `.deb`, `.rpm`) come in the next release. For now, [build from source](#build-from-source). | Works on X11 out of the box. On Wayland, see the FAQ. |
| **macOS** 12+ | A `.dmg` comes in the next release. For now, [build from source](#build-from-source). | Allow thockyard in **System Settings → Privacy & Security → Accessibility** so it can hear keys in other apps. |

thockyard lives in the tray (the menu bar on a Mac). Closing the window keeps the sound playing; quit from the tray menu.

## FAQ

<details><summary><b>Does thockyard record or read what I type?</b></summary>

No. It receives key *codes* (which physical key went down) to pick a sound and count presses. It never turns them into text, never stores text, and never sends anything anywhere: the app makes no network requests at all.
</details>

<details><summary><b>Will people on my calls hear the clicks?</b></summary>

By default, no. When another app starts recording from your microphone, thockyard drops to a whisper (or goes silent, if you choose). That works on Windows and Linux; macOS is on the roadmap. The sound plays through your speakers or headphones, never into your microphone.
</details>

<details><summary><b>Does it work with a laptop keyboard or a cheap membrane keyboard?</b></summary>

Yes, that's the point. Any keyboard, any layout. The sound comes from your speakers or headphones.
</details>

<details><summary><b>Can I use Mechvibes sound packs?</b></summary>

Yes. Settings → Sound packs → Import, then pick the folder with the pack's `config.json`. Single-file and multi-file packs both work, including key-up sounds.
</details>

<details><summary><b>Does it work on Linux Wayland?</b></summary>

Yes, with one step. Wayland doesn't let apps listen to the keyboard globally, so on Wayland thockyard reads the input devices directly. That needs your user in the `input` group: `sudo usermod -aG input $USER`, then log out and back in. Until then it only hears X11 apps.
</details>

<details><summary><b>How heavy is it?</b></summary>

With the window closed, about 150 MB of memory on Windows and almost no CPU while you're not typing. Each switch is synthesized once when you pick it, then played from memory.
</details>

<details><summary><b>How is this different from Mechvibes or Klack?</b></summary>

Mechvibes plays recordings from community packs, and thockyard plays those packs too. thockyard's own switches are synthesized from their parts, so you can change a switch part by part in the Forge. It also adds rules (calls, per-app, quiet hours, full screen, headphones only), spatial audio, stats and living weather. It's free and open source, and it runs on Windows, Linux and macOS.
</details>

## Build from source

You need Node.js 22 or newer.

```sh
git clone https://github.com/nirajkhetre/thockyard
cd thockyard
npm install
npm start
```

| Script | What it does |
|---|---|
| `npm start` | Build the pages and run the app. |
| `npm run dev` | The UI in a browser at localhost:5199, with a mock backend that runs the real sound engine in the page. |
| `npm test` | Render every switch and check it: no silence, NaNs or clipping, the right loudness and brightness, and keystrokes that die away like real ones instead of ringing. |
| `npm run shots` | Run the app muted, type through the real input pipeline, confirm the engine made sound, and screenshot every page into `shots/`. |
| `npm run gif` / `npm run media` | Rebuild the README demo GIF, banner and social preview (needs ffmpeg). |
| `npm run dist:win` · `dist:linux` · `dist:mac` | Installers into `release/`. Pushing a `v*` tag builds all three on GitHub Actions. |

<details><summary><b>How it fits together</b></summary>

```
electron/main.js        tray, windows, hotkeys, rules, stats, pack import and export
electron/input.js       global keys and mouse: uiohook (Windows, macOS, X11) or evdev (Wayland)
electron/foreground.js  which app is in front (Win32 via koffi, xdotool, lsappinfo)
electron/mic.js         is another app recording? (Core Audio on Windows, pactl on Linux)
src/engine/synth.js     the synthesizer: transients, thuds, resonant noise bands, springs, rattle
src/engine/parts.js     Forge parts to synthesis parameters, share codes
src/engine/switches.js  the switch library
src/engine/engine.js    Web Audio playback: voices, tone, room, spatial, limiter
src/engine/ambience.js  living weather          src/engine/score.js  the music layer
src/overlay/            the always-on window: sound engine and island
src/app/                the app UI (React)
site/                   the website (GitHub Pages), with an in-browser sound tester
```
</details>

## Contributing

New switches are the easiest place to start: a switch is about ten lines of parts in [`src/engine/switches.js`](src/engine/switches.js). See [CONTRIBUTING.md](CONTRIBUTING.md). Ideas, bugs and "this switch doesn't sound right" are all welcome in [Issues](https://github.com/nirajkhetre/thockyard/issues).

## Roadmap

- Code-signed builds for Windows and macOS
- Call detection on macOS
- A typing test with your forged switches
- Trackpad haptics on Force Touch Macs
- Typing together: hear a friend's keyboard while you both work (timing only, never which keys)

## License

[MIT](LICENSE). Fonts: [Archivo](https://fonts.google.com/specimen/Archivo) and [Doto](https://fonts.google.com/specimen/Doto), both under the SIL Open Font License.
