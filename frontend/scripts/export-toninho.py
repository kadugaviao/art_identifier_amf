"""Exporta as camadas do Toninho (corpo e cabeça) para WebP, no tamanho usado pelo app.

Uso (na pasta frontend):  python3 scripts/export-toninho.py ../telas/toninho-camadas
Precisa do Pillow. Os PNGs de origem vêm do 3D (ver o README, seção "Design system").

A borda dos PNGs é quase binária (sem meio-termo de transparência): ampliada numa tela 3x, vira
degrau. Por isso a borda é suavizada só para dentro, o que não revela a cor do fundo branco
que ficou nos pixels transparentes de fora (que viraria halo claro sobre a câmera).
"""

import os
import sys

from PIL import Image, ImageChops, ImageFilter

SIZES = {'frente': (575, 764), 'tres-quartos': (280, 354)}  # frente no tamanho nativo; câmera ~3x de 88 px
OUT = 'src/design-system/assets'
QUALITY = 94


def soften_edge(im: Image.Image) -> Image.Image:
    alpha = im.getchannel('A')
    inward = ImageChops.darker(alpha, alpha.filter(ImageFilter.GaussianBlur(0.8)))
    im = im.copy()
    im.putalpha(inward)
    return im


def main(src: str) -> None:
    for view, size in SIZES.items():
        total = 0
        for layer in ('cabeca', 'corpo'):
            im = soften_edge(Image.open(f'{src}/{view}-{layer}.png').convert('RGBA'))
            if im.size != size:
                im = im.resize(size, Image.Resampling.LANCZOS)
            path = f'{OUT}/toninho-{view}-{layer}-{size[0]}.webp'
            im.save(path, 'WEBP', quality=QUALITY, method=6, alpha_quality=100)
            kb = os.path.getsize(path) / 1024
            total += kb
            print(f'{path}: {kb:.1f} KB')
        print(f'  {view}: {total:.1f} KB')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else '../telas/toninho-camadas')
