#!/usr/bin/env python3
"""Desenha, com a letra do próprio site, os ícones da tela inicial e da aba e a imagem que aparece ao compartilhar o link.

Só rodar para mudar o desenho: python3 ferramentas/icone.py
Precisa de: pip install playwright pillow && playwright install chromium
"""
import base64, io, sys
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "testes"))
from comum import S, abrir

LETRA = base64.b64encode((RAIZ / "archivo.woff2").read_bytes()).decode()
ESTILO = f"""
@font-face {{ font-family: Archivo; src: url(data:font/woff2;base64,{LETRA}); font-weight: 100 900; font-stretch: 62% 125%; }}
body {{ margin: 0; height: 512px; background: #101010; color: #fff; display: grid; place-content: center; justify-items: center; }}
b {{ font: 900 128px/1 Archivo; font-stretch: 70%; letter-spacing: 1px; }}
i {{ width: 300px; height: 16px; margin-top: 18px; background: #d2203a; }}
"""
# na aba do navegador, o nome ocupa a largura toda para dar para ler
ESTILO_DA_ABA = "b { font-size: 188px; font-stretch: 62%; letter-spacing: 0; } i { width: 440px; height: 34px; margin-top: 22px; }"
# o Android pode cortar em círculo: o desenho cabe nos 80% do meio
ICONES = {"icone-512.png": (512, ""), "icone-192.png": (192, ""), "icone-180.png": (180, ""), "icone-48.png": (48, ESTILO_DA_ABA)}
# ao compartilhar o link: 1200 x 630. Alguns aplicativos mostram só o quadrado do meio, e o texto cabe nele
COMPARTILHAR = """body { height: 630px; } b { font-size: 184px; } i { width: 432px; height: 16px; margin-top: 24px; }
u { font: 700 64px/1 Archivo; font-stretch: 87.5%; text-decoration: none; margin-top: 40px; }"""

with S() as p:
    pagina = abrir(p).new_page(viewport={"width": 512, "height": 512})
    for nome, (lado, mais) in ICONES.items():
        pagina.set_content(f"<style>{ESTILO}{mais}</style><b>VASCO</b><i></i>")
        pagina.evaluate("document.fonts.load('900 100px Archivo')")
        pagina.wait_for_timeout(200)
        foto = Image.open(io.BytesIO(pagina.screenshot())).convert("RGB")
        foto.resize((lado, lado), Image.LANCZOS).save(RAIZ / "icones" / nome, optimize=True)
    pagina.set_viewport_size({"width": 1200, "height": 630})
    pagina.set_content(f"<style>{ESTILO}{COMPARTILHAR}</style><b>VASCO</b><i></i><u>em números</u>")
    pagina.evaluate("document.fonts.load('900 100px Archivo')")
    pagina.wait_for_timeout(200)
    foto = Image.open(io.BytesIO(pagina.screenshot())).convert("RGB")
    foto.save(RAIZ / "icones" / "compartilhar.png", optimize=True)
print(len(ICONES), "ícones e a imagem de compartilhamento em icones/")
