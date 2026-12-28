#!/usr/bin/env python3
"""Serve the Expo web export with an SPA fallback for client-side routes."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1] / "dist"
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8081


class SPAHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_head(self):
        requested = Path(self.translate_path(self.path))
        if not requested.exists() and not self.path.startswith("/_expo/"):
            self.path = "/index.html"
        return super().send_head()


if __name__ == "__main__":
    if not (ROOT / "index.html").exists():
        raise SystemExit("Build the web export first: npx expo export --platform web")
    server = ThreadingHTTPServer(("0.0.0.0", PORT), SPAHandler)
    print(f"Daymark native web preview: http://0.0.0.0:{PORT}")
    server.serve_forever()
