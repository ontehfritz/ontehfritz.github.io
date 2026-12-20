# Fritz Seitz · Issue 01

[**fritzseitz.com**](https://fritzseitz.com/) is my personal skate zine. I’m a dad, a skateboarder and a staff software engineer. I make music as [Garbage IN Garbage OUT](https://soundcloud.com/garbageingarbageout).

## Inside the zine

- The cover uses a black-and-white print with spots of colour. The skater, computer, guitar and tofu sticker jump to their stories. Tap **Play tape** for the garage session or the barcode for a full black-and-white photocopy of the zine.
- [About me](https://fritzseitz.com/#about) opens with my kids and me. The family album has six photos with metadata removed. Tap the photos, use the buttons or focus the album and press the left and right arrow keys.
- Tap the block next to [“I’m vegan, tofu is amazing.”](https://fritzseitz.com/#tofu) to spin it. With reduced motion, a tap changes faces instantly.
- [Skate or die!](https://fritzseitz.com/#skate) is about what skating means to me. The cover and three-frame print are AI illustrations based on my portraits. The cover takes its pose from the backside 180 in my garage session.
- [Garage session](https://fritzseitz.com/#session) is a solo edit of five tricks on the same ledge. Watch the whole clip or pick a frame from the contact sheet to replay that trick. English captions are available.
- [Music](https://fritzseitz.com/#music) starts with **Depredated by Corporruption - Orientation to Corporruption**. Choosing a song loads it in SoundCloud and changes the CRT artwork, track number and duration. Use the direct link if the embed is blocked.
- [Software](https://fritzseitz.com/#code) features [demarkus](https://github.com/latebit-io/demarkus) and related projects at [Latebit](https://github.com/latebit-io). Tap the graph to replay the flow of knowledge and metadata through demarkus. The graph stays still with reduced motion enabled.

## Run locally

The site uses static HTML, CSS and JavaScript. Serve the repository root and visit [localhost](http://127.0.0.1:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

GitHub Pages publishes the root of the `pages` branch. Keep `CNAME` and `.nojekyll` in place.

## Update the cover

The cover image in `index.html` and the spot colour layer in `style.css` share the same image URL. When replacing the art, update both URLs and the preload together. The shapes in `assets/spot-ink.svg` and the pen drawings in `assets/cover-sketch.svg` follow the original 1774 × 887 design. Check their alignment and the clickable areas on phone and desktop screens after changing the artwork.

## Update a recording

Each track in `index.html` has a public SoundCloud link, a numeric `data-track` ID, a title and a duration. When changing the opening track, update the first row, the iframe URL and title, and the direct link together. Leave autoplay off on page load. The track links also work without JavaScript.

## Lettering

Garage Ink is the hand-lettered font made for this zine. The [letter shapes](tools/garage_ink.py) include alternate drawings for double letters. After editing the strokes, run `uv run tools/garage_ink.py` to rebuild `assets/garage-ink.woff2`. The site serves the finished font alongside [DM Sans](assets/dm-sans-license.txt) and [IBM Plex Mono](assets/plex-mono-license.txt).
