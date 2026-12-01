# useless-charts

The chart is the SVG.

![SVG code on the left, the rendered chart on the right](assets/screenshot.png)

![Edit a number, click a bar, see the matching lines](assets/demo.gif)

A small two-pane page: the actual SVG on the left, the picture on the right, live-linked both ways. Change a number, a color, or a label in the code and the chart follows. Click a bar, a slice, or a point and the matching lines in the code light up. Hover in the code and the element in the chart lights up. Drag a bar or a point if you want; the code updates.

There is no chart library and no build step. The starters are ordinary, readable SVG. Copy or download the file, or a PNG. A share link can hold the SVG in the URL hash (deflated). Everything runs in the tab.

Part of the useless things, with [fortune-japan](https://github.com/uselesssoso/fortune-japan), [excuse-generator](https://github.com/uselesssoso/excuse-generator), and [look-busy](https://github.com/uselesssoso/look-busy).

## How to use

1. Open the page. You get a bar chart, in SVG, already in the editor.
2. Edit the code. The chart updates as you type. Invalid SVG keeps the last good picture and shows a short error.
3. Switch to a line, a donut, or a small diagram from the tabs. Reset restores the current starter.
4. Click an element in the chart to find it in the code. Hover a line of code to see it in the chart.
5. Copy SVG, download SVG or PNG, or copy a link.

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

Courier Prime is included under the [SIL Open Font License](fonts/OFL.txt).

Made by [@uselesssoso](https://github.com/uselesssoso)
