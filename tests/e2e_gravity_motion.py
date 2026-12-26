"""Headless Chromium E2E verification for the Gravity & Motion 3D Physics Lab."""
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

            page.goto(f"{base_url}/topics/gravity-motion.html", wait_until="domcontentloaded")
            page.wait_for_selector("#loader-overlay.is-hidden", state="attached", timeout=25000)
            page.wait_for_timeout(1200)
            assert_no_overflow(page, "gm-desktop-initial")

            # Verify canvas size
            box = page.locator("#physics-canvas canvas").bounding_box()
            assert box and box["width"] >= 800 and box["height"] >= 500, f"Unexpected canvas box: {box}"

            # 1. Cycle through all 10 experiments and verify title, formula & telemetry update
            exp_buttons = page.locator("#exp-list button")
            exp_count = exp_buttons.count()
            assert exp_count == 10, f"Expected 10 experiments, got {exp_count}"

            seen_titles = set()
            for i in range(exp_count):
                btn = exp_buttons.nth(i)
                btn.click()
                page.wait_for_timeout(450)
                title = page.locator("#exp-title").text_content().strip()
                formula = page.locator("#exp-formula").text_content().strip()
                telemetry = page.locator("#telemetry-host").text_content().strip()
                assert title and title not in seen_titles, f"Duplicate or empty title: {title}"
                seen_titles.add(title)
                assert formula, f"Missing formula for {title}"
                assert telemetry, f"Missing telemetry for {title}"

                slug = btn.get_attribute("data-exp-id") or ""
                if slug == "universal-gravity":
                    page.screenshot(path=str(SHOT_DIR / "gm_gravity.png"))
                elif slug == "orbit":
                    page.wait_for_timeout(700)
                    page.screenshot(path=str(SHOT_DIR / "gm_orbit.png"))
                elif slug == "projectile":
                    page.wait_for_timeout(600)
                    page.screenshot(path=str(SHOT_DIR / "gm_projectile.png"))
                elif slug == "pendulum":
                    page.wait_for_timeout(600)
                    page.screenshot(path=str(SHOT_DIR / "gm_pendulum.png"))
                elif slug == "friction":
                    page.wait_for_timeout(500)
                    page.screenshot(path=str(SHOT_DIR / "gm_friction.png"))

            # 2. Verify playback controls (Pause, Step +, Speed, Reset)
            page.locator("#ctrl-play").click()
            assert page.locator("#ctrl-play").get_attribute("aria-pressed") == "true"
            page.locator("#ctrl-step").click()
            page.wait_for_timeout(150)
            page.locator("#ctrl-speed").select_option("2")
            page.locator("#ctrl-reset").click()
            page.locator("#ctrl-play").click()

            # 3. Verify drag toggle exists and updates in free-fall
            page.locator('#exp-list button[data-exp-id="free-fall"]').click()
            page.wait_for_timeout(300)
            drag_btn = page.locator('#param-host button:has-text("Air Drag")')
            drag_btn.click()
            assert drag_btn.get_attribute("aria-pressed") == "true"

            # 4. Planet Gravity Table modal
            page.locator('button[data-nav="planets"]').click()
            page.wait_for_timeout(350)
            assert page.locator("#modal-overlay").is_visible()
            planet_text = page.locator("#modal-body").text_content()
            for world in ["Earth", "Moon", "Mars", "Jupiter", "Saturn", "Venus", "Mercury"]:
                assert world in planet_text, f"Missing {world} in Planet Gravity Table"
            page.locator("#modal-close").click()

            # 5. Hidden Facts, Glossary, Credits modals
            for nav in ["facts", "glossary", "credits"]:
                page.locator(f'button[data-nav="{nav}"]').click()
                page.wait_for_timeout(300)
                assert page.locator("#modal-overlay").is_visible(), f"{nav} modal did not open"
                page.locator("#modal-close").click()

            # 6. Quiz modal & localStorage completion persistence
            page.locator('button[data-nav="quiz"]').click()
            page.wait_for_timeout(300)
            q_items = page.locator("#modal-body .quiz-card")
            assert q_items.count() >= 3, "Expected at least 3 quiz items"
            for i in range(q_items.count()):
                q_items.nth(i).locator(".quiz-opt").first.click()
            stored = page.evaluate("() => localStorage.getItem('sciencexplor_completed_modules_v1')")
            assert stored and "gravity-motion" in stored, f"Expected gravity-motion saved in localStorage, got: {stored}"
            page.locator("#modal-close").click()

            # 7. Mobile responsive check
            page.locator('#exp-list button[data-exp-id="universal-gravity"]').click()
            page.set_viewport_size({"width": 390, "height": 844})
            page.wait_for_timeout(700)
            assert_no_overflow(page, "gm-mobile")
            page.screenshot(path=str(SHOT_DIR / "gm_mobile.png"))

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
    print("PASS: All Gravity & Motion 3D Physics Lab E2E checks passed (10 experiments, controls, Planet table, quiz, mobile).")


if __name__ == "__main__":
    run()
