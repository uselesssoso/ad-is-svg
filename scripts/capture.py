#!/usr/bin/env python3
"""Render screenshots, a short demo GIF, and exercise the page in Chromium."""

from __future__ import annotations

import http.server
import os
import shutil
import sys
import threading
import time
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
FRAMES = ROOT / "scripts" / "_frames"
PORT = 4173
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


def collect_errors(page):
    errors = []
    page.on("pageerror", lambda exc: errors.append(f"pageerror: {exc}"))
    page.on("console", lambda msg: errors.append(f"console.{msg.type}: {msg.text}") if msg.type in ("error", "warning") else None)
    return errors


def save_png(path: Path, raw: bytes, size: tuple[int, int] | None = None):
    path.parent.mkdir(parents=True, exist_ok=True)
    im = Image.open(__import__("io").BytesIO(raw)).convert("RGB")
    if size and im.size != size:
        im = im.resize(size, Image.Resampling.LANCZOS)
    im.save(path, "PNG", optimize=True)
    print(f"wrote {path} {im.size}")
    return im


def write_gif(frames: list[Path], dest: Path, duration_ms: int = 380):
    images = [Image.open(p).convert("P", palette=Image.Palette.ADAPTIVE, colors=64) for p in frames]
    dest.parent.mkdir(parents=True, exist_ok=True)
    images[0].save(
        dest,
        save_all=True,
        append_images=images[1:],
        duration=duration_ms,
        loop=0,
        optimize=True,
        disposal=2,
    )
    print(f"wrote {dest} ({len(frames)} frames, {dest.stat().st_size} bytes)")


def main():
    ASSETS.mkdir(exist_ok=True)
    if FRAMES.exists():
        shutil.rmtree(FRAMES)
    FRAMES.mkdir(parents=True)

    server = start_server()
    failures = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(channel="chrome", args=["--headless=new", "--no-sandbox"])
            errors = []

            # --- functional checks ---
            context = browser.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
            page = context.new_page()
            errs = collect_errors(page)
            page.goto(f"{BASE}/?preset=workday", wait_until="networkidle")
            wait_fonts(page)

            title = page.locator("#title-input")
            assert title.input_value() == "Where my workday went", title.input_value()
            svg_title = page.locator("#figure svg title")
            assert svg_title.text_content() == "Where my workday went"

            # shuffle
            before = title.input_value()
            page.click("#shuffle")
            page.wait_for_timeout(80)
            after = title.input_value()
            if after == before:
                failures.append("shuffle did not change the title")
            shuffled_title = after

            # edit a label in the table
            label = page.locator('input[data-row-field="label"][data-row-index="0"]')
            label.fill("Edited label")
            page.wait_for_timeout(40)
            source = page.locator("#source").inner_text()
            if "Edited label" not in source:
                failures.append("editing a label did not update the SVG source")

            # add and remove a row
            rows_before = page.locator("#row-body tr").count()
            page.click("#add-row")
            page.wait_for_timeout(40)
            rows_plus = page.locator("#row-body tr").count()
            if rows_plus != rows_before + 1:
                failures.append(f"add row failed: {rows_before} -> {rows_plus}")
            page.locator("#row-body [data-remove]").last.click()
            page.wait_for_timeout(40)
            rows_after = page.locator("#row-body tr").count()
            if rows_after != rows_before:
                failures.append(f"remove row failed: {rows_plus} -> {rows_after}")

            # switch type
            page.click('button[data-type="pie"]')
            page.wait_for_timeout(40)
            if not page.locator('button[data-type="pie"]').evaluate("el => el.classList.contains('is-on')"):
                failures.append("pie type button did not activate")
            pie_source = page.locator("#source").inner_text()
            if "<path" not in pie_source or 'role="img"' not in pie_source:
                failures.append("pie chart SVG missing path")

            page.click('button[data-type="line"]')
            page.wait_for_timeout(40)
            line_source = page.locator("#source").inner_text()
            if "<path" not in line_source:
                failures.append("line chart SVG missing path")

            page.click('button[data-type="bar"]')
            page.wait_for_timeout(40)

            # click-to-edit on SVG title
            page.locator('#figure text[data-edit="title"]').first.click()
            page.wait_for_timeout(40)
            inline = page.locator(".inline-edit")
            if inline.count() != 1:
                failures.append("clicking SVG title did not open an editor")
            else:
                inline.fill("Clicked title")
                inline.press("Enter")
                page.wait_for_timeout(80)
                if page.locator("#title-input").input_value() != "Clicked title":
                    failures.append("inline SVG edit did not commit")

            # export SVG / PNG
            page.evaluate(
                """() => {
                  window.__downloads = [];
                  const orig = document.createElement.bind(document);
                  // hook after click via playwright download event
                }"""
            )

            with page.expect_download() as dl_info:
                page.click("#dl-svg")
            download = dl_info.value
            svg_path = FRAMES / "export.svg"
            download.save_as(svg_path)
            svg_text = svg_path.read_text()
            if not svg_text.startswith("<svg") or "</svg>" not in svg_text:
                failures.append("downloaded SVG looks wrong")

            with page.expect_download() as dl_info:
                page.click("#dl-png")
            download = dl_info.value
            png_path = FRAMES / "export.png"
            download.save_as(png_path)
            try:
                im = Image.open(png_path)
                if im.size[0] < 100 or im.size[1] < 100:
                    failures.append(f"PNG too small: {im.size}")
                # 2x export of the chart viewBox
                if im.size[0] % 2 != 0:
                    failures.append(f"PNG not 2x? {im.size}")
            except Exception as exc:
                failures.append(f"PNG unreadable: {exc}")

            # copy SVG
            page.context.grant_permissions(["clipboard-read", "clipboard-write"])
            page.click("#copy-svg")
            page.wait_for_timeout(80)
            status = page.locator("#status").inner_text()
            if "Copied" not in status and "copy" not in status.lower():
                # clipboard may still fail in some headless setups; source panel remains
                print("copy status:", status)

            errors.extend(errs)
            context.close()

            # --- desktop screenshot ---
            context = browser.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=2)
            page = context.new_page()
            errs = collect_errors(page)
            page.goto(f"{BASE}/?preset=workday", wait_until="networkidle")
            wait_fonts(page)
            raw = page.screenshot(type="png")
            save_png(ASSETS / "screenshot.png", raw, (1280, 800))
            page.click('button[data-type="pie"]')
            page.wait_for_timeout(80)
            wait_fonts(page)
            save_png(FRAMES / "review-pie.png", page.screenshot(type="png"), (1280, 800))
            page.click('button[data-type="line"]')
            page.wait_for_timeout(80)
            wait_fonts(page)
            save_png(FRAMES / "review-line.png", page.screenshot(type="png"), (1280, 800))
            page.goto(f"{BASE}/?preset=tabs", wait_until="networkidle")
            wait_fonts(page)
            save_png(FRAMES / "review-tabs.png", page.screenshot(type="png"), (1280, 800))
            page.goto(f"{BASE}/?preset=standup", wait_until="networkidle")
            wait_fonts(page)
            save_png(FRAMES / "review-standup.png", page.screenshot(type="png"), (1280, 800))
            page.goto(f"{BASE}/?preset=workday&type=line", wait_until="networkidle")
            wait_fonts(page)
            save_png(FRAMES / "review-workday-line.png", page.screenshot(type="png"), (1280, 800))
            errors.extend(errs)
            context.close()

            # --- mobile screenshot ---
            context = browser.new_context(
                viewport={"width": 390, "height": 844},
                device_scale_factor=2,
                is_mobile=True,
                has_touch=True,
                user_agent=(
                    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) "
                    "AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
                ),
            )
            page = context.new_page()
            errs = collect_errors(page)
            page.goto(f"{BASE}/?preset=workday", wait_until="networkidle")
            wait_fonts(page)
            raw = page.screenshot(type="png", full_page=False)
            save_png(ASSETS / "screenshot-mobile.png", raw, (390, 844))
            errors.extend(errs)
            context.close()

            # --- og card ---
            context = browser.new_context(viewport={"width": 1200, "height": 630}, device_scale_factor=2)
            page = context.new_page()
            errs = collect_errors(page)
            page.goto(f"{BASE}/?card=1&preset=workday", wait_until="networkidle")
            wait_fonts(page)
            raw = page.screenshot(type="png")
            save_png(ROOT / "og.png", raw, (1200, 630))
            errors.extend(errs)
            context.close()

            # --- demo gif frames ---
            context = browser.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
            page = context.new_page()
            page.goto(f"{BASE}/?preset=workday", wait_until="networkidle")
            wait_fonts(page)

            def shot(name):
                path = FRAMES / f"{name}.png"
                page.screenshot(path=path, type="png")
                return path

            frames = []
            frames.append(shot("d00"))
            page.wait_for_timeout(200)
            frames.append(shot("d01"))

            for i, preset in enumerate(("monday", "quick-question", "prompt")):
                page.goto(f"{BASE}/?preset={preset}", wait_until="networkidle")
                wait_fonts(page)
                frames.append(shot(f"d1{i}"))
                page.wait_for_timeout(120)
                frames.append(shot(f"d1{i}b"))

            # back to workday, edit a label
            page.goto(f"{BASE}/?preset=workday", wait_until="networkidle")
            wait_fonts(page)
            frames.append(shot("d20"))
            label = page.locator('input[data-row-field="label"][data-row-index="3"]')
            label.click()
            label.fill("")
            # type slowly for a few frames
            typed = ""
            for ch in "The work itself":
                typed += ch
                label.fill(typed)
                page.wait_for_timeout(30)
            frames.append(shot("d21"))
            page.wait_for_timeout(80)
            frames.append(shot("d22"))

            # switch types
            page.click('button[data-type="pie"]')
            page.wait_for_timeout(160)
            frames.append(shot("d30"))
            page.click('button[data-type="line"]')
            page.wait_for_timeout(160)
            frames.append(shot("d31"))
            page.click('button[data-type="bar"]')
            page.wait_for_timeout(160)
            frames.append(shot("d32"))

            # crop gif to the useful top of the page so motion is readable
            cropped = []
            for i, frame in enumerate(frames):
                im = Image.open(frame).convert("RGB")
                # keep a slightly tighter crop if the lower editor is noisy,
                # but include the chart + type controls: full 1280x800 is fine,
                # maybe crop to 1280x700 to cut empty footer if any.
                box = (0, 0, 1280, 800)
                im = im.crop(box)
                out = FRAMES / f"gif_{i:02d}.png"
                # scale to 960 wide to keep gif small
                im = im.resize((960, 600), Image.Resampling.LANCZOS)
                im.save(out)
                cropped.append(out)

            write_gif(cropped, ASSETS / "demo.gif", duration_ms=520)
            # Prefer a tighter ffmpeg palette when available
            try:
                import subprocess
                pal = FRAMES / "palette.png"
                cmd1 = [
                    "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
                    "-framerate", "2",
                    "-i", str(FRAMES / "gif_%02d.png"),
                    "-vf", "palettegen=max_colors=48:stats_mode=diff",
                    str(pal),
                ]
                cmd2 = [
                    "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
                    "-framerate", "2",
                    "-i", str(FRAMES / "gif_%02d.png"),
                    "-i", str(pal),
                    "-lavfi", "paletteuse=dither=bayer:bayer_scale=5",
                    "-loop", "0",
                    str(ASSETS / "demo.gif"),
                ]
                subprocess.check_call(cmd1)
                subprocess.check_call(cmd2)
                print("rewrote gif with ffmpeg", (ASSETS / "demo.gif").stat().st_size)
            except Exception as exc:
                print("ffmpeg gif skipped:", exc)
            context.close()
            browser.close()

            # console noise
            real_errors = [
                e for e in errors
                if "Download the React DevTools" not in e
                and "favicon" not in e.lower()
            ]
            if real_errors:
                print("browser messages:")
                for e in real_errors:
                    print(" ", e)
                hard = [e for e in real_errors if e.startswith("pageerror") or e.startswith("console.error")]
                if hard:
                    failures.extend(hard)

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
