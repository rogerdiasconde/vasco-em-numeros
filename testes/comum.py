"""Base dos testes: sobe um servidor na pasta do site e abre o navegador."""
import datetime, functools, http.server, shutil, threading
from pathlib import Path
from playwright.sync_api import sync_playwright as S

RAIZ = Path(__file__).resolve().parent.parent
HOJE = datetime.datetime(2026, 12, 23, 20, 0)


class Quieto(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


servidor = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quieto, directory=str(RAIZ)))
threading.Thread(target=servidor.serve_forever, daemon=True).start()
U = f"http://127.0.0.1:{servidor.server_port}/index.html#"


def abrir(p):
    """Usa o Chrome do computador, se houver. Se não, o do Playwright."""
    chrome = shutil.which("google-chrome") or shutil.which("chromium")
    return p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
