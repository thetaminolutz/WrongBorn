# WrongBorn

A home screen web app for the TikTok account [@wrong.born](https://www.tiktok.com/@wrong.born) and the machine that makes its videos.

- **The app** (this folder, served by GitHub Pages): pick a topic and a region or leave it to chance, tap **Copy**, and the Claude chat that makes the videos opens. On the page **Saved** are the finished ones, each with its description to copy and the film to download. At the top are the best posting times for the USA, in German time.
- **The video maker** (`film/`): what Claude follows to turn that prompt into a finished video. Everything about it stands in [film/README.md](film/README.md).

## The app's files

| File | |
|---|---|
| `index.html`, `style.css`, `app.js` | the one screen; the video chat's address and the posting times are at the top of `app.js` |
| `splash.js` | the start animation; also runs drawings outside the page so they reach 120 frames a second |
| `lib/prompt.js` | topics, regions and the prompt |
| `lib/videos.js` | the page Saved; its videos lie on the branch `videos`, which `film/upload.js` fills and which only ever has one commit with the newest twelve |
| `lib/tabs.js`, `lib/menu.js`, `glass.js`, `lib/pour.js`, `lib/squircle.js` | the Liquid Glass |
| `lib/lava.js`, `lib/rainbow.js` | the lava lamp and the colours |
| `sw.js` | works offline, always fresh when online |

After a change to a file, raise the `?v=` behind its name where it is loaded, so that phones fetch it.

Voice: ZONOS3-Mini (Apache-2.0). Fonts in the films: Patrick Hand and EB Garamond (SIL Open Font License). Drawings, music and sounds are made by the code in `film/`.
