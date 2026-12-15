#!/usr/bin/env python3
"""Start the self-contained game using Python 3.8+ and your default browser."""

import argparse
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from socketserver import TCPServer
import sys
from threading import Thread
import webbrowser

HOST = "127.0.0.1"
PORT = 5173  # Keep the same browser save origin as npm start.
URL = f"http://{HOST}:{PORT}/"
GAME = "Ants-of-Earth.html"


class GameServer(ThreadingHTTPServer):
    # Windows SO_REUSEADDR could let a second launcher claim the same port.
    allow_reuse_address = os.name != "nt"

    def server_bind(self):
        # Bind by IP without a hostname lookup on an offline computer.
        TCPServer.server_bind(self)
        self.server_name, self.server_port = self.server_address


class GamePage(BaseHTTPRequestHandler):
    def do_GET(self):
        # Routes are exact matches. No request can select a filesystem path.
        if self.headers.get("Host") != f"{HOST}:{PORT}":
            self.send_error(403)
            return
        if self.path not in ("/", "/index.html", "/" + GAME):
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(self.server.html)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Security-Policy",
                         "default-src 'none'; script-src 'unsafe-inline'; "
                         "style-src 'unsafe-inline'; img-src data:; "
                         "frame-ancestors 'none'; base-uri 'none'")
        self.end_headers()
        if self.command == "GET":
            self.wfile.write(self.server.html)

    do_HEAD = do_GET

    def log_message(self, *args):
        pass


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--no-browser", action="store_true",
                        help="Start without opening a browser window.")
    args = parser.parse_args()

    folder = Path(__file__).resolve().parent
    game = folder / "dist" / GAME
    if not game.is_file():
        game = folder / GAME
    try:
        html = game.read_bytes()
    except OSError:
        sys.exit(f"Could not read {GAME}. Extract the complete download or "
                 "run npm ci and npm run build in the source folder.")

    try:
        server = GameServer((HOST, PORT), GamePage)
    except OSError as error:
        sys.exit(f"Could not start Ants of Earth on port {PORT} ({error}). "
                 "Close any previous launcher or app using this port and retry.")

    with server:
        server.html = html
        print(f"Ants of Earth   {URL}\n"
              "Open this address if the game does not appear automatically.\n"
              "Keep this terminal open while playing. Press Ctrl+C here to stop.",
              flush=True)
        try:
            if not args.no_browser:
                Thread(target=webbrowser.open, args=(URL,), daemon=True).start()
            server.serve_forever()
        except KeyboardInterrupt:
            print("\nAnts of Earth stopped.")


if __name__ == "__main__":
    main()
