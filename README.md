# Window Rain

Rain on glass over a view you choose, with a looping rain recording.

| Desktop | Mobile |
| --- | --- |
| <img src="docs/screenshots/desktop.png" alt="Window Rain on desktop: blurred village pond seen through rain-streaked glass, play button and volume slider centred, photo picker and controls in a bottom bar" width="600"> | <img src="docs/screenshots/mobile.png" alt="Window Rain on a phone: village gate behind rainy glass, play button and volume slider, thumbnails and two-column controls in the bottom bar" width="220"> |

- WebGL drops via [raindrop-fx](https://github.com/SardineFish/raindrop-fx) (MIT, vendored in `vendor/raindrop-fx/`), with a Canvas 2D fallback when WebGL2 is unavailable.
- Three built-in photo views (village pond, lotus garden, village gate), plus your own photo (upload button or drag and drop).
- Endless rain audio: the 34-min track loops if present, otherwise an 82 s public-domain clip crossfaded into a seamless loop; synthesized rain is layered on top as the Rain slider rises.

## Notes

- Tagline: "Sleep, study, unwind. Pick a view; the glass stays wet."
- Drops: raindrop-fx by SardineFish, MIT License (credited here rather than on the page).
- Rotate views: when on, the view changes every 30 s; the active thumbnail shows a progress bar. Picking a view manually restarts the timer.

## Reference

Modelled on [Rainy Mood](https://www.rainymood.com/): a full-screen view seen through a rain-streaked window, with switchable background photos under a persistent raindrop overlay and an endless rain soundtrack. Rainy Mood uses the same raindrop-fx library for its drops. This project is a personal recreation of the effect; it does not use Rainy Mood's name, logo or photos. The only Rainy Mood material is `assets/audio/rain-long.m4a`, a personal copy of its audio that is git-ignored and must not be redistributed.

## Run

Requires Node 16+. No install step; there are no dependencies.

```sh
cd window-rain
npm run dev      # starts http://localhost:5173 and opens the browser
npm start        # same server, without opening the browser
PORT=8080 npm run dev   # use another port
```

The page loads its audio and images over HTTP, so opening `index.html` directly from the file system will not work. `scripts/dev.js` is a small static server with byte-range support so the long audio track streams in every browser.

## Structure

```
index.html            markup
package.json          npm scripts (dev, start)
scripts/dev.js        zero-dependency local dev server
css/style.css         styles
js/app.js             scenes, 2D fallback renderer, raindrop-fx wiring, audio, UI
assets/audio/rain-long.m4a  34-min rain track, played first (personal copy, git-ignored, do not redistribute)
assets/audio/rain.m4a       82 s public-domain fallback, crossfaded into a seamless loop
assets/images/        built-in photo views
vendor/raindrop-fx/   raindrop-fx 1.0.8 browser bundle + LICENSE
docs/screenshots/     README screenshots (desktop 1440x900, mobile 390x844 @2x)
```

## Customize

- Add a photo: put it in `assets/images/` and add `photo('Name','assets/images/file.jpg')` to `SCENES` in `js/app.js`.
- Drop feel: tweak `applyRain()` and the `new RaindropFX({...})` options (see the raindrop-fx README).

## Credits

- Lotus garden photo: Ayumi Kubo on Unsplash.

- Fallback rain recording: "Rain against the window" by cori, public domain, via Wikimedia Commons.
- Raindrop effect: raindrop-fx by SardineFish, MIT License.
