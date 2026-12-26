"""Headless Chromium E2E verification for the Photosynthesis 3D Lab."""
import functools
import http.server
import socketserver
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SHOT_DIR = ROOT / "tests" / "screenshots"
SHOT_DIR.mkdir(parents=True, exist_ok=True)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):  # noqa: A002
        return


class ThreadingTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    daemon_threads = True
    allow_reuse_address = True


def start_server():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    httpd = ThreadingTCPServer(("127.0.0.1", 0), handler)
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

            page.goto(f"{base_url}/topics/photosynthesis.html", wait_until="domcontentloaded")
            page.wait_for_selector("#loader-overlay.is-hidden", state="attached", timeout=25000)
            page.wait_for_timeout(1200)
            assert_no_overflow(page, "photo-desktop-plant")

            # Verify WebGL canvas exists and renders non-zero dimensions
            box = page.locator("#photo-canvas canvas").bounding_box()
            assert box and box["width"] >= 800 and box["height"] >= 500, f"Unexpected canvas box: {box}"

            # 1. Whole Plant view
            page.screenshot(path=str(SHOT_DIR / "photo_plant.png"))

            # 2. Interactive equation bar click
            eq_btn = page.locator('#equation-bar button:has-text("6 CO")').first
            eq_btn.click()
            page.wait_for_timeout(350)
            assert page.locator("#inspector").is_visible(), "Inspector should open on equation click"
            assert "Carbon" in page.locator("#insp-title").text_content() or "CO" in page.locator("#insp-title").text_content()
            page.locator("#insp-close").click()

            # 3. Switch to Leaf Cutaway
            page.locator('button[data-view="leaf"]').click()
            page.wait_for_timeout(1100)
            page.screenshot(path=str(SHOT_DIR / "photo_leaf.png"))

            # 4. Switch to Chloroplast view
            page.locator('button[data-view="chloroplast"]').click()
            page.wait_for_timeout(1100)
            page.screenshot(path=str(SHOT_DIR / "photo_chloro.png"))

            # 5. Switch to 3D Molecules view & toggle glucose
            page.locator('button[data-view="molecules"]').click()
            page.wait_for_timeout(800)
            assert page.locator("#molecule-bar").is_visible(), "Molecule bar should be visible"
            glucose_btn = page.locator('#molecule-bar button:has-text("Glucose")')
            glucose_btn.click()
            page.wait_for_timeout(800)
            page.screenshot(path=str(SHOT_DIR / "photo_molecules.png"))

            # Return to plant view
            page.locator('button[data-view="plant"]').click()
            page.wait_for_timeout(500)

            # 6. Experiment Lab limiting-factor modal & slider interaction
            page.locator('button[data-nav="lab"]').click()
            page.wait_for_timeout(400)
            assert page.locator("#modal-overlay").is_visible()
            light_slider = page.locator('#modal-body input[type="range"]').first
            light_slider.fill("0")
            light_slider.dispatch_event("input")
            page.wait_for_timeout(300)
            modal_text = page.locator("#modal-body").text_content()
            assert "0%" in modal_text and "Light" in modal_text, f"Expected 0% Light limiting readout, got: {modal_text[:200]}"
            page.screenshot(path=str(SHOT_DIR / "photo_lab.png"))
            page.locator("#modal-close").click()

            # 7. Guided Tour
            page.locator("#btn-tour").click()
            page.wait_for_timeout(400)
            assert page.locator("#tour-bar").is_visible()
            assert "1/6" in page.locator("#tour-label").text_content()
            page.locator("#tour-next").click()
            page.wait_for_timeout(400)
            assert "2/6" in page.locator("#tour-label").text_content()
            page.locator("#tour-exit").click()

            # 8. Stages (with Wikimedia diagrams), Facts, Glossary, Credits
            for nav in ["stages", "facts", "glossary", "credits"]:
                page.locator(f'button[data-nav="{nav}"]').click()
                page.wait_for_timeout(350)
                assert page.locator("#modal-overlay").is_visible(), f"{nav} modal did not open"
                if nav == "stages":
                    # Confirm both Wikimedia SVG diagrams decode
                    broken = page.evaluate(
                        """() => Array.from(document.querySelectorAll('#modal-body img')).filter(i => !i.complete || i.naturalWidth === 0).map(i => i.src)"""
                    )
                    assert not broken, f"Broken diagrams in Stages modal: {broken}"
                page.locator("#modal-close").click()

            # 9. Pause / Reset / Labels controls
            page.locator("#ctrl-play").click()
            assert page.locator("#ctrl-play").get_attribute("aria-pressed") == "true"
            page.locator("#ctrl-play").click()
            page.locator("#ctrl-labels").click()
            assert page.locator("#ctrl-labels").get_attribute("aria-pressed") == "false"
            page.locator("#ctrl-labels").click()
            page.locator("#ctrl-reset").click()

            # 10. Quiz modal & localStorage completion persistence
            page.locator('button[data-nav="quiz"]').click()
            page.wait_for_timeout(300)
            q_items = page.locator("#modal-body .quiz-card")
            assert q_items.count() >= 3, "Expected at least 3 quiz items"
            for i in range(q_items.count()):
                q_items.nth(i).locator(".quiz-opt").first.click()
            stored = page.evaluate("() => localStorage.getItem('sciencexplor_completed_modules_v1')")
            assert stored and "photosynthesis" in stored, f"Expected photosynthesis saved in localStorage, got: {stored}"
            page.locator("#modal-close").click()

            # 11. Mobile responsive check
            page.set_viewport_size({"width": 390, "height": 844})
            page.wait_for_timeout(700)
            assert_no_overflow(page, "photo-mobile")
            page.screenshot(path=str(SHOT_DIR / "photo_mobile.png"))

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
    assert not real_console_errors, f"Console errors: {real_console_errors}"
    print("PASS: All Photosynthesis 3D Lab E2E checks passed (4 views, equation, limiting-factor lab, tour, diagrams, quiz, mobile).")


if __name__ == "__main__":
    run()
