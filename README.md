# Fritz Seitz · Issue 01

[**fritzseitz.com**](https://fritzseitz.com/) is my interactive skate zine. The cover opens a real-time skateboard model. Inside are skate lines, a few public projects, a drum machine, a little skate game and a crispy tofu recipe.

## Open the site

This is a static site. Serve this folder over HTTP so the browser can load the WebGL textures. No build, package manager or keys are needed.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://127.0.0.1:8000/). GitHub Pages publishes the root of `pages`, the default branch. Keep the `CNAME` file in place for the apex domain.

## Controls

- On the cover, choose the skater, computer, guitar, controller or tofu sticker to jump to a story. The skateboard itself opens the 3D model.
- [Deck lab](https://fritzseitz.com/#deck) supports drag, touch and arrow keys. Change the graphic, kickflip the deck or separate the parts with **Explode**. Reset restores the view.
- Arrow keys move between features. Escape closes the current view. Use the backtick key to open the terminal.
- [Music](https://fritzseitz.com/#music) controls the soundtrack. Each pad toggles a step. Sound starts only on request.
- [Night Shift](https://fritzseitz.com/#arcade) uses Space or a tap to ollie. Press P to pause. The best score stays in this browser.
- [Skate](https://fritzseitz.com/#skate) and [Tofu](https://fritzseitz.com/#tofu) have selectors for spots and glazes.

## Source and artwork

- `deck.js` constructs the skateboard and its hardware, and shades them in WebGL 2. The cover uses separately rendered artwork so it loads immediately, even on devices without WebGL.
- `zine.js` handles navigation, the local terminal, session lines and recipe options. `sound.js` synthesizes the music with Web Audio. `arcade.js` draws the game on a 2D canvas.
- The cover and feature art are AI-generated illustrations and photo-style renders. The skaters are illustrative. The three photos in [About](https://fritzseitz.com/#about) are real. Click the stack to flip through them.
- DM Sans and IBM Plex Mono are served locally under their [respective](assets/dm-sans-license.txt) [licenses](assets/plex-mono-license.txt).

## Quick check

```sh
for file in *.js; do node --check "$file" || exit 1; done
```

Before publishing, open the cover on desktop and mobile, inspect both graphics, try the sequencer and game, and check that Back and Escape close a feature.
