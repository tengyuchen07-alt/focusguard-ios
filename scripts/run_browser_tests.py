from __future__ import annotations

import http.server
import json
import pathlib
import subprocess
import threading


WORKSPACE = pathlib.Path(__file__).resolve().parent.parent
CHROME = pathlib.Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe")
RESULT = threading.Event()
REPORT: dict[str, object] = {}


class TestHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args: object, **kwargs: object) -> None:
        super().__init__(*args, directory=str(WORKSPACE), **kwargs)

    def log_message(self, format: str, *args: object) -> None:
        return

    def do_POST(self) -> None:
        if self.path != "/__test_result":
            self.send_error(404)
            return

        length = int(self.headers.get("content-length", "0"))
        payload = json.loads(self.rfile.read(length).decode("utf-8"))
        REPORT.update(payload)
        self.send_response(204)
        self.end_headers()
        RESULT.set()


def main() -> int:
    if not CHROME.exists():
        raise FileNotFoundError(f"Google Chrome was not found: {CHROME}")

    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), TestHandler)
    server_thread = threading.Thread(target=server.serve_forever, daemon=True)
    server_thread.start()

    profile = WORKSPACE / ".chrome-test-profile"
    url = f"http://127.0.0.1:{server.server_port}/tests/test-runner.html"
    process = subprocess.Popen(
        [
            str(CHROME),
            "--headless=new",
            "--disable-gpu",
            "--disable-background-mode",
            "--no-first-run",
            f"--user-data-dir={profile}",
            url,
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    try:
        if not RESULT.wait(timeout=20):
            raise TimeoutError("Browser tests did not report a result within 20 seconds.")
    finally:
        server.shutdown()
        process.terminate()
        try:
            process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            process.kill()

    print(json.dumps(REPORT, ensure_ascii=False, indent=2))
    return 1 if int(REPORT.get("failures", 1)) else 0


if __name__ == "__main__":
    raise SystemExit(main())
