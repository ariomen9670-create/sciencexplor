"""Headless Chromium E2E test for ScienceXplor Interactive 3D Solar System."""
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
                args=[
                    "--no-sandbox",
                    "--use-gl=angle",
                    "--use-angle=swiftshader-webgl",
                    "--enable-webgl",
                    "--enable-unsafe-swiftshader",
                    "--ignore-gpu-blocklist",
                ],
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

            page.goto(f"{base_url}/topics/solar-system.html", wait_until="domcontentloaded")
            page.wait_for_selector("#loader-overlay.is-hidden", timeout=15000)
            page.wait_for_timeout(1400)

            # Pause motion briefly to reliably assert t=0 left-to-right Sun->Neptune layout
            page.locator("#ctrl-play").click()
            page.locator("#ctrl-lineup").click()
            page.wait_for_timeout(1600)

            positions = page.evaluate("""() => {
                const ids = ['sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
                const out = {};
                for (const id of ids) {
                    const el = document.querySelector(`[data-label-id="${id}"]`);
                    if (el && !el.hidden) {
                        const r = el.getBoundingClientRect();
                        out[id] = Math.round(r.left + r.width / 2);
                    }
                }
                return out;
            }""")
            print("Label X positions:", positions)
            assert "sun" in positions and "earth" in positions and "saturn" in positions, f"Missing labels: {positions}"
            assert positions["sun"] < positions["earth"] < positions["saturn"], f"Sun must be left of outer planets: {positions}"

            page.screenshot(path=str(SHOT_DIR / "solar_overview.png"))

            # Click Saturn label -> inspector opens with 274 confirmed moons & moon chips
            page.locator('[data-label-id="saturn"]').click()
            page.wait_for_timeout(1800)
            assert page.locator("#inspector").is_visible()
            assert "Saturn" in page.locator("#inspector-title").text_content()
            assert "274" in page.locator("#inspector-body").text_content()
            page.screenshot(path=str(SHOT_DIR / "solar_saturn.png"))

            # Drill into Titan moon via inspector chip
            page.locator("#inspector").get_by_role("button", name="Titan", exact=True).click()
            page.wait_for_timeout(600)
            assert "Titan" in page.locator("#inspector-title").text_content()

            # Test Satellites & real NASA GLB loading (JWST)
            page.locator('button[data-nav="satellites"]').click()
            page.wait_for_timeout(300)
            assert page.locator("#modal-overlay").is_visible()
            page.locator("#modal-body article", has_text="James Webb Space Telescope").get_by_role("button", name="Open 3D GLB Model →").click()
            page.wait_for_function("() => (document.querySelector('.glb-caption')?.textContent || '').includes('NASA Public Domain GLB')", timeout=15000)
            page.wait_for_timeout(1200)
            page.screenshot(path=str(SHOT_DIR / "solar_jwst_glb.png"))

            # Test Distances comparison modal
            page.locator('button[data-nav="distances"]').click()
            page.wait_for_timeout(300)
            assert "Actual Planetary Distances" in page.locator("#modal-title").text_content()
            page.locator("#modal-body select").nth(1).select_option("jupiter")
            page.wait_for_timeout(200)
            assert "4.204 AU" in page.locator("#modal-body").text_content(), "Earth-Jupiter avg orbital gap should be 4.204 AU"
            page.screenshot(path=str(SHOT_DIR / "solar_distances.png"))

            # Test Compare Sizes tab (Two Bodies + All Planets Lineup + Tiny-body marker + Saturn rings note)
            page.locator('button[data-nav="compare"]').click()
            page.wait_for_timeout(400)
            assert "Compare Celestial Body Sizes" in page.locator("#modal-title").text_content()
            cmp_text = page.locator("#modal-body").text_content()
            assert "Jupiter is approximately 11 times wider than Earth." in cmp_text
            # Verify true proportional sphere pixel widths (Jupiter ~11x Earth)
            pair_widths = page.evaluate("""() => Array.from(document.querySelectorAll('.size-pair-col .size-sphere')).map(el => el.getBoundingClientRect().width)""")
            assert len(pair_widths) == 2 and abs((max(pair_widths) / min(pair_widths)) - (139820 / 12742)) < 0.25, f"Unexpected ratio: {pair_widths}"
            page.screenshot(path=str(SHOT_DIR / "solar_compare_pair.png"))

            # Test Swap button + Sun vs Earth enlarged marker
            page.locator("#size-body-a").select_option("sun")
            page.locator("#size-body-b").select_option("earth")
            page.wait_for_timeout(250)
            se_text = page.locator("#modal-body").text_content()
            assert "The Sun is approximately 109 times wider than Earth." in se_text
            assert "NOT to scale" in se_text, "Enlarged marker disclaimer must appear for Earth vs Sun"

            # Verify Saturn rings exclusion label + Neptune mean diameter
            page.locator("#size-body-a").select_option("saturn")
            page.locator("#size-body-b").select_option("neptune")
            page.wait_for_timeout(250)
            sat_text = page.locator("#modal-body").text_content()
            assert "Rings excluded" in sat_text
            assert "49,244 km" in sat_text

            # Verify All Planets Lineup view & Planets Only toggle
            page.locator("#modal-body").get_by_role("tab", name="All Planets Lineup").click()
            page.wait_for_timeout(350)
            assert page.locator(".lineup-cell").count() == 9
            page.screenshot(path=str(SHOT_DIR / "solar_compare_lineup.png"))
            page.locator("#modal-body").get_by_role("button", name="Planets Only (Jupiter Scale)").click()
            page.wait_for_timeout(300)
            assert page.locator(".lineup-cell").count() == 8
            # Clicking Mars in lineup flies 3D inspector to Mars
            page.locator(".lineup-cell", has_text="Mars").click()
            page.wait_for_timeout(700)
            assert "Mars" in page.locator("#inspector-title").text_content()

            # Test Hidden Facts category filter
            page.locator('button[data-nav="facts"]').click()
            page.wait_for_timeout(200)
            page.locator("#modal-body button[data-cat='Moons']").click()
            assert page.locator("#modal-body article.data-card").count() == 3

            # Test ISRO Timeline + GODL-India photos + Gaganyaan Upcoming status
            page.locator('button[data-nav="isro"]').click()
            page.wait_for_timeout(1200)
            isro_text = page.locator("#modal-body").text_content()
            assert "Chandrayaan-3" in isro_text and "Aditya-L1" in isro_text and "SpaDeX" in isro_text
            assert "Upcoming / In Testing" in isro_text, "Gaganyaan must be clearly marked Upcoming"
            isro_broken = page.evaluate(
                "() => Array.from(document.querySelectorAll('#modal-body img.isro-photo')).filter(i => !i.complete || i.naturalWidth === 0).map(i => i.src)"
            )
            assert not isro_broken, f"Broken ISRO photos: {isro_broken}"
            page.screenshot(path=str(SHOT_DIR / "solar_isro.png"))

            # Test Search + Guided Tour + Dock toggles
            page.locator("#modal-close").click()
            page.locator("#global-search").fill("voyager")
            page.wait_for_timeout(200)
            assert page.locator("#search-results .search-item").count() >= 2
            page.locator("#search-results .search-item").first.click()
            page.wait_for_timeout(600)
            assert "Voyager 1" in page.locator("#inspector-title").text_content()
            assert "ONE LIGHT-DAY" in page.locator("#inspector-body").text_content()

            page.locator("#btn-tour").click()
            page.wait_for_timeout(500)
            assert page.locator("#tour-bar").is_visible()
            page.locator("#tour-next").click()
            page.wait_for_timeout(400)
            assert "Mercury" in page.locator("#tour-label").text_content()
            page.locator("#tour-exit").click()

            # Toggle layers & speed
            page.locator("#ctrl-orbits").click()
            page.locator("#ctrl-labels").click()
            page.locator("#ctrl-labels").click()
            page.locator("#ctrl-speed").fill("2.4")
            page.locator("#ctrl-speed").dispatch_event("input")
            assert "2.4×" in page.locator("#ctrl-speed-val").text_content()

            # Mobile responsive check (overview + Compare Sizes modal)
            page.set_viewport_size({"width": 390, "height": 844})
            page.wait_for_timeout(700)
            overflow = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
            assert overflow <= 1, f"Mobile horizontal overflow: {overflow}px"
            page.screenshot(path=str(SHOT_DIR / "solar_mobile.png"))

            page.locator('button[data-nav="compare"]').click()
            page.wait_for_timeout(400)
            cmp_overflow = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
            assert cmp_overflow <= 1, f"Mobile Compare Sizes overflow: {cmp_overflow}px"
            page.screenshot(path=str(SHOT_DIR / "solar_compare_mobile.png"))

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
    print("PASS: All 3D Solar System + Compare Sizes E2E checks passed.")


if __name__ == "__main__":
    run()
