#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif do ARA 169 com PIL.

Reflete a UI real: escuro verde-azulado, vidro fosco, neon ciano,
quadro kanban da equipe como herói, pílulas de navegação e números
grandes. Sem rede, sem fonte externa (DejaVu do sistema, com reserva
para a fonte padrão do PIL).
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
ASSETS = RAIZ / "assets"

FUNDO_A = (4, 34, 43)
FUNDO_B = (2, 22, 28)
CIANO = (34, 211, 238)
CIANO_CLARO = (165, 243, 252)
TEXTO = (236, 254, 255)
SUAVE = (143, 216, 232)
ROSA = (251, 113, 133)
AMARELO = (250, 204, 21)
VERDE = (52, 211, 153)


def fonte(tamanho, negrito=False):
    nome = "DejaVuSans-Bold.ttf" if negrito else "DejaVuSans.ttf"
    for caminho in (f"/usr/share/fonts/truetype/dejavu/{nome}", nome):
        try:
            return ImageFont.truetype(caminho, tamanho)
        except OSError:
            continue
    return ImageFont.load_default()


def fundo(w, h):
    img = Image.new("RGB", (w, h), FUNDO_B)
    d = ImageDraw.Draw(img, "RGBA")
    for y in range(h):
        t = y / max(1, h - 1)
        cor = tuple(int(FUNDO_A[i] + (FUNDO_B[i] - FUNDO_A[i]) * t) for i in range(3))
        d.line([(0, y), (w, y)], fill=cor)
    # Brilhos neon suaves nos cantos, como os gradientes radiais da página.
    for cx, cy, r, cor in ((120, -60, 420, CIANO), (w - 60, 0, 380, (45, 212, 191))):
        for i in range(r, 0, -24):
            alfa = int(13 * (1 - i / r))
            d.ellipse([cx - i, cy - i, cx + i, cy + i], fill=cor + (alfa,))
    return img


def vidro(d, caixa, raio=22, borda=CIANO, alfa_borda=90):
    d.rounded_rectangle(caixa, radius=raio, fill=(255, 255, 255, 16),
                        outline=borda + (alfa_borda,), width=2)


def pilula(d, x, y, texto, f, cor_texto=CIANO_CLARO, fundo_cor=None):
    largura = d.textlength(texto, font=f) + 30
    d.rounded_rectangle([x, y, x + largura, y + 34], radius=17,
                        fill=fundo_cor or (255, 255, 255, 14),
                        outline=CIANO + (90,), width=1)
    d.text((x + 15, y + 8), texto, font=f, fill=cor_texto)
    return largura


COLUNAS = [
    ("A fazer", "WIP 2/5", False, [
        ("Pesquisa com usuários", "Carla · 22/12", False),
        ("Estimar a migração", "Diego · 21/12", False),
    ]),
    ("Fazendo", "WIP 4/3", True, [
        ("Login social", "Bruno · 14/12", True),
        ("Tela de onboarding", "Carla · 18/12", False),
        ("Fila de e-mails", "Diego · 13/12", True),
        ("Roteiro de testes", "Elisa · 19/12", False),
    ]),
    ("Revisão", "WIP 2/2", False, [
        ("Página de preços", "Carla · 17/12", False),
        ("Correção do relatório", "Bruno · 20/12", False),
    ]),
    ("Concluído", "sem limite", False, [
        ("Mapa de papéis", "Ana · 10/12", False),
        ("Ambiente de testes", "Diego · 11/12", False),
        ("Guia de boas-vindas", "Elisa · 09/12", False),
    ]),
]


def desenhar_quadro(d, x0, y0, largura_total, altura_coluna, destaque=None):
    """Kanban de vidro; `destaque` = (coluna, cartão) aceso em ciano."""
    gap = 16
    largura = (largura_total - gap * 3) / 4
    for i, (nome, wip, estourou, cartoes) in enumerate(COLUNAS):
        x = x0 + i * (largura + gap)
        vidro(d, [x, y0, x + largura, y0 + altura_coluna],
              borda=ROSA if estourou else CIANO, alfa_borda=170 if estourou else 80)
        d.text((x + 16, y0 + 14), nome, font=fonte(17, True), fill=TEXTO)
        f_wip = fonte(12, estourou)
        w_wip = d.textlength(wip, font=f_wip) + 20
        d.rounded_rectangle([x + largura - w_wip - 12, y0 + 12,
                             x + largura - 12, y0 + 38], radius=13,
                            fill=(225, 29, 72, 255) if estourou else (34, 211, 238, 40),
                            outline=CIANO + (90,), width=1)
        d.text((x + largura - w_wip - 2, y0 + 18), wip, font=f_wip,
               fill=(255, 255, 255) if estourou else CIANO_CLARO)
        cy = y0 + 54
        for j, (titulo, meta, atrasado) in enumerate(cartoes):
            aceso = destaque == (i, j)
            d.rounded_rectangle([x + 12, cy, x + largura - 12, cy + 64], radius=15,
                                fill=(34, 211, 238, 70) if aceso else (255, 255, 255, 24),
                                outline=(CIANO + (255,)) if aceso else
                                        ((ROSA + (200,)) if atrasado else (165, 243, 252, 60)),
                                width=3 if aceso else 2)
            d.text((x + 24, cy + 10), titulo, font=fonte(14, True), fill=TEXTO)
            d.ellipse([x + 24, cy + 36, x + 44, cy + 56], fill=VERDE)
            d.text((x + 29, cy + 39), meta[0], font=fonte(12, True), fill=(4, 34, 43))
            d.text((x + 52, cy + 39), meta, font=fonte(12), fill=SUAVE)
            if atrasado:
                d.rounded_rectangle([x + largura - 96, cy + 8, x + largura - 22, cy + 30],
                                    radius=11, fill=(225, 29, 72, 255))
                d.text((x + largura - 88, cy + 12), "atrasado", font=fonte(11, True),
                       fill=(255, 255, 255))
            cy += 76


def print_png():
    w, h = 1280, 800
    img = fundo(w, h)
    d = ImageDraw.Draw(img, "RGBA")
    # Marca + título + pílulas
    d.rounded_rectangle([44, 36, 106, 98], radius=18, fill=CIANO)
    d.text((56, 54), "169", font=fonte(24, True), fill=(4, 34, 43))
    d.text((124, 38), "Trabalho em Equipe", font=fonte(30, True), fill=TEXTO)
    d.text((124, 74), "Equipe Farol · papéis, comunicação e entregas compartilhadas",
           font=fonte(15), fill=SUAVE)
    x = 800
    for rotulo in ("Quadro", "Papéis RACI", "Acordo"):
        x += pilula(d, x, 48, rotulo, fonte(14)) + 10
    # Números grandes
    numeros = [("5", "PESSOAS", TEXTO), ("11", "CARTÕES", TEXTO),
               ("27%", "CONCLUÍDO", TEXTO), ("2", "ATRASADOS", ROSA),
               ("1", "PROBLEMA RACI", ROSA), ("2", "ALERTAS", ROSA)]
    largura = (w - 88 - 5 * 14) / 6
    for i, (valor, rotulo, cor) in enumerate(numeros):
        x = 44 + i * (largura + 14)
        vidro(d, [x, 126, x + largura, 224], raio=20)
        d.text((x + 18, 142), valor, font=fonte(42, True), fill=cor)
        d.text((x + 18, 194), rotulo, font=fonte(12, True), fill=SUAVE)
    d.text((44, 248), "Quadro da equipe", font=fonte(22, True), fill=TEXTO)
    d.text((44, 280), "WIP por coluna, responsável e prazo em cada cartão — coluna estourada acende em rosa.",
           font=fonte(14), fill=SUAVE)
    desenhar_quadro(d, 44, 314, w - 88, 404)
    d.text((44, 752), "ARA 169 · local e privado — 127.0.0.1:1690, zero dependências",
           font=fonte(13), fill=SUAVE)
    img.save(ASSETS / "print.png")


def demo_gif():
    w, h = 960, 600
    # O cartão "Login social" atravessa o quadro; no fim, a matriz fecha.
    roteiro = [
        ((0, 0), "1 · o cartão entra em A fazer"),
        ((1, 0), "2 · Fazendo estoura o WIP (4/3) e acende em rosa"),
        ((1, 0), "2 · Fazendo estoura o WIP (4/3) e acende em rosa"),
        ((2, 0), "3 · vai para Revisão, com responsável e prazo"),
        ((3, 0), "4 · Concluído — entrega compartilhada, papel claro"),
        ((3, 0), "RACI: um A por tarefa, pelo menos um R, ninguém sobrecarregado"),
    ]
    quadros = []
    for destaque, legenda in roteiro:
        img = fundo(w, h)
        d = ImageDraw.Draw(img, "RGBA")
        d.rounded_rectangle([36, 30, 92, 86], radius=16, fill=CIANO)
        d.text((46, 46), "169", font=fonte(22, True), fill=(4, 34, 43))
        d.text((110, 34), "Trabalho em Equipe", font=fonte(27, True), fill=TEXTO)
        d.text((110, 68), "Equipe Farol · quadro, papéis RACI e acordo",
               font=fonte(14), fill=SUAVE)
        desenhar_quadro(d, 36, 116, w - 72, 380, destaque=destaque)
        vidro(d, [36, 516, w - 36, 568], raio=18)
        d.text((56, 532), legenda, font=fonte(16, True), fill=CIANO_CLARO)
        quadros.append(img.convert("P", palette=Image.ADAPTIVE, colors=128))
    quadros[0].save(ASSETS / "demo.gif", save_all=True, append_images=quadros[1:],
                    duration=900, loop=0)


if __name__ == "__main__":
    ASSETS.mkdir(exist_ok=True)
    print_png()
    demo_gif()
    print("assets gerados: print.png, demo.gif")
