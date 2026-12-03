#!/usr/bin/env python3
"""Render screenshots, og.png, and a short demo gif for useless-charts."""

from __future__ import annotations

import http.server
import shutil
import subprocess
import sys
import threading
import time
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


def launch(p):
    return p.chromium.launch(
        executable_path="/usr/bin/google-chrome",
        args=["--headless=new", "--no-sandbox"],
    )


def wait_settled(page, ms=3200):
    page.evaluate("() => document.fonts.ready")
    page.wait_for_selector("#chart svg")
    page.wait_for_timeout(ms)


def main():
    ASSETS.mkdir(parents=True, exist_ok=True)
    shutil.rmtree(FRAMES, ignore_errors=True)
    FRAMES.mkdir(parents=True, exist_ok=True)
    server = start_server()
    errors: list[str] = []

    with sync_playwright() as p:
        browser = launch(p)

        desk = browser.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
        page = desk.new_page()
        page.on("pageerror", lambda exc: errors.append(f"pageerror: {exc}"))
        page.on(
            "console",
            lambda msg: errors.append(f"console.{msg.type}: {msg.text}")
            if msg.type in ("error", "warning")
            else None,
        )
        page.goto(f"{BASE}/index.html", wait_until="load")
        wait_settled(page)
        page.screenshot(path=str(ASSETS / "screenshot.png"), type="png")
        Image.open(ASSETS / "screenshot.png").convert("RGB").save(
            ASSETS / "screenshot.png", "PNG", optimize=True
        )
        print("wrote", ASSETS / "screenshot.png")
        desk.close()

        mobile = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        page = mobile.new_page()
        page.goto(f"{BASE}/index.html", wait_until="load")
        wait_settled(page)
        raw = Path("/tmp/uc-mobile.png")
        page.screenshot(path=str(raw), type="png")
        Image.open(raw).convert("RGB").resize((390, 844), Image.Resampling.LANCZOS).save(
            ASSETS / "screenshot-mobile.png", "PNG", optimize=True
        )
        print("wrote", ASSETS / "screenshot-mobile.png")
        mobile.close()

        og = browser.new_context(viewport={"width": 1200, "height": 630}, device_scale_factor=1)
        page = og.new_page()
        page.goto(f"{BASE}/index.html", wait_until="load")
        wait_settled(page)
        page.screenshot(path=str(ROOT / "og.png"), type="png")
        Image.open(ROOT / "og.png").convert("RGB").resize((1200, 630), Image.Resampling.LANCZOS).save(
            ROOT / "og.png", "PNG", optimize=True
        )
        print("wrote", ROOT / "og.png")
        og.close()

        # Short ads demo: intro, then cycle templates.
        demo = browser.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
        page = demo.new_page()
        page.goto(f"{BASE}/index.html", wait_until="load")
        t0 = time.time()
        events = [
            (3.2, lambda: page.click('[data-starter="square"]')),
            (4.5, lambda: page.click('[data-starter="banner"]')),
            (5.7, lambda: page.click('[data-starter="quote"]')),
            (6.9, lambda: page.click('[data-starter="feature"]')),
            (8.2, lambda: page.click('[data-starter="animated"]')),
        ]
        ei = 0
        stamps = []
        while True:
            t = time.time() - t0
            if t > 10.4:
                break
            while ei < len(events) and t >= events[ei][0]:
                events[ei][1]()
                ei += 1
            path = FRAMES / f"f{len(stamps):04d}.png"
            page.screenshot(path=str(path), type="png")
            stamps.append(time.time() - t0)
        demo.close()
        browser.close()

    list_path = FRAMES / "list.txt"
    with list_path.open("w") as f:
        for i, s in enumerate(stamps):
            d = (stamps[i + 1] - s) if i + 1 < len(stamps) else 0.1
            f.write(f"file 'f{i:04d}.png'\nduration {d:.4f}\n")
        f.write(f"file 'f{len(stamps) - 1:04d}.png'\n")

    mp4 = FRAMES / "demo.mp4"
    gif = ASSETS / "demo.gif"
    subprocess.run(
        [
            "ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-i", str(list_path),
            "-vf", "fps=12,scale=960:-2,format=yuv420p",
            "-c:v", "libx264", "-crf", "22", str(mp4),
        ],
        check=True,
        cwd=FRAMES,
    )
    subprocess.run(
        [
            "ffmpeg", "-y", "-loglevel", "error", "-i", str(mp4),
            "-vf",
            "fps=10,scale=960:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=80:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5",
            str(gif),
        ],
        check=True,
    )
    size = gif.stat().st_size
    print(f"wrote {gif} {size} bytes ({size / 1024 / 1024:.2f} MB), frames {len(stamps)}")
    if size >= 5 * 1024 * 1024:
        print("WARNING: demo.gif is over 5MB", file=sys.stderr)
        sys.exit(1)

    shutil.rmtree(FRAMES, ignore_errors=True)
    server.shutdown()

    if errors:
        print("console errors during capture:")
        print("\n".join(errors))
        sys.exit(1)
    print("capture ok")


if __name__ == "__main__":
    main()
