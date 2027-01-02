# Amora

[Baixar PDF](guia-pt-br.pdf)

Manual de identidade · Blackberry

**A melhor amiga de quem desenvolve.**

## Posicionamento

A Amora ajuda quem desenvolve software com IA a escolher uma base técnica e manter o histórico do projeto ao trocar de assistente. Uma entrevista breve orienta a escolha de tecnologias e skills oficiais, com atenção à segurança desde o início. As sessões e os checkpoints registram decisões, pendências e o próximo passo.

A pessoa que está começando precisa entender a consequência de uma escolha. Quem já tem experiência pode querer conferir a justificativa técnica. Comece pela decisão e deixe o detalhe disponível para quem quiser se aprofundar.

## Personalidade

A dachshund que dá nome à Amora inspira o jeito de acompanhar um projeto. A ideia de melhor amiga aparece em três atitudes.

- **Atenta.** Recupera a última decisão antes de fazer outra pergunta. Evita pedir de novo o que já está registrado.
- **Cuidadosa.** Explica o risco em linguagem direta e distingue uma recomendação de uma verificação concluída.
- **Companheira.** Oferece um próximo passo concreto, inclusive quando a pessoa precisa trocar de IA. Em erros, mantém a calma e evita brincadeiras.

## Assinatura e voz

Escreva Amora com inicial maiúscula. Use o slogan completo no idioma do material, com o ponto final. Reserve a frase para apresentações e boas-vindas. No dia a dia, dê prioridade à tarefa. Use “você” e faça uma pergunta por vez.

### Uma decisão, dois níveis de detalhe

- **Primeira explicação.** “Quem pode convidar pessoas para o projeto? Se qualquer membro puder convidar, mais gente terá acesso sem a revisão de um administrador.”
- **Detalhe técnico.** “Registre na decisão de arquitetura quais papéis podem enviar convites e onde o servidor verifica essa permissão.”

### Durante o trabalho

- **Início.** “O que a primeira pessoa que abrir o aplicativo precisa conseguir fazer?”
- **Retomada.** “Você escolheu o acesso por e-mail. O envio do link já foi testado. Falta verificar o que acontece quando o link expira.”
- **Falha.** “Não consegui salvar o checkpoint. Verifique a permissão de escrita da pasta e tente novamente.”
- **Limite da verificação.** Em vez de “Seu aplicativo está seguro”, diga exatamente o que foi testado. Exemplo — “O servidor recusou o convite enviado por um visitante. Falta testar o acesso de um membro.”

Use essas frases como modelos. Só afirme que algo foi salvo ou testado quando houver confirmação.

## Marca

A assinatura horizontal combina o rosto de frente com a palavra Amora em Newsreader 650, eixo óptico 46. Use o arquivo pronto. O sufixo light indica o destino claro e dark o destino escuro. As mascotes ilustram situações do produto. O símbolo identifica o produto.

Recomendações de uso a validar na interface

- Reserve ao menos metade da altura do A maiúsculo em cada lado, a partir da borda visível, incluindo as orelhas. As linhas de proteção servem apenas como referência.
- Preserve as proporções e a linha de base horizontal. Evite comprimir ou inclinar a assinatura. Sobre fundo escuro, use o nome em marfim.
- Prefira a assinatura horizontal a partir de 180 px de largura. Em espaços menores, use o rosto sozinho. Na navbar, a referência é uma caixa de 60 × 44 px.
- Nas provas de 16 e 24 px há perda de textura. Use os favicons preparados com a arte original para abas, sem incluir o nome. Para distinguir as manchas, prefira 48 px ou mais.
- Evite colocar a marca sobre fotografias detalhadas. Use uma superfície uniforme da paleta. Preserve as cores da pelagem.
- Use a composição vertical em espaços estreitos quando o nome ainda estiver legível.

## Cores aprovadas

| Uso | Claro | Escuro |
|---|---|---|
| Fundo | Marfim #FFF7ED | Berinjela #35142F |
| Texto e palavra Amora | Berinjela #35142F | Marfim #FFF7ED |
| Destaque | Framboesa #AD1757 | Rosa #FF89AF |

Contraste sRGB entre texto e fundo de 15,30:1. O destaque sobre o próprio fundo tem 6,51:1 no tema claro e 7,31:1 no escuro. Use marfim em botões framboesa e berinjela em botões rosa. Acompanhe indicadores de estado com texto ou símbolo. As imagens transparentes deixam a superfície do aplicativo visível.

## A mascote

Use as seis ilustrações aprovadas como referência. A Amora é uma dachshund arlequim de corpo comprido, peito baixo e patas curtas. Preserve as orelhas grandes e caídas, o focinho alongado, os olhos castanhos e as marcas caramelo acima dos olhos, no focinho e nas patas. As manchas irregulares em cinza e preto acompanham o volume do corpo.

A expressão muda pelo olhar, pela inclinação da cabeça e pela postura. Mantenha o acabamento ilustrado com luz suave e a borda transparente. Para uma pose nova, compare o rosto com a Amora sentada e as proporções com a Amora caminhando. Confira a posição das manchas visíveis e a anatomia das patas.

Use uma pose por situação e deixe espaço na direção do olhar ou do movimento. Na pausa, a Amora dormindo pode acompanhar uma mensagem curta. Em uma falha, explique primeiro como a pessoa pode se recuperar. O símbolo continua sendo a identificação do produto.

## Cores na interface

Os tokens CSS e JSON usam os mesmos papéis nos dois temas. Escolha o tema pela superfície de destino e mantenha a pelagem original.

- `surface` usa o fundo do tema. `wordmark` e `text-secondary` usam a cor do texto. Diferencie legendas pelo tamanho e pelo peso.
- `on-accent` é o texto sobre um preenchimento de destaque. `focus` usa o destaque sobre o fundo do tema. Deixe uma faixa de fundo entre o contorno de foco e um botão da mesma cor.
- `border` reproduz os divisores suaves do guia. Use apenas para separação decorativa. Para indicar foco ou um limite essencial, use uma cor com contraste suficiente.

## Tipografia do produto

| Função | Família e alternativas | Peso | Tamanho / entrelinha |
|---|---|---|---|
| Chamada principal | Newsreader, Georgia, serif | 600 | 32–60 px / 1,08 |
| Título de seção | Newsreader, Georgia, serif | 600 | 29 px / 1,15 |
| Texto de documentação | Manrope, system-ui, sans-serif | 400 | 17 px / 1,6 |
| Interface | Manrope, system-ui, sans-serif | 500 | 15 px / 1,5 |
| Botão ou rótulo | Manrope, system-ui, sans-serif | 700 | 14 px / 1,4 |
| Exemplos de código | JetBrains Mono, ui-monospace, monospace | 500 | 14 px / 1,5 |

Use espaçamento de −0,035 em nos títulos editoriais e normal no corpo. Mantenha a leitura entre 55 e 75 caracteres por linha na documentação. O guia HTML inclui as três fontes e as respectivas licenças.



## Acervo e aplicações

### Assinaturas horizontal e vertical

- [`logo/logo-horizontal-front-dark.png`](../logo/logo-horizontal-front-dark.png) — Fundo escuro
- [`logo/logo-horizontal-front-dark.svg`](../logo/logo-horizontal-front-dark.svg) — Fundo escuro
- [`logo/logo-horizontal-front-light.png`](../logo/logo-horizontal-front-light.png) — Fundo claro
- [`logo/logo-horizontal-front-light.svg`](../logo/logo-horizontal-front-light.svg) — Fundo claro
- [`logo/logo-vertical-front-dark.png`](../logo/logo-vertical-front-dark.png) — Fundo escuro
- [`logo/logo-vertical-front-dark.svg`](../logo/logo-vertical-front-dark.svg) — Fundo escuro
- [`logo/logo-vertical-front-light.png`](../logo/logo-vertical-front-light.png) — Fundo claro
- [`logo/logo-vertical-front-light.svg`](../logo/logo-vertical-front-light.svg) — Fundo claro

### Nome isolado

- [`wordmark/wordmark-newsreader-650-dark.png`](../wordmark/wordmark-newsreader-650-dark.png) — Fundo escuro
- [`wordmark/wordmark-newsreader-650-dark.svg`](../wordmark/wordmark-newsreader-650-dark.svg) — Fundo escuro
- [`wordmark/wordmark-newsreader-650-light.png`](../wordmark/wordmark-newsreader-650-light.png) — Fundo claro
- [`wordmark/wordmark-newsreader-650-light.svg`](../wordmark/wordmark-newsreader-650-light.svg) — Fundo claro

### Símbolo

- [`icon/icon-front.png`](../icon/icon-front.png) — Ambos os temas
- [`icon/icon-front.svg`](../icon/icon-front.svg) — Ambos os temas

### Mascotes

- [`mascot/mascot-curious.png`](../mascot/mascot-curious.png) — Ambos os temas · Pergunta
- [`mascot/mascot-happy.png`](../mascot/mascot-happy.png) — Ambos os temas · Conclusão
- [`mascot/mascot-seated.png`](../mascot/mascot-seated.png) — Ambos os temas · Boas-vindas
- [`mascot/mascot-sleeping.png`](../mascot/mascot-sleeping.png) — Ambos os temas · Pausa
- [`mascot/mascot-sniffing.png`](../mascot/mascot-sniffing.png) — Ambos os temas · Análise
- [`mascot/mascot-walking.png`](../mascot/mascot-walking.png) — Ambos os temas · Em andamento

### Cores para implementação

- [`tokens/blackberry.css`](../tokens/blackberry.css) — Ambos os temas
- [`tokens/blackberry.json`](../tokens/blackberry.json) — Ambos os temas

### Redes sociais

- [`social/avatar.png`](../social/avatar.png) — Ambos os temas · Perfil
- [`social/opengraph.png`](../social/opengraph.png) — Ambos os temas · Open Graph

### Banners do README

- [`readme/banner-readme-pt-br-dark.png`](../readme/banner-readme-pt-br-dark.png) — Fundo escuro
- [`readme/banner-readme-pt-br-light.png`](../readme/banner-readme-pt-br-light.png) — Fundo claro

### Fontes e licenças

- [`typography/newsreader.woff2`](../typography/newsreader.woff2)
- [`typography/newsreader-OFL.txt`](../typography/newsreader-OFL.txt)
- [`typography/manrope.woff2`](../typography/manrope.woff2)
- [`typography/manrope-OFL.txt`](../typography/manrope-OFL.txt)
- [`typography/jetbrains-mono.woff2`](../typography/jetbrains-mono.woff2)
- [`typography/jetbrains-mono-OFL.txt`](../typography/jetbrains-mono-OFL.txt)

### Favicons e aplicativos

- [`favicon/app-icon-maskable-192x192.png`](../favicon/app-icon-maskable-192x192.png) — Ícone adaptável
- [`favicon/app-icon-maskable-512x512.png`](../favicon/app-icon-maskable-512x512.png) — Ícone adaptável

- [`favicon/app-icon-192x192.png`](../favicon/app-icon-192x192.png) — Ambos os temas
- [`favicon/app-icon-512x512.png`](../favicon/app-icon-512x512.png) — Ambos os temas
- [`favicon/apple-touch-icon.png`](../favicon/apple-touch-icon.png) — Ambos os temas
- [`favicon/favicon-128x128.png`](../favicon/favicon-128x128.png) — Ambos os temas
- [`favicon/favicon-16x16.png`](../favicon/favicon-16x16.png) — Ambos os temas
- [`favicon/favicon-24x24.png`](../favicon/favicon-24x24.png) — Ambos os temas
- [`favicon/favicon-32x32.png`](../favicon/favicon-32x32.png) — Ambos os temas
- [`favicon/favicon-48x48.png`](../favicon/favicon-48x48.png) — Ambos os temas
- [`favicon/favicon-64x64.png`](../favicon/favicon-64x64.png) — Ambos os temas
- [`favicon/favicon-96x96.png`](../favicon/favicon-96x96.png) — Ambos os temas
- [`favicon/favicon.svg`](../favicon/favicon.svg) — Ambos os temas
- [`favicon/favicon.ico`](../favicon/favicon.ico) — Ambos os temas

O avatar deve preservar as duas orelhas no recorte circular. Texto alternativo para Open Graph — “Amora, uma dachshund arlequim, fareja uma trilha pontilhada sob o nome do produto.”
