# BotDiscord `!cenario`: Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bot do Discord em Node/TypeScript que responde `!cenario Nome` com um PNG do cenário tático do Grimório, desenhado com as mesmas peças SVG do app.

**Architecture:** Funções puras (busca, render SVG) testadas isoladamente. As peças de desenho do Grimório são copiadas com a mesma estrutura de pastas (`kit/model`, `kit/board/elements`), então os imports relativos continuam válidos. Uma camada estática (grade, coordenadas, elemento) substitui as partes com hooks. O resvg converte o SVG em PNG. O discord.js recebe o comando por um registro de comandos com prefixo `!`.

**Tech Stack:** Node 20+ (local: 24), TypeScript ESM, discord.js ^14, firebase 10.8.1, react / react-dom 18.3.1, @resvg/resvg-js, dotenv; vitest, tsx.

**Spec:** `docs/specs/2026-10-26-bot-cenario-design.md`

## Global Constraints
- O token só pode vir de `DISCORD_TOKEN` (`.env`). Nunca escrever o token em código, logs, testes ou commits.
- O Firestore é só leitura: projeto `altair-287d5`, com a configuração web pública (a mesma de `necromancer-interactive-grimoire/src/config/firebase.ts`, sem analytics).
- Arquivos em `src/render/kit/**` são cópias geradas por `npm run sync-kit` e não são editados à mão.
- Textos para o usuário em português, exatamente como na seção 4 da spec.
- Imagem: lado maior ≤ 2048 px, PNG < 8 MB.
- Commits: caminhos explícitos e mensagem terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Nunca fazer push sem pedido.

## Review Focus
1. Nome com acentos ou maiúsculas diferentes, ou digitado pela metade, encontra o cenário certo; ambiguidade lista opções em vez de escolher errado → Task 1.
2. Cenário vazio, com milhares de elementos ou com grade 100×100 gera imagem dentro dos limites → Task 2.
3. Marcador vinculado a personagem apagado, ou com retrato inválido, não quebra a imagem → Tasks 2 e 3.
4. Firestore lento ou fora do ar responde com a mensagem amigável em até cerca de 10 s, sem travar o bot → Task 3.
5. Spam do comando no mesmo canal, ou vários canais ao mesmo tempo, respeita a espera e a fila → Task 3.

---

### Task 1: Projeto base, configuração e busca

**Files:** `package.json`, `tsconfig.json`, `vitest.config.ts`, `src/config.ts`, `src/scenarios/find.ts`, `src/scenarios/__tests__/find.test.ts`, `src/__tests__/config.test.ts`

**Interfaces:**
- `loadConfig(env = process.env): { token: string }`: lança `Error("Defina DISCORD_TOKEN no arquivo .env")` se o token estiver vazio.
- `normalize(s: string): string`: minúsculas, NFD sem diacríticos, espaços colapsados e aparados.
- `findScenario<T extends { name: string; updatedAt?: number }>(list: T[], query: string)`, que retorna um destes:
  - `{ kind: "found"; item: T }`
  - `{ kind: "ambiguous"; items: T[] }` (até 10, por `updatedAt` desc)
  - `{ kind: "notFound"; suggestions: T[] }` (até 3, por número de palavras normalizadas em comum, > 0)
  - `{ kind: "empty" }` (query vazia)

  A ordem de busca é: exato, depois único que começa com o texto, depois único que contém o texto. Se houver vários em qualquer etapa, o resultado é `ambiguous`.

- [ ] Instalar as dependências (`npm i discord.js firebase@10.8.1 react@18.3.1 react-dom@18.3.1 @resvg/resvg-js dotenv`; `npm i -D typescript tsx vitest @types/node @types/react@18 @types/react-dom@18`). Scripts: `dev`, `build`, `start`, `test`, `sync-kit`. tsconfig: `module` NodeNext, `jsx` react-jsx, `strict`, `outDir` dist.
- [ ] Testes que falham. Casos de `find`:
  - "floresta sombria" → "Floresta Sombria";
  - "Flo" → found, se for o único;
  - "a" com vários → ambiguous;
  - "xyz" → notFound com sugestões por palavra;
  - "  " → empty;
  - o exato vence quando há "Taverna" e "Taverna 2".

  Caso de `config`: sem token → mensagem exata.
- [ ] Implementar e ver os testes passarem; commit `feat: projeto base, configuração e busca de cenários`.

### Task 2: Kit copiado, renderização SVG e PNG

**Files:** `scripts/sync-render-kit.mjs`, `src/render/kit/**` (gerado), `src/render/static/StaticGrid.tsx`, `StaticCoordinates.tsx`, `StaticElement.tsx`, `src/render/renderScenario.tsx`, `assets/fonts/*.ttf`, `src/render/__tests__/renderScenario.test.ts`

**Interfaces:**
- `sync-render-kit.mjs`:
  - copia `model/{types,validate,geometry}.ts` e `board/elements/{MarkerView,ShapeView,StrokeView,TerrainView,TextView}.tsx` e `markerUtils.ts` de `../necromancer-interactive-grimoire/src/features/scenario/` para `src/render/kit/`, na mesma estrutura;
  - adiciona o cabeçalho "Copiado de … não editar";
  - falha com mensagem clara se a origem não existir.
- `renderScenarioSvg(scenario: Scenario, elements: ScenarioElement[], characters: Map<string, { name: string; retrato?: string }>): { svg: string; width: number; height: number }`:
  - margem de coordenadas de `max(24, cell*0.5)` unidades;
  - escala `s = min(2048 / maior lado em unidades, max(24/cell, …))`. Em resumo, `scale = min(2048/maxSide, 1)`, com o mínimo de 24 px por célula respeitado quando couber;
  - `width`/`height` em pixels;
  - fundo `#0d0905`, pergaminho com gradiente radial e grão via `feTurbulence` (o resvg suporta);
  - grade como um único `<path data-grid>`, moldura dourada;
  - elementos por `z` com `StaticElement` (despacha para as views do kit, sem seleção e sem animação);
  - `StaticCoordinates` na margem, com espaçamento: passo de colunas `ceil(24/(cell*scale))` e de linhas `ceil(14/(cell*scale))`;
  - SVG completo com `xmlns` e `xmlns:xlink`, renderizado com `renderToStaticMarkup`.
- `renderScenarioPng(svg: string, width: number): Buffer`: `new Resvg(svg, { fitTo: { mode: "width", value: width }, font: { fontFiles, loadSystemFonts: false, defaultFontFamily: "EB Garamond" } }).render().asPng()`.
- `renderScenario(...)`: combina as duas funções. Se o PNG passar de 8 MB, reduz `width` em 25% e tenta de novo, até 2 vezes.
- Fontes: Cinzel, Cinzel Decorative e EB Garamond em TTF (OFL), baixadas de `github.com/google/fonts` (`ofl/cinzel`, `ofl/cinzeldecorative`, `ofl/ebgaramond`).

- [ ] Rodar `npm run sync-kit` e confirmar que `tsc` compila o kit.
- [ ] Testes que falham, com um cenário de exemplo contendo um marcador vinculado (retrato data URL), um terreno "perigo", um traço, uma seta e um texto:
  - existe um `path[data-grid]`;
  - os textos "A" e "1" aparecem;
  - há um `<image` com o retrato;
  - há o padrão de hachura;
  - a ordem por `z` é respeitada;
  - não aparece `data-selected`.

  E também:
  - cenário vazio gera um SVG válido;
  - grade 100×100 dá largura ≤ 2048;
  - o PNG começa com `\x89PNG` e tem menos de 8 MB.
- [ ] Implementar e ver os testes passarem; commit `feat: renderização do cenário em SVG e PNG com as peças do Grimório`.

### Task 3: Leitura do Firestore, comando e registro

**Files:** `src/firebase.ts`, `src/scenarios/load.ts`, `src/commands/registry.ts`, `src/commands/cenario.ts`, `src/util/relativeTime.ts`, testes de cada um.

**Interfaces:**
- `listScenarios(): Promise<Scenario[]>` e `loadScenarioData(s: Scenario): Promise<{ elements; characters }>`. Validam com o kit e só aceitam `retrato` que começa com `data:image/`. Usam `withTimeout(p, 10000)`.
- `relativeTime(ms: number, now = Date.now()): string` → "há 5 minutos" (`Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" })`).
- `createRegistry(commands: Command[], opts?: { cooldownMs = 3000 })`, com `Command = { name: string; run(msg: MessageLike, args: string): Promise<void> }`:
  - `handle(msg)` ignora bots, faz o parsing `!nome resto` sem diferenciar maiúsculas e aplica a espera por canal (ignorando em silêncio).
- `createCenarioCommand(deps: { list; load; render; queueLimit = 5 })`:
  - todas as mensagens exatas da spec, seção 4;
  - fila de 1 renderização por vez;
  - recusa quando há mais de 5 pedidos esperando;
  - `sendTyping`;
  - resposta `{ content, files: [{ attachment: Buffer, name: "cenario-<slug>.png" }] }`.
- `MessageLike`: `{ author: { bot: boolean }; content: string; channelId: string; channel: { sendTyping(): Promise<unknown> }; reply(opts): Promise<unknown> }`.

- [ ] Testes que falham, com dependências e mensagens falsas:
  - uso sem nome;
  - ambíguo;
  - não encontrado com sugestão;
  - sucesso com anexo e resumo;
  - erro de leitura;
  - tempo limite;
  - espera por canal;
  - fila cheia;
  - bots ignorados;
  - `relativeTime`.
- [ ] Implementar e ver os testes passarem; commit `feat: comando !cenario com busca, fila e respostas`.

### Task 4: Inicialização, README, Docker e verificação

**Files:** `src/index.ts`, `README.md`, `Dockerfile`, `.dockerignore`

- `index.ts`:
  - `dotenv/config`, `loadConfig()`;
  - `new Client({ intents: [Guilds, GuildMessages, MessageContent] })`;
  - `messageCreate` → `registry.handle`;
  - em `ready`, imprime `Bot conectado como <tag>`;
  - em erro de login (token inválido, intent desativada), mostra uma mensagem clara em português.
- README em português, conforme a spec, seção 9. Inclui o link de convite `https://discord.com/oauth2/authorize?client_id=<APP_ID>&scope=bot&permissions=117760`, com instrução de onde achar o APP_ID.
- Dockerfile em duas etapas com `node:20-slim`.
- [ ] Verificação: `npm test`, `npx tsc --noEmit`, `npm run build`. Rodar `npm run dev` para confirmar o login real com o token do `.env` e testar `!cenario` num servidor, se o bot já estiver convidado. Se não estiver, registrar isso no relatório.
- [ ] Commit `feat: inicialização do bot, README e Dockerfile`.
