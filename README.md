# Morgana

Uma gata de pelo preto, meias brancas e uma casa inteira para investigar. Caminhe entre os móveis, teste uma sequência de sete prateleiras e atravesse a portinhola para chegar ao jardim.

[**Baixar o jogo para computador**](https://github.com/darwimmusic/morgana/releases/latest/download/Morgana.html) · [Créditos](CREDITOS.md) · [Uso do código e da arte](DIREITOS.md)

O jogo é um único arquivo HTML de cerca de 34 MB. Salve o arquivo e abra-o no Chrome ou Edge com WebGL 2. Ele funciona offline. O `index.html` do código-fonte é o molde usado na montagem.

![Morgana na sala, entre as prateleiras e a janela](docs/sala.jpg)

## Uma volta pela casa

A Morgana começa na copa. A cozinha fica à frente. O hall à esquerda leva ao quarto e à lavanderia. A caixa de areia fica na lavanderia. O banheiro é acessível pelo quarto. Há duas passagens para a sala, uma ao lado do sofá e outra perto do banco da janela. Na sala, caminhe até o centro da portinhola verde para sair.

![Vista superior da casa com as duas passagens para a sala e a saída para o quintal](docs/planta.jpg)

| Comando | Ação |
| --- | --- |
| W / S | Avançar e recuar |
| A / D | Virar, inclusive durante a corrida |
| Shift | Correr |
| Espaço | Saltar. Segurar um pouco prolonga o impulso |
| Mouse e roda | Olhar em volta e ajustar a distância |
| Tab / T | Liberar o cursor para acariciar a gata / retomar a câmera traseira |
| E | Interagir. Segure para comer, beber, arranhar ou usar a caixa |
| F / Q | Ver a planta / acompanhar as necessidades |
| I / M / X | Poses, miado e visualização do esqueleto |
| P / H / R | Pausar, ocultar a interface e reiniciar |

## Rodar a partir do código

Use Node.js 22 ou 24 com npm. A instalação baixa as dependências fixadas em `package-lock.json`. Os mapas e áudios de execução estão no repositório.

```sh
npm ci
npm test
npm run build
```

Abra `dist/Morgana.html`. Para começar em outro ponto, acrescente `#estar`, `#sala` ou `#quintal` ao endereço local e recarregue. O primeiro mostra o sofá, o segundo leva à portinhola e o terceiro abre o jardim.

### Cena e iluminação

- `planta.js` define a planta em centímetros, os vãos e os pontos de interação. O eixo Y aponta para cima. A gata olha para +X na orientação inicial do modelo.
- `ambientes.js` e `convivio.js` montam a geometria estática da casa. `jardim.js` gera a folhagem animada. `superficies.js` combina a iluminação do Cycles com os materiais, as sombras e os reflexos no navegador.
- `rig.js`, `passos.js`, `percurso.js` e `salto.js` controlam o corpo e os apoios. A malha, os pesos e os pelos da personagem já estão preparados em `gato.bin.gz`.

Para editar a construção, altere as fontes em JavaScript. Se a geometria mudar, gere novamente as UVs de luz e o mapa de iluminação. O fluxo a seguir foi usado com Blender 5.3.1. Ele substitui os arquivos gerados, inclusive `Casa_Morgana.blend` e `interior.bin.gz`. Preserve alterações manuais no Blender antes de executá-lo.

```sh
npm run scene
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P luz.py
npm run build
```

O arquivo do Blender contém a arquitetura estática e as luzes. A personagem, a folhagem em movimento, os objetos interativos e o acabamento dos materiais entram no navegador. Os scripts opcionais `materiais.py` e `empacotar.mjs` usam Python com requests e FFmpeg para recuperar e preparar as texturas CC0.

## Estado da prévia

Testes de percurso, curvas, saltos, descidas, cuidados, poses e expressões estão em `npm test`. O HTML foi exercitado no Chrome para Windows. A vegetação próxima à câmera ainda pode cobrir parte da vista externa. Não há salvamento da partida nem controles de toque completos.

## Licenças

O código-fonte original está sob a [licença MIT](LICENSE). A personagem Morgana e a arte original têm direitos reservados por darwimmusic, conforme [DIREITOS.md](DIREITOS.md). As licenças dos materiais, do ronronado e das bibliotecas estão nos [créditos](CREDITOS.md).
