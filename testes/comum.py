"""Base dos testes: sobe um servidor na pasta do site e abre o navegador."""
import datetime, functools, http.server, os, shutil, threading
from dados_fixos import ler_fixo
from pathlib import Path
from playwright.sync_api import Page, sync_playwright as S

RAIZ = Path(__file__).resolve().parent.parent
NAVEGADOR = os.environ.get("NAVEGADOR", "chromium")
HOJE = datetime.datetime(2026, 12, 23, 20, 0)


class Quieto(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class DoSite(Quieto):
    """Entrega os arquivos da pasta. Depois de usar_dados_fixos(), os .json vêm da versão fixa."""
    fixos = False

    def do_GET(self):
        nome = self.path.split("?")[0].strip("/")
        if not (self.fixos and nome.endswith(".json")):
            return super().do_GET()
        conteudo = ler_fixo(nome.removeprefix("dados/"))
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(conteudo)))
        self.end_headers()
        self.wfile.write(conteudo)


def usar_dados_fixos():
    DoSite.fixos = True


servidor = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(DoSite, directory=str(RAIZ)))
threading.Thread(target=servidor.serve_forever, daemon=True).start()
U = f"http://127.0.0.1:{servidor.server_port}/index.html#"


_esperar = Page.wait_for_selector


def _esperar_com_os_lances(pagina, seletor, **opcoes):
    """A tela abre com os jogos e se completa com gols e cartões. Os testes esperam as duas coisas."""
    achado = _esperar(pagina, seletor, **opcoes)
    if seletor.startswith(("#m", "h1", "h2", "[", ".")):
        pagina.wait_for_function("'pronto' in document.documentElement.dataset", timeout=20000)
        achado = _esperar(pagina, seletor, **opcoes)
    return achado


Page.wait_for_selector = _esperar_com_os_lances


def abrir(p):
    """Usa o Chrome do computador, se houver. Se não, o do Playwright. NAVEGADOR=firefox ou webkit troca o navegador."""
    if NAVEGADOR != "chromium":
        return getattr(p, NAVEGADOR).launch()
    chrome = shutil.which("google-chrome") or shutil.which("chromium")
    return p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
