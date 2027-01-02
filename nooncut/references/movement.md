# Dirigir o movimento

## Uma ação por vez

Vê a gravação e ouve a passagem inteira. Identifica o que o espectador deve seguir. Pode ser uma mão, uma letra, o centro de um disco ou o botão que acabou de receber um clique. Para cada plano descreve o elemento que entra, o gesto, o que fica visível e o que atravessa o corte. Regista o instante do som ou da ação que justifica a mudança. Procura o momento em que a imagem já conta a história sozinha.

Desenha primeiro o movimento em silêncio e volta a conferi-lo com o som. Quando a faixa dá o ritmo, marca os ataques reais antes de animar. Experimenta antecipar a aceleração e chegar ao destino no ataque. Reserva algum tempo de imobilidade para que se possa ler ou examinar o produto. Evita uma sequência de cartazes, texto preso a uma metade e imagem à outra, animações constantes em tudo e transições sem relação com o gesto anterior.

- Um dedo seleciona uma zona. Segue-a com a câmara, deixa ver o novo estado e transforma o contorno da seleção numa janela para o plano seguinte. A ação e o resultado têm de continuar legíveis.
- Um rolo de tinta atravessa a gravura. A faixa de tinta torna-se máscara do plano final. Mantém a textura e deixa ver a obra inteira sem grafismos no fim.
- Um prato gira. Continua a mesma rotação no círculo que revela a atuação. Alinha a chegada com o ataque real, preserva a frase musical e não desloques a mão do instrumentista em relação ao som.
- Uma palavra pode conter o próprio vídeo. Abre a máscara até ao plano inteiro e aproveita o mesmo movimento da imagem de ambos os lados da transição.
- Para leitura de informação clínica ou instruções, reserva um plano estável por ideia. Evita flashes, cintilação e movimento junto de valores, doses ou alertas. Usa `calm` quando a legibilidade tiver prioridade.
- Para cada formato reposiciona a ação, os gráficos e o momento de leitura. Atravessar a zona da interface pode fazer sentido na saída decorativa. A prova e o texto essencial têm de estar visíveis enquanto são necessários.

## Começar sem programar

`nooncut studio Estudos --profile art --treatment auto --target instagram-reels` cria uma página offline com prévia, seletor de tratamento, pausa e navegação por fotograma. Usa `iris`, `blinds`, `fold`, `calm` ou `poster` para comparar. Guarda o JSON. Escolhe segundo o material e a voz da pessoa.

`nooncut motion --json` e `nooncut_motion` no MCP devolvem os limites atuais do motor. Para estudar uma transformação com filmagem real, cria uma cópia de trabalho a partir de um vídeo autorizado com pelo menos quatro segundos disponíveis.

```sh
nooncut motion Estudo lua.mp4 --title "ÓRBITA" --brand "Nooncut" --offset 0 --music som.wav
nooncut copy Estudo/motion.json
nooncut showcase Estudo Estudo/motion.json --target instagram-reels --dry-run
nooncut showcase Estudo Estudo/motion.json --capture
nooncut showcase Estudo Estudo/motion.json --target instagram-reels --preview
```

O estudo dura doze segundos e usa quatro do ficheiro de imagem. A faixa opcional deve ser própria ou autorizada. Sem essa opção o estudo fica silencioso. O som direto do excerto fica de fora. Não uses este atalho para descartar uma entrevista. Para uma montagem falada, faz primeiro o corte com revisão e usa as aberturas como grafismo ou B-roll autorizado. O plano gerado é uma base editável. O comando não descobre o ritmo de uma música nova. Redesenha as formas, o tempo e o foco de acordo com a marca, o material e a voz.

## Construir um movimento próprio

Estas opções pertencem a `showcase`. Para uma composição original parte dos planos de `direction-film`. Junta `keys` a qualquer camada. A camada começa em `start` e termina antes de `end`. Cada `at` mede segundos desde o início dessa camada. No exemplo, um ponto achata, roda e alarga até revelar a imagem. Podes usar a mesma máscara sobre um vídeo trocando `kind` por `film` e indicando `file` e `fit`.

```json
{
  "kind": "shape", "color": "accent", "mask": "square", "bleed": true,
  "start": 0, "end": 2,
  "keys": [
    {"at": 0, "mw": 0.04, "mh": 0.04, "power": 2, "tilt": 0},
    {"at": 0.65, "mw": 1.7, "mh": 0.04, "power": 30, "tilt": -25, "ease": "out"},
    {"at": 1.2, "mw": 2.5, "mh": 2.5, "power": 2, "tilt": 0, "ease": "quint"}
  ]
}
```

- Os tempos são crescentes. Cada propriedade interpola entre os seus próprios valores. Antes da primeira marca e depois da última mantém o valor mais próximo. Para começar em zero, escreve o zero. A curva indica como chegar à marca. Usa `linear` para velocidade constante, `smooth` por omissão, `sine`, `quint`, `in`, `out` ou `hold` para saltar no instante seguinte.
- `x` e `y` são deslocamentos relativos à largura e altura da tela inteira. `pivot` é um par de frações na caixa da camada. `scale`, `sx` e `sy` multiplicam a escala. `rotate` e `skew` usam graus. `alpha` multiplica a opacidade. `tracking` mede a percentagem do corpo da letra. Testa sempre as variantes `portrait`, `wide` e `targets`.
- `mask` aceita `square`, `ellipse` ou `strips`. `mx` e `my` deslocam o centro na caixa. `mw` e `mh` indicam os diâmetros em frações da caixa ou do lado curto para `square`. `power` percorre losango (1), elipse (2) e retângulos de cantos arredondados (8 a 40). `tilt` roda só a máscara. Nas faixas, `bands` define o número e `reveal`, `spread` controlam a abertura e o desfasamento. Uma camada `shape` desenha a forma. `outline` desenha apenas o contorno.
- `ribbon` projeta curvas tridimensionais. Anima `phase` em radianos, `fold`, `depth` e `spread` para passar de anéis a uma fita. `bands`, `stroke`, `color` e `edge` ajustam as linhas. `glow` dá uma pequena luz radial. Usa `screen` numa luz sobre fundo escuro, `multiply` para tinta em papel, `soft-light` para uma leve integração de cor e `difference` para uma inversão localizada. Confere contraste e tons de pele no resultado.
- Em `text`, `stagger` indica a duração total da entrada por grafema. Com `knockout` em hexadecimal, a cor cobre a composição e as letras deixam ver as camadas inferiores. O intervalo opcional `read`, por exemplo `[0.48,1.53]`, define a janela de leitura em segundos locais. Revê o aviso `moving-text-outside-safe` no vídeo e confirma manualmente máscaras, contraste, velocidade e eventuais obstruções. A prévia amostra poses. A renderização verifica os fotogramas calculados.
- No nível superior, `overlays` é uma lista de camadas sobre as cenas dirigidas. Usa tempos de início e fim relativos ao filme inteiro. As suas marcas continuam relativas à camada. Um objeto pode assim atravessar vários cortes sem voltar à posição inicial. As cenas abrangidas precisam de `direction` ou `layers`. Para manter o áudio e a ação do produto sincronizados usa o relógio do filme e confirma a captura.

Revê o storyboard, a trajetória e a duração das palavras. Depois da aprovação explícita da revisão do cliente, renderiza com `--render --approved REV` no mesmo destino. Vê o MP4 completo, os fotogramas imediatamente antes e depois do corte e a versão vertical num ecrã pequeno. As provas de geometria não avaliam gosto, precisão de uma alegação nem conforto visual.
