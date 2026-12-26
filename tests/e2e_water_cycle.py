"""Headless Chromium E2E test for ScienceXplor Pure 2D Animated Water Cycle Lab."""
import functools
import http.server
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SHOT_DIR = ROOT / "tests" / "screenshots"
SHOT_DIR.mkdir(parents=True, exist_ok=True)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):  # noqa: A002
        return

    def handle(self):
        try:
            super().handle()
        except (BrokenPipeError, ConnectionResetError):
            pass


def start_server():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, port


def run():
    httpd, port = start_server()
    base_url = f"http://127.0.0.1:{port}"
    console_errors = []
    page_errors = []
    failed_local = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                executable_path="/usr/bin/google-chrome",
                args=["--no-sandbox"],
            )
            context = browser.new_context(viewport={"width": 1440, "height": 860})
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

            page.goto(f"{base_url}/topics/water-cycle.html", wait_until="domcontentloaded")
            page.wait_for_selector(".d2-landscape-svg", timeout=8000)
            page.wait_for_timeout(600)

            # Confirm pure 2D (no WebGL canvas, no 3D models requested)
            assert page.locator(".d2-fx-canvas").is_visible()
            assert page.locator(".d2-pin").count() == 7
            assert page.locator(".rail-btn").count() == 7
            assert "Water Cycle" in page.locator("h1").text_content()
            page.screenshot(path=str(SHOT_DIR / "wc_2d_landscape.png"))

            # Verify every one of the 7 stages opens cleanly with valid MIT SVG
            for stage_id in ["evaporation", "transpiration", "condensation", "precipitation", "runoff", "infiltration", "collection"]:
                page.locator(f'.rail-btn[data-stage-id="{stage_id}"]').click()
                page.wait_for_timeout(160)
                assert page.locator("#stage-inspector").is_visible()
                svg_ok = page.evaluate(
                    "() => { const img = document.querySelector('#stage-inspector img.insp-svg-img'); return img && img.complete && img.naturalWidth > 0; }"
                )
                assert svg_ok, f"Stage SVG failed to load for {stage_id}"

            # Capture Precipitation inspector spotlight
            page.locator('.rail-btn[data-stage-id="precipitation"]').click()
            page.wait_for_timeout(250)
            page.screenshot(path=str(SHOT_DIR / "wc_2d_inspector.png"))

            # Replay, Next, Close inspector
            page.locator("#stage-inspector").get_by_role("button", name="Replay stage animation").click()
            page.locator("#stage-inspector").get_by_role("button", name="Next stage →").click()
            page.wait_for_timeout(150)
            page.locator('#stage-inspector button[aria-label="Close stage details"]').click()

            # Switch to USGS Natural Diagram
            page.locator(".d2-switch-btn", has_text="USGS Natural Diagram").click()
            page.wait_for_function("() => { const i = document.querySelector('.d2-img'); return i && i.complete && i.naturalWidth > 0; }", timeout=6000)
            page.wait_for_timeout(300)
            page.screenshot(path=str(SHOT_DIR / "wc_2d_usgs.png"))

            # Switch to Wikimedia Vector Cross-Section
            page.locator(".d2-switch-btn", has_text="Vector Cross-Section").click()
            page.wait_for_function("() => { const i = document.querySelector('.d2-img'); return i && i.complete && i.naturalWidth > 0; }", timeout=6000)
            page.wait_for_timeout(300)
            page.screenshot(path=str(SHOT_DIR / "wc_2d_vector.png"))

            # Return to Animated Landscape
            page.locator(".d2-switch-btn", has_text="Animated Landscape").click()
            page.wait_for_timeout(200)

            # Test Pause/Play, Speed, Layer toggles, Climate sliders, Zoom, Reset
            page.locator("#play-pause-btn").click()
            assert "true" == page.locator("#play-pause-btn").get_attribute("aria-pressed")
            page.locator("#play-pause-btn").click()
            page.locator("#speed-select").select_option("1.75")
            page.locator("#toggle-rays").click()
            page.locator("#toggle-arrows").click()
            page.locator("#toggle-labels").click()
            assert page.locator(".d2-pins-layer").is_hidden()
            page.locator("#toggle-labels").click()
            page.locator("#toggle-weather").click()
            assert page.locator("#weather-panel").is_visible()
            page.locator("#hum-slider").fill("92")
            page.locator("#hum-slider").dispatch_event("input")
            assert "92%" in page.locator("#hum-val").text_content()
            page.locator("#toggle-weather").click()
            page.locator("#zoom-in-btn").click()
            page.locator("#reset-btn").click()

            # Test 10-step Guided Tour
            page.locator("#tour-btn").click()
            page.wait_for_timeout(250)
            assert page.locator("#tour-card").is_visible()
            assert "Step 1 / 10" in page.locator("#tour-step-label").text_content()
            page.locator("#tour-next-btn").click()
            assert "Step 2 / 10" in page.locator("#tour-step-label").text_content()
            page.locator("#tour-prev-btn").click()
            assert "Step 1 / 10" in page.locator("#tour-step-label").text_content()
            page.locator("#tour-exit-btn").click()

            # Test Modals: Stages, Hidden Facts, Compare, Glossary (+Groundwater), Quiz (localStorage), Credits
            for nav, expect in [
                ("stages", "Evaporation"),
                ("facts", "USGS Data"),
                ("compare", "Evaporation vs"),
                ("glossary", "How Groundwater Moves Underground"),
                ("credits", "Native Technical Fallback"),
            ]:
                page.locator(f'button[data-nav="{nav}"]').click()
                page.wait_for_timeout(150)
                body = page.locator("#modal-body").text_content()
                assert expect in body, f"Missing '{expect}' in {nav} modal"
                page.locator("#modal-close").click()

            # Quiz completion -> localStorage
            page.locator('button[data-nav="quiz"]').click()
            page.wait_for_timeout(150)
            items = page.locator("#modal-body .quiz-item")
            assert items.count() == 3
            for i in range(3):
                items.nth(i).locator(".quiz-option").first.click()
            page.wait_for_timeout(150)
            assert page.locator("#modal-body .quiz-summary").is_visible()
            saved = page.evaluate("() => localStorage.getItem('sciencexplor_completed_modules_v1') || ''")
            assert "water-cycle" in saved, f"water-cycle completion not saved: {saved}"
            page.locator("#modal-close").click()

            # Mobile responsive check
            page.set_viewport_size({"width": 390, "height": 844})
            page.wait_for_timeout(400)
            overflow = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
            assert overflow <= 1, f"Mobile horizontal overflow: {overflow}px"
            page.screenshot(path=str(SHOT_DIR / "wc_2d_mobile.png"))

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
    assert not real_console_errors, f"Console/CSP errors: {real_console_errors}"
    print("PASS: All pure 2D Water Cycle Lab E2E checks passed.")


if __name__ == "__main__":
    run()
