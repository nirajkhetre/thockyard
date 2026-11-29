# Contributing to thockyard

Thanks for wanting to make it sound better. Small, focused pull requests are easiest to review.

## Set up

```sh
npm install
npm start        # build and run the app
npm test         # must say ALL GOOD before you open a pull request
```

`npm run dev` opens the UI in a browser with a mock backend that runs the real sound engine, which is the quickest way to work on the interface.

## Add a switch

A switch is a set of parts in [`src/engine/switches.js`](src/engine/switches.js):

```js
sw('my-switch', 'My Switch', 'linear', '#7cc4a4', 'One line that says what it sounds like.',
  { type: 'linear', stem: 'pom', housing: 'nylon', plate: 'fr4', mount: 'gasket', case: 'alu',
    caps: 'pbt', profile: 'cherry', spring: 0.45, lube: 0.9, foam: 0.7 }),
```

- Parts and what they do are in [`src/engine/parts.js`](src/engine/parts.js). The quickest way to find a combination is to build it in the Forge, then copy the parts.
- The optional last argument nudges the synthesis directly (`{ travel: 3.2 }`, `{ bump: 0.75 }`, `{ clickF: 3500 }`). Use it sparingly.
- Families: `signature`, `linear`, `tactile`, `clicky`, `silent`, `vintage`. Tuned instruments go in `playful`, which is the "Just for fun" shelf.
- Run `npm test`. It checks that every switch renders with no silence, NaNs or clipping, and that it dies away within 90 ms like a real keystroke. Vintage switches and unlubed ones may ring longer on purpose.

## Report a sound

Sound is the whole point, and it's subjective. If a switch sounds wrong, open a **Sound feedback** issue: name the switch, your speakers or headphones, and what's off (too sharp, too dull, too quiet, rings, sounds fake). A link to a recording of the real switch you're comparing against helps a lot.

## Code style

- Plain JavaScript (ES modules), React for the app UI, no TypeScript build step.
- Keep the engine (`src/engine/`) free of DOM and Electron code: `synth.js`, `parts.js` and `bank.js` run in Node for the tests.
- Comments say why, not what.
- Privacy rules are not negotiable: never read characters or text, never read window titles or contents, and never make a network request from the app.

## Pictures

`npm run shots` screenshots every page into `shots/`. `npm run gif` and `npm run media` rebuild the README demo, banner and social preview (they need ffmpeg). Commit only what lands in `docs/media/`.

## Website

The site in `site/` (GitHub Pages) uses the same sound engine as the app. `npm run site:preview` builds it and serves it at localhost:5198/thockyard/. `npm run site:deploy` publishes it to the `gh-pages` branch; maintainers can also run the **site** workflow from the Actions tab.

## Releases

Bump `version` in `package.json`, add the changes to `CHANGELOG.md`, then tag `vX.Y.Z` and push the tag. GitHub Actions builds Windows, Linux and macOS installers and opens a draft release.
