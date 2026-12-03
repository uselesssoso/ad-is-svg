# useless-charts

The picture is the SVG.

![SVG code on the left, a rendered poster on the right](assets/screenshot.png)

![Switch a template, edit a word, see the picture follow](assets/demo.gif)

A small two-pane page: the actual SVG on the left, the picture on the right, live-linked both ways. The starters are ad creatives — a landscape post, a square poster, a web banner, a quote card, a product feature, an animated ad — and a few charts if you still want one. Change a word, a color, or a number in the code and the picture follows. Click an element and the matching lines light up. Drag a bar, a button, or a line of type if you want; the code updates.

There is no library and no build step. The starters are ordinary, readable SVG. Copy or download the file, or a PNG at the template’s real size. An animated starter can be saved as a GIF. A share link can hold the SVG in the URL hash (deflated). Everything runs in the tab.

Part of the useless things, with [fortune-japan](https://github.com/uselesssoso/fortune-japan), [excuse-generator](https://github.com/uselesssoso/excuse-generator), and [look-busy](https://github.com/uselesssoso/look-busy).

## How to use

1. Open the page. You get a landscape post, in SVG, already in the editor.
2. Edit the code. The picture updates as you type. Invalid SVG keeps the last good picture, glitches briefly, and shows a short error.
3. Switch templates from the tabs. Ads first, then charts. Reset restores the current starter.
4. Click an element in the picture to find it in the code. Hover a line of code to see it in the picture.
5. Copy SVG, download SVG or PNG, or copy a link. If the SVG moves, download a GIF.

## Run locally

Open `index.html`, or from this folder:

```bash
python3 -m http.server 4173
```

Then visit `http://localhost:4173`.

## Live

<https://uselesssoso.github.io/useless-charts/>

Served by GitHub Pages straight from `main`. No build step, no backend, no tracking.

## License

[MIT](LICENSE) © uselesssoso

Courier Prime is included under the [SIL Open Font License](fonts/OFL.txt). Anton is included under the [SIL Open Font License](fonts/anton-OFL.txt).

Made by [@uselesssoso](https://github.com/uselesssoso)
