"""Headless Chromium E2E verification for ScienceXplor 2D + 3D Water Cycle Lab."""
import functools
import http.server
import threading
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SHOT_DIR = ROOT / "tests" / "screenshots"
SHOT_DIR.mkdir(parents=True, exist_ok=True)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):  # noqa: A002
        return

    def handle_one_request(self):
        try:
            super().handle_one_request()
        except (BrokenPipeError, ConnectionResetError):
            return


def start_server():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    httpd.daemon_threads = True
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, port


def assert_no_overflow(page, label):
    overflow = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
    assert overflow <= 1, f"Horizontal overflow on {label}: {overflow}px"


def run():
    httpd, port = start_server()
    base_url = f"http://127.0.0.1:{port}"
    console_errors = []
    page_errors = []
    failed_local = []
    t0 = time.time()

    def log(msg):
        print(f"[+{time.time() - t0:.1f}s] {msg}", flush=True)

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                executable_path="/usr/bin/google-chrome",
                args=[
                    "--no-sandbox",
                    "--use-gl=angle",
                    "--use-angle=swiftshader-webgl",
                    "--enable-webgl",
                    "--enable-unsafe-swiftshader",
                ],
            )
            context = browser.new_context(viewport={"width": 1440, "height": 900})
            page = context.new_page()

            page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
            page.on("pageerror", lambda err: page_errors.append(str(err)))
            page.on(
                "response",
                lambda res: failed_local.append(f"{res.status} {res.url}")
                if res.url.startswith(base_url) and res.status >= 400
                else None,
            )

            page.route("https://fonts.googleapis.com/**", lambda route: route.abort())
            page.route("https://fonts.gstatic.com/**", lambda route: route.abort())

            # 1. Load 3D Water Cycle diorama
            log("1. loading 3D water cycle")
            page.goto(f"{base_url}/topics/water-cycle.html", wait_until="domcontentloaded", timeout=30000)
            page.wait_for_function("() => document.querySelector('#loader-overlay').classList.contains('is-hidden')", timeout=30000)
            page.wait_for_timeout(1400)
            assert_no_overflow(page, "wc-3d-desktop")

            canvas_box = page.locator("#water-canvas canvas").bounding_box()
            assert canvas_box and canvas_box["width"] >= 1000 and canvas_box["height"] >= 600, f"Bad 3D canvas box: {canvas_box}"
            assert page.evaluate("document.querySelectorAll('.scene-pin').length") == 7, "Expected 7 clickable 3D stage pins"
            assert page.evaluate("document.querySelector('#fallback-banner').hidden"), "3D fallback should NOT trigger on WebGL Chromium"
            page.screenshot(path=str(SHOT_DIR / "wc_3d_overview.png"))

            # 2. Stage inspector & MIT SVG illustration
            log("2. stage inspector & MIT SVG")
            page.evaluate("document.querySelector('#stage-rail .rail-btn[data-stage-id=\"evaporation\"]').click()")
            page.wait_for_timeout(1100)
            assert page.evaluate("!document.querySelector('#stage-inspector').hidden"), "Stage inspector should open"
            assert "Evaporation" in page.evaluate("document.querySelector('#stage-inspector .insp-title').textContent")
            svg_ok = page.evaluate(
                "() => { const i = document.querySelector('#stage-inspector .insp-svg-img'); return i && i.complete && i.naturalWidth > 0; }"
            )
            assert svg_ok, "MIT SVG illustration failed to load inside inspector"
            page.screenshot(path=str(SHOT_DIR / "wc_3d_inspector.png"))

            # Pause simulation, navigate stages, verify weather & guided tour
            log("3. weather sliders & guided tour")
            page.evaluate("document.querySelector('#play-pause-btn').click()")
            assert "Play" in page.evaluate("document.querySelector('#play-pause-btn').textContent")
            page.evaluate("document.querySelector('#stage-inspector .insp-foot .btn-pill--primary').click()")
            assert "Transpiration" in page.evaluate("document.querySelector('#stage-inspector .insp-title').textContent")
            page.evaluate("document.querySelector('#stage-inspector .icon-btn').click()")

            page.evaluate("document.querySelector('#toggle-weather').click()")
            assert page.evaluate("!document.querySelector('#weather-panel').hidden")
            page.evaluate("(() => { const el = document.querySelector('#temp-slider'); el.value = '36'; el.dispatchEvent(new Event('input', { bubbles: true })); })()")
            assert "36" in page.evaluate("document.querySelector('#temp-val').textContent")
            page.evaluate("document.querySelector('#toggle-weather').click()")
            page.evaluate("(() => { const el = document.querySelector('#speed-select'); el.value = '1.75'; el.dispatchEvent(new Event('change', { bubbles: true })); })()")

            page.evaluate("document.querySelector('#tour-btn').click()")
            page.evaluate("document.querySelector('#tour-pause-btn').click()")
            assert page.evaluate("!document.querySelector('#tour-card').hidden")
            assert "Step 1 / 10" in page.evaluate("document.querySelector('#tour-step-label').textContent")
            page.evaluate("document.querySelector('#tour-next-btn').click()")
            assert "Step 2 / 10" in page.evaluate("document.querySelector('#tour-step-label').textContent")
            page.evaluate("document.querySelector('#tour-exit-btn').click()")
            assert page.evaluate("document.querySelector('#tour-card').hidden")
            page.evaluate("document.querySelector('#play-pause-btn').click()")

            # 4. 2D Diagram mode (pauses 3D rAF)
            log("4. 2D diagram mode (USGS + Vector SVG)")
            page.evaluate("document.querySelector('#view-2d-btn').click()")
            page.wait_for_timeout(600)
            assert page.evaluate("!document.querySelector('#scene-2d').hidden")
            usgs_ok = page.evaluate(
                "() => { const i = document.querySelector('#scene-2d .d2-img'); return i && i.complete && i.naturalWidth > 300; }"
            )
            assert usgs_ok, "USGS 2D public domain diagram failed to load"
            assert page.evaluate("document.querySelectorAll('.d2-pin').length") == 7, "Expected 7 clickable 2D pins"
            page.screenshot(path=str(SHOT_DIR / "wc_2d_usgs.png"))

            page.locator(".d2-switch-btn", has_text="Vector Cross-Section").click()
            page.wait_for_timeout(600)
            vec_ok = page.evaluate(
                "() => { const i = document.querySelector('#scene-2d .d2-img'); return i && i.complete && i.naturalWidth > 300; }"
            )
            assert vec_ok, "Wikimedia vector SVG diagram failed to load"
            page.screenshot(path=str(SHOT_DIR / "wc_2d_vector.png"))

            # Verify 2D Arrows toggle hides .d2-arrows
            page.locator("#toggle-arrows").click()
            assert not page.locator(".d2-arrows").is_visible(), "2D arrows should hide when Arrows toggle is off"
            page.locator("#toggle-arrows").click()

            # 5. Molecules 3D modal (real h2o.glb)
            log("5. 3D molecule viewer (h2o.glb)")
            page.locator('button[data-nav="molecules"]').click()
            page.wait_for_timeout(1600)
            mol_box = page.locator(".mol-canvas canvas").bounding_box()
            assert mol_box and mol_box["height"] >= 200, f"Molecule canvas collapsed: {mol_box}"
            page.screenshot(path=str(SHOT_DIR / "wc_molecules.png"))
            page.keyboard.press("Escape")

            # 6. Facts, Compare, Glossary, Credits, Quiz
            log("6. facts, compare, glossary, credits, quiz")
            page.locator('button[data-nav="facts"]').click()
            page.wait_for_timeout(300)
            assert page.locator(".dist-row").count() == 5
            assert page.locator(".fact-card").count() == 12
            page.locator(".chip-btn", has_text="Groundwater").click()
            assert page.locator(".fact-card").count() == 2
            page.screenshot(path=str(SHOT_DIR / "wc_facts.png"))
            page.keyboard.press("Escape")

            page.locator('button[data-nav="compare"]').click()
            assert page.locator(".sci-table").count() == 2
            page.keyboard.press("Escape")

            page.locator('button[data-nav="glossary"]').click()
            page.locator(".glossary-search").fill("aquifer")
            assert page.locator(".glossary-item").count() >= 1
            page.keyboard.press("Escape")

            page.locator('button[data-nav="credits"]').click()
            assert "CC BY 4.0" in page.locator("#modal-body").text_content()
            page.keyboard.press("Escape")

            page.locator('button[data-nav="quiz"]').click()
            qi = page.locator(".quiz-item")
            assert qi.count() == 3
            qi.nth(0).locator(".quiz-option").nth(1).click()
            qi.nth(1).locator(".quiz-option").nth(2).click()
            qi.nth(2).locator(".quiz-option").nth(3).click()
            assert "3 / 3" in page.locator(".quiz-summary").text_content()
            saved = page.evaluate("() => JSON.parse(localStorage.getItem('sciencexplor_completed_modules_v1') || '[]')")
            assert "water-cycle" in saved, f"Expected water-cycle persisted, got {saved}"
            page.keyboard.press("Escape")

            # 7. Mobile 390x844 checks
            log("7. mobile 390x844 layout")
            page.set_viewport_size({"width": 390, "height": 844})
            page.wait_for_timeout(400)
            assert_no_overflow(page, "wc-2d-mobile")
            page.screenshot(path=str(SHOT_DIR / "wc_mobile.png"))

            page.evaluate("document.querySelector('#view-3d-btn').click()")
            page.wait_for_timeout(800)
            assert_no_overflow(page, "wc-3d-mobile")

            browser.close()
    finally:
        httpd.shutdown()
        httpd.server_close()

    real_console_errors = [
        err for err in console_errors
        if "fonts.googleapis.com" not in err and "fonts.gstatic.com" not in err and "ERR_FAILED" not in err
    ]

    assert not failed_local, f"Failed local requests: {failed_local}"
    assert not page_errors, f"Uncaught page errors: {page_errors}"
    assert not real_console_errors, f"Console errors (including CSP): {real_console_errors}"
    log("PASS: All Water Cycle 2D+3D Playwright E2E checks passed (zero CSP/console/network errors).")


if __name__ == "__main__":
    run()
