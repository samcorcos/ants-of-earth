"""A loopback server for built pages. Standalone tests keep the same entry points."""
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from threading import Thread


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextmanager
def static_server(directory):
    # Keep the socket bound until the last browser exits. Finding a port,
    # releasing it and asking another process to bind it introduces a race.
    handler = partial(Handler, directory=str(directory))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f'http://127.0.0.1:{server.server_port}'
        finally:
            server.shutdown()
            thread.join()


@contextmanager
def game_origin(directory):
    if origin := os.environ.get('ANTS_TEST_ORIGIN'):
        yield origin
    else:
        with static_server(directory) as origin:
            yield origin


# For Playwright page.route() fixtures which fulfil the document themselves.
# Each browser context has its own storage even when sharing this origin.
fixture_origin = os.environ.get('ANTS_TEST_ORIGIN', 'http://localhost')


def serve_fixture(target, path):
    """Use the suite's real HTTP server, keeping standalone file fixtures available."""
    target.set_default_navigation_timeout(90_000)
    if 'ANTS_TEST_ORIGIN' not in os.environ:
        target.route(fixture_origin + '/', lambda route: route.fulfill(path=path))
