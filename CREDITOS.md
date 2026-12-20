# Créditos da casa da Morgana

**Criação e direção** — [darwimmusic](https://github.com/darwimmusic). A Morgana real inspirou a aparência, a pelagem e os miados da personagem. A modelagem, o sistema de movimento e o ambiente foram desenvolvidos com assistência do OpenAI Codex e o método Estúdio 3D do Game Studio.

## Som

- **Miados** — gravação original de darwimmusic. O arquivo `miados.flac` contém três trechos com redução de ruído e ajuste de nível. A gravação integral e as fotos pessoais ficaram fora do repositório.
- **Ronronado** — [Cat purring.ogg](https://commons.wikimedia.org/wiki/File:Cat_purring.ogg), Peter Hull, 2007. Usado sob [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). O jogo repete o áudio e controla o volume durante a reprodução. A licença continua valendo para essa gravação.
- Os demais efeitos sonoros são sintetizados no navegador com Web Audio.

## Materiais e luz

Materiais e iluminação panorâmica da [Poly Haven](https://polyhaven.com/license), sob [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

| Recurso | Autoria | Aplicação |
| --- | --- | --- |
| [Wooden Floor 02](https://polyhaven.com/a/wooden_floor_02) | Charlotte Baglioni e Rico Cilliers | Assoalho |
| [Fine Grained Wood](https://polyhaven.com/a/fine_grained_wood) | Rob Tuytel | Marcenaria |
| [White Plaster 02](https://polyhaven.com/a/white_plaster_02) | Rob Tuytel | Paredes |
| [Rough Linen](https://polyhaven.com/a/rough_linen) | colormass e Rico Cilliers | Tecidos |
| [Leafy Grass](https://polyhaven.com/a/leafy_grass) | Charlotte Baglioni | Gramado |
| [Brick Pavement 04](https://polyhaven.com/a/brick_pavement_04) | Charlotte Baglioni | Alvenaria e pátio |
| [Autumn Forest 04](https://polyhaven.com/a/autumn_forest_04) | Alexander Scholten | Ambiente HDR |

Os mapas de cor foram reamostrados. As normais e a rugosidade foram combinadas em canais separados. O [inventário](materiais/fontes.json) guarda as fontes. O projeto usa Blender Cycles para iluminação difusa, Eevee para conferência e WebGL 2 para a cena interativa.

## Ferramentas e referências

- [Three.js](https://github.com/mrdoob/three.js), autores do Three.js, e [esbuild](https://github.com/evanw/esbuild), Evan Wallace. Ambas as bibliotecas têm licença MIT. Os avisos estão abaixo.
- [Blender](https://www.blender.org/) e [FFmpeg](https://ffmpeg.org/) são ferramentas externas de produção.
- [Awesome Astra 3D](https://github.com/carpentry-liu/awesome-astra-3d) por carpentry-liu e colaboradores. A coletânea orientou a pesquisa de movimento felino, jogos 3D e arquitetura. A [visita virtual de Dylan Szeto](https://github.com/dylanxzthomas/apartment-virtual-tour) e o [estudo de KostiKoNeuro](https://github.com/KostiKoNeuro/kimi-vs-astra) serviram como referências de ambiente.
- [Playable Portfolio](https://github.com/TheDudeCommits/playable-portfolio) de TheDudeCommits, [A Gralha de Ouro](https://a-gralha-de-ouro.vercel.app/) e Linha Zero de darwimmusic orientaram o uso de luz pré-calculada e reflexos dependentes da câmera.
- [Parkour Cats in Slow Motion](https://www.youtube.com/watch?v=8LjVTZzDMAM) e o [estudo biomecânico de aterrissagens](https://doi.org/10.1155/2019/3815612) foram referências de movimento. A animação é procedural.

## Avisos das dependências

### Three.js

```text
The MIT License

Copyright © 2010-2025 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

### esbuild

```text
MIT License

Copyright (c) 2020 Evan Wallace

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
