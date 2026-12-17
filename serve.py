#!/usr/bin/env python3
"""
Zero-dependency local HTTP server for HK IPSC Hi-Capa 2011 3D Customizer Web App.
Usage:
    python serve.py            # serves on http://localhost:8080 and opens browser
    python serve.py --port 8090 --no-open
"""

import argparse
import http.server
import mimetypes
import os
import socketserver
import threading
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parent


class StudioHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()


def main():
    parser = argparse.ArgumentParser(description="Serve HK IPSC 3D Pistol Customizer")
    parser.add_argument("--port", type=int, default=8080)
    parser.add_argument("--no-open", action="store_true")
    args = parser.parse_args()

    mimetypes.add_type("application/javascript", ".js")
    mimetypes.add_type("application/json", ".json")

    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("127.0.0.1", args.port), StudioHandler) as httpd:
        url = f"http://127.0.0.1:{args.port}/"
        print(f"HK IPSC 3D Hi-Capa Customizer running at {url}")
        print("Press Ctrl+C to stop.")
        if not args.no_open:
            threading.Timer(0.6, lambda: webbrowser.open(url)).start()
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer stopped.")


if __name__ == "__main__":
    main()
