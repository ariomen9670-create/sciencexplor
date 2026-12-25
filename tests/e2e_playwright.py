"""Headless Chromium E2E verification for ScienceXplor."""
import functools
import http.server
import os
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


def start_server():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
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

            # Abort external font requests so offline/restricted sandboxes don't slow or fail test
            page.route("https://fonts.googleapis.com/**", lambda route: route.abort())
            page.route("https://fonts.gstatic.com/**", lambda route: route.abort())

            # 1. Desktop home load & visual check
            page.goto(f"{base_url}/index.html", wait_until="networkidle")
            page.wait_for_timeout(1100)
            assert_no_overflow(page, "desktop-home")

            assert page.locator(".card").count() == 10, "Expected 10 carousel cards"
            assert page.locator(".topic-tile").count() == 10, "Expected 10 directory tiles"

            # Check carousel card enlarged dimensions
            card_box = page.locator(".card").first.bounding_box()
            assert card_box and card_box["width"] >= 260, f"Card width too small: {card_box}"

            # Force scroll through lazy images so every image decodes and verifies
            page.locator("#topics").scroll_into_view_if_needed()
            page.wait_for_timeout(500)
            page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
            page.wait_for_timeout(500)
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(300)

            broken_imgs = page.evaluate(
                """() => Array.from(document.querySelectorAll('img')).filter(i => !i.complete || i.naturalWidth === 0).map(i => i.src)"""
            )
            assert not broken_imgs, f"Broken images: {broken_imgs}"

            # Verify desktop hero + catalog screenshots
            page.screenshot(path=str(SHOT_DIR / "desktop_hero.png"))
            page.locator("#topics").scroll_into_view_if_needed()
            page.wait_for_timeout(300)
            page.screenshot(path=str(SHOT_DIR / "desktop_catalog.png"))

            # 2. Test interactive controls: filter group, dimmed a11y, search, empty state, reset, carousel arrows, motion toggle
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(150)

            # Verify strict CSP did not strip object-position on human-body card/tile
            hb_pos = page.evaluate("() => getComputedStyle(document.querySelector('.card[data-topic-id=\"human-body\"] .card-img')).objectPosition")
            assert hb_pos == "50% 18%", f"Expected human-body objectPosition '50% 18%', got '{hb_pos}'"

            page.locator('button[data-filter="Space & Physics"]').click()
            assert page.locator(".topic-tile:visible").count() == 5, "Expected 5 Space & Physics tiles"
            assert page.locator(".card.is-dimmed").count() == 5, "Expected 5 dimmed carousel cards"
            assert page.locator('.card.is-dimmed[tabindex="-1"][aria-hidden="true"]').count() == 5, "Dimmed cards must be removed from tab order"

            page.locator('button[data-filter="Earth & Life"]').click()
            assert page.locator(".topic-tile:visible").count() == 5, "Expected 5 Earth & Life tiles"

            page.locator('button[data-filter="All"]').click()
            assert page.locator(".topic-tile:visible").count() == 10, "Expected 10 tiles for All"

            page.locator("#carousel-next").click()
            page.locator("#carousel-prev").click()
            page.locator("#motion-toggle").click()
            assert page.locator("#motion-toggle").get_attribute("aria-pressed") == "true"
            assert "Resume" in page.locator("#motion-toggle").text_content()

            page.locator("#topic-search").fill("dna")
            assert page.locator(".topic-tile:visible").count() == 1, "Search 'dna' should match 1 tile"
            page.locator("#topic-search").fill("chloroplasts")
            assert page.locator(".topic-tile:visible").count() == 1, "Visible text search 'chloroplasts' should match Photosynthesis"
            page.locator("#topic-search").fill("nonexistentxyz")
            assert page.locator(".topic-tile:visible").count() == 0, "Expected 0 matches"
            assert page.locator("#empty-state").is_visible(), "Expected empty state visible"
            page.locator("#reset-filters").click()
            assert page.locator(".topic-tile:visible").count() == 10, "Reset should restore all 10 tiles"

            # 3. Topic page navigation, CSP margins & interactive quiz persistence
            page.goto(f"{base_url}/topics/water-cycle.html", wait_until="networkidle")
            page.wait_for_timeout(300)
            assert_no_overflow(page, "desktop-topic-water-cycle")
            fig_margin = page.evaluate("() => getComputedStyle(document.querySelector('.topic-hero-media')).margin")
            assert fig_margin == "0px", f"Expected figure margin 0px, got {fig_margin}"
            quiz_sub_mb = page.evaluate("() => getComputedStyle(document.querySelector('.quiz-header .section-sub')).marginBottom")
            assert quiz_sub_mb == "0px", f"Expected quiz subtitle marginBottom 0px, got {quiz_sub_mb}"
            page.screenshot(path=str(SHOT_DIR / "desktop_topic.png"))

            # Verify Solar System 3D Quiz modal saves completion back to index.html
            page.goto(f"{base_url}/topics/solar-system.html", wait_until="domcontentloaded")
            page.wait_for_timeout(1200)
            page.locator('button[data-nav="quiz"]').click()
            quiz_items = page.locator(".quiz-item")
            assert quiz_items.count() == 3
            quiz_items.nth(0).locator(".quiz-option").nth(2).click()
            assert "✓ Correct" in quiz_items.nth(0).locator(".quiz-option").nth(2).text_content()
            quiz_items.nth(1).locator(".quiz-option").nth(1).click()
            quiz_items.nth(2).locator(".quiz-option").nth(2).click()
            score_text = page.locator("#modal-body .callout-note").text_content()
            assert "3 / 3" in score_text, f"Expected 3 / 3 score, got {score_text}"

            # Return home and confirm completion persisted
            page.goto(f"{base_url}/index.html", wait_until="networkidle")
            assert page.locator("#completed-count").text_content().strip() == "1 / 10"
            assert page.locator('.topic-tile[data-topic-id="solar-system"] .tile-complete-badge').is_visible()

            # Check remaining static topic pages load cleanly without errors
            for slug in [
                "water-cycle", "photosynthesis", "human-body", "atoms-elements",
                "electricity-circuits", "gravity-motion", "volcanoes-earth",
                "dna-genetics", "sound-waves",
            ]:
                page.goto(f"{base_url}/topics/{slug}.html", wait_until="networkidle")
                img_ok = page.evaluate(
                    "() => { const i = document.querySelector('.topic-hero-media img'); return i && i.complete && i.naturalWidth === 1152; }"
                )
                assert img_ok, f"Hero image failed on {slug}"
                assert_no_overflow(page, f"topic-{slug}")

            # 4. Tablet & Mobile responsive checks
            page.set_viewport_size({"width": 820, "height": 1080})
            page.goto(f"{base_url}/index.html", wait_until="networkidle")
            page.wait_for_timeout(600)
            assert_no_overflow(page, "tablet-home")

            page.set_viewport_size({"width": 390, "height": 844})
            page.goto(f"{base_url}/index.html", wait_until="networkidle")
            page.wait_for_timeout(600)
            assert_no_overflow(page, "mobile-home")
            page.locator("#menu-toggle").click()
            assert page.locator("#mobile-drawer").is_visible(), "Mobile drawer should open"
            page.keyboard.press("Escape")
            assert not page.locator("#mobile-drawer").is_visible(), "Mobile drawer should close on Escape"
            page.locator("#menu-toggle").click()
            page.screenshot(path=str(SHOT_DIR / "mobile_home.png"))

            browser.close()
    finally:
        httpd.shutdown()
        httpd.server_close()

    # Ignore only the intentionally aborted external font errors in offline sandbox
    real_console_errors = [
        err for err in console_errors
        if "fonts.googleapis.com" not in err and "fonts.gstatic.com" not in err and "ERR_FAILED" not in err
    ]

    assert not failed_local, f"Failed local requests: {failed_local}"
    assert not page_errors, f"Uncaught page errors: {page_errors}"
    assert not real_console_errors, f"Console errors (including CSP): {real_console_errors}"
    print("PASS: All Playwright E2E checks passed (desktop, tablet, mobile, 10 topics, quiz persistence, zero CSP/console/network errors).")


if __name__ == "__main__":
    run()
