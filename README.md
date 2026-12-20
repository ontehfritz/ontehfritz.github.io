# Fritz Seitz · Issue 01

[**fritzseitz.com**](https://fritzseitz.com/) is my personal skate zine. I’m a dad, a skateboarder and a staff software engineer. I make music as [Garbage IN Garbage OUT](https://soundcloud.com/garbageingarbageout).

## Inside the zine

- The cover layers a photo of me mid-trick over a printed garage backdrop. Tap my desk for code, the Garbage IN Garbage OUT face or the guitar for music, and the tofu sticker for my favourite food. Tap **Play tape** to watch me skate.
- [About me](https://fritzseitz.com/#about) opens with my kids and me. The family album has six photos with metadata removed. Tap the photos, use the buttons or focus the album and press the left and right arrow keys.
- Tap the block next to [“I’m vegan, tofu is amazing.”](https://fritzseitz.com/#tofu) to spin it. With reduced motion, a tap changes faces instantly.
- [Skate or die!](https://fritzseitz.com/#skate) has five of my skate photos. Open any print in the collage or the filmstrip and swipe or use the arrow keys to see the rest.
- [Skate tape](https://fritzseitz.com/#session) starts in the garage. After the heelflip, I ollie up onto the ledge and land an ollie impossible off it. Then it’s outside for a boardslide and pole jam, followed by an ollie up and shuvit. I finish with a wall plant. Pick a frame to replay a trick or line. English captions are available.
- [Music](https://fritzseitz.com/#music) starts with **Depredated by Corporruption - Orientation to Corporruption**. Choosing a song loads it in SoundCloud and changes the CRT artwork, track number and duration. Use the direct link if the embed is blocked.
- [Software](https://fritzseitz.com/#code) features [demarkus](https://github.com/latebit-io/demarkus) and related projects at [Latebit](https://github.com/latebit-io). Tap the graph to replay the flow of knowledge and metadata through demarkus. The graph stays still with reduced motion enabled.

## Run locally

The site uses static HTML, CSS and JavaScript. Serve the repository root and visit [localhost](http://127.0.0.1:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

GitHub Pages publishes the root of the `pages` branch. Keep `CNAME` and `.nojekyll` in place.

## Update the cover

The skater and board are a single photo in `assets/fritz-air.jpg`. The web copy is a lossless JPEG crop with camera metadata removed. The CSS mask in `assets/air-cut.svg` uses the original photo’s coordinates. Keep both shoes and the board together when positioning the cutout.

The AI-edited garage backdrop in `assets/fritz-cover.webp` includes the cutout of my desk. Update its URL in the preload and image in `index.html` and the spot colour layer in `style.css` together. The shapes in `assets/spot-ink.svg` and the pen drawings in `assets/cover-sketch.svg` follow the 1774 × 887 design. The cover and music section share the same `assets/gigo-crt.webp` artwork. Check the cover links on phone and desktop and refresh the sharing preview in `assets/fritz-social.jpg` after changing the artwork.

## Update a recording

Each track in `index.html` has a public SoundCloud link, a numeric `data-track` ID, a title and a duration. When changing the opening track, update the first row, the iframe URL and title, and the direct link together. Leave autoplay off on page load. The track links also work without JavaScript.

## Lettering

Garage Ink is the hand-lettered font made for this zine. The [letter shapes](tools/garage_ink.py) include alternate drawings for double letters. After editing the strokes, run `uv run tools/garage_ink.py` to rebuild `assets/garage-ink.woff2`. The site serves the finished font alongside [DM Sans](assets/dm-sans-license.txt) and [IBM Plex Mono](assets/plex-mono-license.txt).
