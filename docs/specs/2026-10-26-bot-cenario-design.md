# BotDiscord: comando `!cenario` (imagem do cenário tático)

- **Data:** 2026-10-26
- **Status:** aprovado em conversa; aguardando revisão da especificação escrita
- **Projeto relacionado:** Grimório Interativo, em `../necromancer-interactive-grimoire`, recurso "Cenário Tático"

## 1. Objetivo

Um bot do Discord para a mesa de RPG. A primeira função é o comando de texto `!cenario NomeDoCenário`: ele responde **no mesmo canal** com uma **imagem PNG do estado atual do cenário**, com o mesmo visual do tabuleiro do Grimório.

**Critério de sucesso:** alguém digita `!cenario floresta sombria` e, em poucos segundos, recebe a imagem com todos os elementos que estão no mapa naquele momento e uma linha de resumo.

### Decisões tomadas com o usuário
| Tema | Decisão |
|---|---|
| Hospedagem | Primeiro **neste computador**, já preparado para nuvem: `Dockerfile` e configuração por variável de ambiente. |
| Busca do nome | **Flexível:** ignora maiúsculas e acentos; nome exato, depois início ou trecho; se vários baterem, o bot lista as opções. |
| Renderização | **Reaproveitar o desenho do Grimório:** os mesmos componentes SVG, renderizados com `react-dom/server` e convertidos em PNG pelo `@resvg/resvg-js`. |
| Comando | Apenas o prefixo **`!cenario`**. Comandos de barra ficam fora por enquanto. |

## 2. Segurança e configuração

- **Token do bot:** só na variável `DISCORD_TOKEN`, lida de `.env` (que está no `.gitignore`). Nunca vai para commit, log ou mensagem. O `.env.example` documenta o formato.
- **Recomendação ao usuário:** o token e o Client Secret foram compartilhados em conversa. Gerar novos no Discord Developer Portal quando o bot estiver funcionando e atualizar o `.env`.
- **Firestore:** o bot usa a configuração **web pública** do projeto `altair-287d5`, a mesma do app, e **apenas lê**: `scenarios`, `scenarios/{id}/elements` e `characters`. Nenhuma credencial administrativa.
- **Discord Developer Portal**, a ser feito pelo usuário com guia no README:
  - ativar **Message Content Intent**;
  - convidar o bot com as permissões **View Channel, Send Messages, Attach Files, Read Message History** (o link de convite com o `client_id` fica no README).

## 3. Estrutura

```
BotDiscord/
  src/index.ts                  cria o Client (intents Guilds, GuildMessages, MessageContent), carrega comandos, login
  src/config.ts                 lê e valida DISCORD_TOKEN (erro claro se ausente)
  src/commands/registry.ts      prefixo "!", parsing "!comando argumentos", despacho, cooldown por canal
  src/commands/cenario.ts       o comando !cenario
  src/firebase.ts               initializeApp + getFirestore (sem analytics)
  src/scenarios/find.ts         normalização e busca flexível (pura)
  src/scenarios/load.ts         lê cenário, elementos e personagens vinculados; valida com o kit
  src/render/kit/               CÓPIA do Grimório: model/types.ts, model/validate.ts, model/geometry.ts
  src/render/views/             CÓPIA do Grimório: MarkerView, ShapeView, StrokeView, TerrainView, TextView (componentes puros)
  src/render/static/            versões estáticas: StaticGrid, StaticCoordinates, StaticElement (sem hooks nem animação)
  src/render/renderScenario.ts  renderScenarioSvg(...) e renderScenarioPng(...)
  assets/fonts/                 Cinzel, Cinzel Decorative, EB Garamond (TTF, SIL Open Font License)
  assets/grain.png              ladrilho de ruído 128×128 pré-gerado (o mesmo efeito de grão do app)
  scripts/sync-render-kit.mjs   recopia kit e views do Grimório e reescreve imports "@/..." para caminhos relativos
  Dockerfile, .dockerignore, README.md
```

- **Pilha:** Node 20+, TypeScript (ESM), `discord.js` ^14, `firebase` 10.8.x (mesma versão do Grimório), `react` e `react-dom` 18.3, `@resvg/resvg-js`, `dotenv`.
- **Desenvolvimento:** `typescript`, `tsx`, `vitest`, `@types/node`, `@types/react`.
- **Scripts:**
  - `npm run dev` (tsx watch);
  - `npm run build` (tsc);
  - `npm start` (node dist);
  - `npm test` (vitest);
  - `npm run sync-kit`.

## 4. Comando `!cenario`

1. **Parsing.** A mensagem começa com `!cenario`, sem diferenciar maiúsculas. O argumento é o resto da linha, sem espaços nas pontas. Mensagens de bots são ignoradas.
2. **Sem argumento:** responde `Use \`!cenario NomeDoCenário\`.`
3. **Busca** (`find.ts`, pura). `normalize(s)` converte para minúsculas, remove acentos (NFD sem marcas diacríticas) e reduz espaços repetidos. A ordem é:
   1. igualdade exata normalizada;
   2. um único nome que **começa com** o texto;
   3. um único nome que **contém** o texto;
   4. **vários** candidatos → resultado "ambíguo" com até 10 nomes, ordenados por última atualização;
   5. nenhum → "não encontrado", com até 3 sugestões por semelhança de palavras.
4. **Respostas:**
   - **encontrado:** "digitando…" (`channel.sendTyping()`), leitura, renderização e resposta com o anexo `cenario-<slug>.png` e o texto `🗺️ **{nome}** · {cols}×{rows} · {n} elemento(s) · atualizado {relativo}` (relativo em português, via `Intl.RelativeTimeFormat("pt-BR")`);
   - **ambíguo:** `Encontrei vários cenários: • A • B • C — digite o nome completo.`;
   - **não encontrado:** `Não encontrei nenhum cenário com “{texto}”.` e, se houver, `Você quis dizer: …?`;
   - **erro de leitura ou renderização:** `Não consegui ler o Grimório agora. Tente de novo em instantes.` (o erro técnico vai só para o log, sem dados sensíveis).
5. **Proteção:**
   - espera de **3 s por canal** (durante ela, comandos repetidos são ignorados em silêncio);
   - **uma renderização por vez**, em fila; se a fila tiver mais de 5 pedidos, responde `Estou ocupado desenhando outros mapas, tente de novo em instantes.`.
6. **Registro de comandos:** o `registry` aceita novos comandos `{ name, run(message, args) }` sem mexer no `index.ts`.

## 5. Leitura de dados (`load.ts`)

- **Lista de cenários:** `getDocs(collection(db, "scenarios"))`, validados com `validateScenario`.
- **Cenário escolhido:**
  - `getDocs(collection(db, "scenarios", id, "elements"))`, cada documento validado com `validateElement`;
  - os inválidos são ignorados e contados no log.
- **Personagens:**
  - para cada `characterId` distinto dos marcadores, `getDoc(doc(db, "characters", id))` → `{ name, retrato? }`;
  - `retrato` só é usado se começar com `data:image/` (mesma regra do app);
  - personagem ausente → o marcador fica genérico.
- Tudo com tempo limite de **10 s**. Estourar o limite conta como erro de leitura.

## 6. Renderização

- **`renderScenarioSvg(scenario, elements, characters, opts?) → string`:** um SVG completo em **coordenadas do mundo**, com `viewBox` cobrindo o mapa mais uma margem para as coordenadas. Contém:
  - fundo `ink` (`#0d0905`) fora do mapa;
  - pergaminho (gradiente radial `#cdb98f → #a88e62 → #6b5534`) mais o ladrilho `grain.png` embutido como data URL;
  - grade como **um** `<path>` de linhas (`#3a2a1c`, opacidade 0,35, espessura fixa na imagem final);
  - moldura dourada fina;
  - elementos ordenados por `z`, desenhados pelas **mesmas views do Grimório**, com marcadores vinculados mostrando retrato recortado e anel dourado;
  - coordenadas A, B, C… e 1, 2, 3… na margem, em Cinzel dourado `#e8c46a` sobre faixa escura, com o mesmo espaçamento das coordenadas do app quando as células ficam pequenas.
- **Seleção, animações e camadas de interação não são desenhadas.**
- **`renderScenarioPng(svg) → Buffer`:** `@resvg/resvg-js` com as fontes de `assets/fonts` carregadas (`fontFiles`, `loadSystemFonts: false`, `defaultFontFamily: "EB Garamond"`). O resultado:
  - lado maior até **2048 px**;
  - escala mínima de **24 px por célula**: se a grade for tão grande que isso ultrapasse 2048 px, prevalece o limite de 2048 px e as coordenadas são espaçadas;
  - PNG abaixo de **8 MB**. Se passar, a escala é reduzida em 25% e o PNG é gerado de novo, até 2 vezes.
- **Fidelidade:** as views copiadas renderizam exatamente o mesmo SVG do editor. As diferenças aceitas são a ausência de seleção e de animação, e as coordenadas desenhadas na margem do próprio SVG, e não sobre a tela.

## 7. Manutenção da cópia (`sync-render-kit.mjs`)

- O script copia de `../necromancer-interactive-grimoire/src/features/scenario/`:
  - `model/types.ts`, `validate.ts` e `geometry.ts` para `src/render/kit/model/`;
  - `board/elements/{Marker,Shape,Stroke,Terrain,Text}View.tsx` para `src/render/views/`.
- Ele reescreve os imports `@/features/scenario/...` para caminhos relativos e escreve no topo de cada arquivo `// Copiado de necromancer-interactive-grimoire (<arquivo>) — não editar; rode npm run sync-kit`.
- Falha com mensagem clara se o repositório do Grimório não estiver ao lado.

## 8. Testes (Vitest)

- **`find.ts`:** acentos e maiúsculas; exato vence parcial; início; trecho; ambíguo com até 10 nomes; não encontrado com sugestões; espaços extras.
- **`renderScenarioSvg`:** um cenário de exemplo com marcador vinculado (retrato data URL), terreno "perigo", traço, seta e texto. Verifica:
  - um único `path` da grade;
  - os rótulos "A" e "1";
  - um `<image>` com o retrato;
  - a hachura;
  - a ordem por `z`;
  - a ausência de seleção.
- **`renderScenarioPng`:** gera um PNG real (cabeçalho PNG, dimensões dentro dos limites, menor que 8 MB).
- **Comando `!cenario`, com `message` falsa e loader/render simulados:** respostas de uso, ambíguo, não encontrado, sucesso (anexo e texto de resumo), erro de leitura, espera por canal e fila cheia.
- **`config`:** sem `DISCORD_TOKEN`, termina com a mensagem `Defina DISCORD_TOKEN no arquivo .env`.

## 9. Execução e entrega

- **Localmente:** `npm install`, `.env` com o token, `npm run dev`. O console mostra `Bot conectado como <tag>`.
- **Nuvem, depois:** o `Dockerfile` usa `node:20-slim`, faz `npm ci --omit=dev` após o build e roda `node dist/index.js`. O token vai por variável de ambiente.
- **README em português:**
  - o que o bot faz;
  - criar o app no Developer Portal, gerar o token, ativar a Message Content Intent e o link de convite;
  - instalar e rodar;
  - `npm run sync-kit`;
  - publicar na nuvem (genérico).
- **Git:** repositório local em `BotDiscord` (branch `main`). Nada é enviado ao GitHub sem pedido.

## 10. Fora do escopo

- Escrever no mapa pelo Discord e atualização automática de imagens já enviadas.
- Comandos de barra, permissões por cargo do Discord e hospedagem na nuvem.
- Recorte de um trecho do mapa (zoom ou área).
