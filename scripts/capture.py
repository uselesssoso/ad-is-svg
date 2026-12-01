#!/usr/bin/env python3
"""Verify the two-pane editor and render screenshots, og, and a short demo gif."""

from __future__ import annotations

import http.server
import io
import shutil
import subprocess
import sys
import threading
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
FRAMES = ROOT / "scripts" / "_frames"
PORT = 4178
BASE = f"http://127.0.0.1:{PORT}"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, format, *args):
        pass


def start_server():
    server = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), QuietHandler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server


def wait_fonts(page):
    page.evaluate("() => document.fonts.ready")
    page.wait_for_timeout(120)


def collect_errors(page, bucket):
    page.on("pageerror", lambda exc: bucket.append(f"pageerror: {exc}"))
    page.on(
        "console",
        lambda msg: bucket.append(f"console.{msg.type}: {msg.text}")
        if msg.type in ("error", "warning")
        else None,
    )


def save_png(path: Path, raw: bytes, size: tuple[int, int] | None = None):
    path.parent.mkdir(parents=True, exist_ok=True)
    im = Image.open(io.BytesIO(raw)).convert("RGB")
    if size and im.size != size:
        im = im.resize(size, Image.Resampling.LANCZOS)
    im.save(path, "PNG", optimize=True)
    print(f"wrote {path} {im.size}")
    return im


def launch(p):
    return p.chromium.launch(channel="chrome", args=["--headless=new", "--no-sandbox"])


def bar_height(page):
    return page.evaluate(
        """() => {
          const svg = document.querySelector('#chart svg');
          if (!svg) return [];
          return [...svg.querySelectorAll('rect')].map(r => ({
            x: r.getAttribute('x'),
            y: r.getAttribute('y'),
            h: r.getAttribute('height'),
            fill: r.getAttribute('fill')
          }));
        }"""
    )


def main():
    ASSETS.mkdir(exist_ok=True)
    if FRAMES.exists():
        shutil.rmtree(FRAMES)
    FRAMES.mkdir(parents=True)
    server = start_server()
    failures = []
    errors = []

    try:
        with sync_playwright() as p:
            browser = launch(p)
            context = browser.new_context(
                viewport={"width": 1280, "height": 800},
                device_scale_factor=1,
            )
            context.grant_permissions(["clipboard-read", "clipboard-write"])
            page = context.new_page()
            collect_errors(page, errors)

            page.goto(f"{BASE}/", wait_until="networkidle")
            wait_fonts(page)

            if not page.locator("#source").is_visible():
                failures.append("source editor not visible")
            if not page.locator("#chart svg").is_visible():
                failures.append("chart svg not visible")
            src = page.locator("#source").input_value()
            if "<svg" not in src or "Open tickets" not in src:
                failures.append("default bar chart not loaded into the editor")
            if "height=\"228\"" not in src and 'height="228"' not in src:
                failures.append("expected Thursday bar height 228 in source")

            raw = page.screenshot(type="png")
            save_png(ASSETS / "screenshot.png", raw, (1280, 800))

            # --- editing updates the chart ---
            before = bar_height(page)
            thu = next((r for r in before if r.get("fill") == "#b4472a"), None)
            if not thu or thu["h"] != "228":
                failures.append(f"thursday bar not as expected before edit: {thu}")

            page.locator("#source").evaluate(
                """() => {
                  const ta = document.getElementById('source');
                  ta.value = ta.value.replace(
                    'x="404" y="92" width="56" height="228"',
                    'x="404" y="200" width="56" height="120"'
                  );
                  ta.dispatchEvent(new Event('input', { bubbles: true }));
                }"""
            )
            page.wait_for_timeout(280)
            after = bar_height(page)
            thu2 = next((r for r in after if r.get("fill") == "#b4472a"), None)
            if not thu2 or thu2["h"] != "120":
                failures.append(f"editing source did not update the chart: {thu2}")

            # restore for later tests
            page.locator("#reset").click()
            page.wait_for_timeout(200)
            if bar_height(page) and not any(r.get("h") == "228" and r.get("fill") == "#b4472a" for r in bar_height(page)):
                failures.append("reset did not restore the starter")

            # --- click a bar highlights the code ---
            page.evaluate(
                """() => {
                  const svg = document.querySelector('#chart svg');
                  const bar = [...svg.querySelectorAll('rect')].find(r => r.getAttribute('fill') === '#b4472a');
                  bar.dispatchEvent(new MouseEvent('click', { bubbles: true }));
                }"""
            )
            page.wait_for_timeout(120)
            lit = page.evaluate(
                """() => {
                  const band = document.querySelector('.lit-band');
                  const src = document.getElementById('source').value;
                  const hl = document.getElementById('highlight').innerText;
                  return {
                    hasBand: !!band,
                    bandTop: band ? band.getBoundingClientRect().top : null,
                    sourceHasThu: src.indexOf('height="228"') >= 0,
                    highlightHasThu: hl.indexOf('height="228"') >= 0 || hl.indexOf('height=&quot;228&quot;') >= 0
                  };
                }"""
            )
            print("click highlight", lit)
            if not lit.get("hasBand"):
                failures.append("clicking a bar did not highlight code lines")

            # --- hover in the code highlights the chart ---
            page.evaluate(
                """() => {
                  const ta = document.getElementById('source');
                  const idx = ta.value.indexOf('height="228"');
                  ta.focus();
                  ta.setSelectionRange(idx, idx + 14);
                  ta.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
                }"""
            )
            page.wait_for_timeout(80)
            hot = page.evaluate(
                """() => {
                  const el = document.querySelector('#chart svg .is-hot, #chart svg .is-lit');
                  return el ? { tag: el.localName, fill: el.getAttribute('fill'), h: el.getAttribute('height') } : null;
                }"""
            )
            print("code hover/caret highlight", hot)
            if not hot:
                failures.append("hovering/caret in the code did not highlight a chart element")

            # --- invalid SVG keeps last good render ---
            last_h = bar_height(page)
            page.locator("#source").evaluate(
                """() => {
                  const ta = document.getElementById('source');
                  ta.value = ta.value + '\\n<not-closed';
                  ta.dispatchEvent(new Event('input', { bubbles: true }));
                }"""
            )
            page.wait_for_timeout(280)
            status = page.locator("#status").inner_text().strip()
            still = bar_height(page)
            if not status:
                failures.append("invalid SVG did not show an error")
            thu_still = next((r for r in still if r.get("fill") == "#b4472a"), None)
            if not thu_still or thu_still["h"] != "228":
                failures.append(f"invalid SVG replaced the last good render: {thu_still}")
            print("invalid status:", status)

            # restore
            page.locator("#reset").click()
            page.wait_for_timeout(200)

            # --- exports ---
            page.locator("#copy").click()
            page.wait_for_timeout(120)
            copied = page.evaluate("() => navigator.clipboard.readText()")
            if "<svg" not in copied or "Open tickets" not in copied:
                failures.append("copy SVG did not put the source on the clipboard")

            with page.expect_download() as di:
                page.locator("#download-svg").click()
            download = di.value
            name = download.suggested_filename
            body = Path(download.path()).read_text(encoding="utf-8")
            if "<svg" not in body:
                failures.append(f"downloaded SVG was empty ({name})")
            print("download svg", name, len(body))

            with page.expect_download() as di:
                page.locator("#download-png").click()
            png_dl = di.value
            png_path = png_dl.path()
            im = Image.open(png_path)
            if im.size[0] < 600 or im.format != "PNG":
                failures.append(f"downloaded PNG looks wrong: {im.size} {im.format}")
            print("download png", png_dl.suggested_filename, im.size)

            # --- tabs ---
            page.locator('.tabs button[data-starter="line"]').click()
            page.wait_for_timeout(200)
            if "Inbox at 6pm" not in page.locator("#source").input_value():
                failures.append("line tab did not load its SVG")
            if not page.locator("#chart svg circle").count():
                failures.append("line chart has no points")
            page.locator('.tabs button[data-starter="donut"]').click()
            page.wait_for_timeout(200)
            if "A Friday" not in page.locator("#source").input_value():
                failures.append("donut tab did not load")
            page.locator('.tabs button[data-starter="diagram"]').click()
            page.wait_for_timeout(200)
            if "Rework" not in page.locator("#source").input_value():
                failures.append("diagram tab did not load")
            page.locator('.tabs button[data-starter="bar"]').click()
            page.wait_for_timeout(200)

            # --- mobile 390 ---
            context.close()
            mobile = browser.new_context(
                viewport={"width": 390, "height": 844},
                device_scale_factor=2,
                is_mobile=True,
            )
            page = mobile.new_page()
            collect_errors(page, errors)
            page.goto(f"{BASE}/", wait_until="networkidle")
            wait_fonts(page)
            raw = page.screenshot(type="png")
            save_png(ASSETS / "screenshot-mobile.png", raw, (390, 844))
            if not page.locator("#chart svg").is_visible():
                failures.append("mobile chart not visible")
            if not page.locator("#source").is_visible():
                # may be below the fold; still in the document, check box
                box = page.locator("#source").bounding_box()
                if not box:
                    failures.append("mobile source editor missing")
            mobile.close()

            # --- file:// ---
            file_url = ROOT.joinpath("index.html").resolve().as_uri()
            file_ctx = browser.new_context(viewport={"width": 800, "height": 600})
            page = file_ctx.new_page()
            file_errors = []
            collect_errors(page, file_errors)
            page.goto(file_url, wait_until="networkidle")
            wait_fonts(page)
            if not page.locator("#chart svg").is_visible():
                failures.append("file:// chart not visible")
            hard_file = [e for e in file_errors if e.startswith("pageerror") or e.startswith("console.error")]
            if hard_file:
                failures.extend(["file:// " + e for e in hard_file])
            file_ctx.close()

            # --- og.png: composed two-pane at 1200x630 ---
            og_ctx = browser.new_context(viewport={"width": 1200, "height": 630}, device_scale_factor=1)
            page = og_ctx.new_page()
            page.goto(f"{BASE}/", wait_until="networkidle")
            wait_fonts(page)
            page.evaluate(
                """() => {
                  document.querySelector('.foot').style.display = 'none';
                }"""
            )
            raw = page.screenshot(type="png")
            save_png(ROOT / "og.png", raw, (1200, 630))
            og_ctx.close()

            # --- demo gif: edit a number, click a bar ---
            demo = browser.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
            page = demo.new_page()
            page.goto(f"{BASE}/", wait_until="networkidle")
            wait_fonts(page)

            def shot(name):
                path = FRAMES / f"{name}.png"
                page.screenshot(path=path, type="png")
                return path

            frames = [shot("d00"), shot("d01")]

            # scroll the editor to the bars if needed, then type a new height
            page.evaluate(
                """() => {
                  const ta = document.getElementById('source');
                  const needle = 'height="228"';
                  const i = ta.value.indexOf(needle);
                  ta.focus();
                  ta.setSelectionRange(i + 8, i + 11);
                  const line = ta.value.slice(0, i).split('\\n').length;
                  const lh = parseFloat(getComputedStyle(ta).lineHeight) || 20;
                  ta.scrollTop = Math.max(0, (line - 6) * lh);
                  ta.dispatchEvent(new Event('scroll'));
                }"""
            )
            page.wait_for_timeout(150)
            frames.append(shot("d02"))

            # step the height 228 -> 2 -> 20 -> 120, and fix y to sit on the axis
            steps = [("2", None), ("20", None), ("120", "200")]
            for text, y in steps:
                page.evaluate(
                    """([text, y]) => {
                      const ta = document.getElementById('source');
                      let v = ta.value;
                      v = v.replace(/x="404" y="\\d+" width="56" height="\\d+"/, 
                        'x="404" y="' + (y || '92') + '" width="56" height="' + text + '"');
                      ta.value = v;
                      const i = v.indexOf('height="' + text + '"');
                      ta.setSelectionRange(i + 8, i + 8 + text.length);
                      ta.dispatchEvent(new Event('input', { bubbles: true }));
                    }""",
                    [text, y],
                )
                page.wait_for_timeout(260)
                frames.append(shot(f"d1{text}"))

            page.wait_for_timeout(200)
            frames.append(shot("d20"))

            # click Monday bar (first ink bar, x=116)
            page.evaluate(
                """() => {
                  const svg = document.querySelector('#chart svg');
                  const bar = [...svg.querySelectorAll('rect')].find(r => r.getAttribute('x') === '116');
                  bar.dispatchEvent(new MouseEvent('click', { bubbles: true }));
                }"""
            )
            page.wait_for_timeout(200)
            frames += [shot("d30"), shot("d31"), shot("d32")]
            demo.close()

            cropped = []
            for i, frame in enumerate(frames):
                im = Image.open(frame).convert("RGB").resize((960, 600), Image.Resampling.LANCZOS)
                out = FRAMES / f"gif_{i:02d}.png"
                im.save(out)
                cropped.append(out)

            # ~10s: n frames at 5/4 fps would be long; use ~1 fps for ~10 frames ≈ 10s
            try:
                pal = FRAMES / "palette.png"
                subprocess.check_call(
                    [
                        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
                        "-framerate", "1",
                        "-i", str(FRAMES / "gif_%02d.png"),
                        "-vf", "palettegen=max_colors=48:stats_mode=diff",
                        str(pal),
                    ]
                )
                subprocess.check_call(
                    [
                        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
                        "-framerate", "1",
                        "-i", str(FRAMES / "gif_%02d.png"),
                        "-i", str(pal),
                        "-lavfi", "paletteuse=dither=bayer:bayer_scale=5",
                        "-loop", "0",
                        str(ASSETS / "demo.gif"),
                    ]
                )
                print("wrote gif with ffmpeg", (ASSETS / "demo.gif").stat().st_size, "frames", len(cropped))
            except Exception as exc:
                print("ffmpeg failed", exc)
                images = [Image.open(p).convert("P", palette=Image.Palette.ADAPTIVE, colors=48) for p in cropped]
                images[0].save(
                    ASSETS / "demo.gif",
                    save_all=True,
                    append_images=images[1:],
                    duration=1000,
                    loop=0,
                    optimize=True,
                    disposal=2,
                )
                print("wrote fallback gif", (ASSETS / "demo.gif").stat().st_size)

            browser.close()

            hard = [
                e
                for e in errors
                if (e.startswith("pageerror") or e.startswith("console.error"))
                and "Download the React DevTools" not in e
                and "favicon" not in e.lower()
            ]
            if hard:
                print("browser errors:")
                for e in hard:
                    print(" ", e)
                failures.extend(hard)
            elif errors:
                print("browser messages (non-fatal):")
                for e in errors:
                    print(" ", e)

    finally:
        server.shutdown()

    if failures:
        print("FAILURES:")
        for f in failures:
            print(" -", f)
        sys.exit(1)
    print("all checks passed")


if __name__ == "__main__":
    main()
