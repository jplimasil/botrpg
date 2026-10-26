# BotDiscord: comandos de personagem e `!ajuda`

- **Data:** 2026-10-26
- **Status:** design aprovado em conversa; aguardando revisão da especificação escrita
- **Base:** ramo `personagens`, criado de `cenario` (o `!cenario` ainda não foi juntado ao `main`)
- **Projeto relacionado:** Grimório Interativo (`../necromancer-interactive-grimoire`), fichas de personagem

## 1. Objetivo

Consultar as fichas do Grimório direto no Discord, com respostas **bem formatadas e organizadas**.

| Comando | O que mostra |
|---|---|
| `!personagens` | Lista de todos os personagens |
| `!personagem <nome>` | Informações completas do personagem |
| `!status <nome>` | Recursos (vida, mana…) e todos os atributos com seus pontos |
| `!inventario <nome>` | Equipamentos, mochila e moedas |
| `!magias <nome>` | Magias conhecidas, agrupadas por categoria |
| `!ajuda` | Todos os comandos do bot, com exemplo |

**Critério de sucesso:** `!personagem preccis` devolve, em menos de 2 s, um cartão dourado com o retrato e todas as seções da ficha, legível no celular e no computador. Nada some sem aviso, nem quando as listas são enormes.

### Decisões tomadas com o usuário
| Tema | Decisão |
|---|---|
| Formato | **Cartões (embeds)** do Discord: barra lateral dourada, retrato como miniatura, campos organizados, um emoji por seção. |
| Notas | A aba Notas **não aparece** em nenhum comando (pode ter segredos ou rascunhos). |
| Ajuda | Sim: `!ajuda`, gerado a partir da lista de comandos, para nunca ficar desatualizado. |
| Busca | A mesma do `!cenario`: flexível, ignora acentos e maiúsculas, aceita parte do nome e lista as opções se houver ambiguidade. |

## 2. Dados

### 2.1 Origem e leitura
- `characters` é a coleção das fichas (hoje são 7). `characterStatus/{id}` guarda os atributos (`requisitos` e `rolagem`).
- **Só leitura e sempre do servidor** (`getDocsFromServer` e `getDocFromServer`), com limite de 10 s (`withTimeout`). Sem rede, o comando responde com o erro de leitura; não confunde isso com "não existe".
- Novo `src/characters/load.ts`:
  - `listCharacters(): Promise<CharacterData[]>`: todos os documentos de `characters`, passados por `normalizeCharacter({ ...data, id })`.
  - `loadStatus(id): Promise<CharacterStatus | null>`: `null` se o documento não existe; caso contrário, `normalizeStatus(data)`.

### 2.2 Mesmas regras do site (cópia do Grimório)
O bot interpreta as fichas **exatamente como o site**: limita o recurso atual ao máximo, preenche padrões e traduz os nomes dos slots. Para isso, `npm run sync-kit` passa a copiar também, para `src/characters/kit/`, os arquivos abaixo, espelhando as pastas de `src/` do Grimório:

- `types/character.ts`
- `lib/normalizeCharacter.ts`
- `lib/defaults.ts`
- `lib/resources.ts`
- `lib/slots.ts`
- `lib/spells.ts`

Ajustes no script de cópia (`scripts/sync-render-kit.mjs`):
- Ele vira uma lista de **grupos** `{ origem, destino, arquivos }`: o kit de desenho atual e o novo kit de personagem.
- Imports com o apelido `@/` são reescritos para um caminho relativo dentro do kit. Exemplo: em `lib/defaults.ts`, `@/types/character` vira `../types/character.js`. Se um import apontar para um arquivo que não foi copiado, o script **falha com uma mensagem clara**.
- Imports relativos continuam ganhando `.js`, como já acontece hoje.
- A dependência `uuid`, usada por `defaults.ts`, entra no `package.json`.

## 3. Busca por nome

- `findScenario` vira `findByName<T extends Named>(list, query)` (o comportamento não muda):
  - ordem de busca: nome exato, depois início do nome, depois trecho;
  - até 10 opções quando há ambiguidade, até 3 sugestões quando nada bate;
  - em caso de empate, vence o mais recente (`updatedAt`) e depois a ordem alfabética (`localeCompare("pt-BR")`). Os personagens não têm `updatedAt`, então ficam em ordem alfabética.
- Mensagens, com o substantivo trocado conforme o comando (`cenário` ou `personagem`):
  - uso sem nome: ``Use `!personagem NomeDoPersonagem`.`` (cada comando mostra o próprio nome: `!status`, `!inventario`, `!magias`);
  - ambíguo: `Encontrei vários personagens: • A • B — digite o nome completo.`;
  - não encontrado: `Não encontrei nenhum personagem com “x”.` e, se houver sugestões, ` Você quis dizer: A, B?`;
  - erro de leitura: `Não consegui ler o Grimório agora. Tente de novo em instantes.`.
- O texto digitado pelo usuário é ecoado com no máximo **60 caracteres** (com `…` se for cortado). Isso corrige o achado menor nº 6 da revisão para todos os comandos, incluindo o `!cenario`.

## 4. Cartões

### 4.1 Regras comuns
- **Cor:** dourado `0xC9A24D`.
- **Retrato:** se o personagem tem retrato, ele vai como miniatura do **primeiro** cartão. O arquivo é anexado como `retrato.png`, convertido por `toRenderablePortrait` (WebP vira PNG) e referenciado como `attachment://retrato.png`. Se o retrato for inválido, o cartão sai sem miniatura.
- **Rodapé** dos cartões de um personagem: `Grimório Arcano · !personagem Nome · !status Nome · !inventario Nome · !magias Nome`, sem o comando atual.
- **Números** no formato brasileiro: `Intl.NumberFormat("pt-BR")` dá `1.539.787.040`.
- **Barra de recurso:** 10 segmentos `▰`/`▱`, com os preenchidos em `round(atual / máximo × 10)` (máximo 0 deixa tudo vazio), seguida de `atual/máximo`. Exemplo: `▰▰▰▰▰▰▰▰▱▱ 80/100`.
- **Texto vindo do Firestore** (nomes, descrições, itens) passa por `escapeMarkdown` do discord.js. Cada linha fica com no máximo 200 caracteres e cada descrição com no máximo 150, com `…` no corte.
- As menções continuam bloqueadas pelo registro, como no `!cenario`.
- **Recursos**, nesta ordem e com estes rótulos:
  1. ❤️ Vida (`hp`)
  2. 💧 Mana (`mp`)
  3. ⚡ Energia (`energia`)
  4. 🌌 Cosmos (`cosmos`)
  5. ⭐ Popularidade (`popularidade`)

### 4.2 Divisão automática (limites do Discord)
O módulo `src/characters/embeds/pack.ts` recebe seções `{ nome, linhas[], inline? }` e devolve cartões que respeitam os limites do Discord:

| Limite | Valor |
|---|---|
| valor de um campo | 1024 caracteres |
| nome de um campo | 256 caracteres |
| campos por cartão | 25 |
| total de um cartão | 6000 caracteres |
| descrição de um cartão | 4096 caracteres |
| cartões por mensagem | 10 |

- Uma seção maior que um campo continua no campo seguinte, com o nome `Nome (cont.)`.
- Quando um cartão enche, abre-se o próximo. Os cartões seguintes repetem o título com `(cont.)` e não têm miniatura.
- Mais de 10 cartões viram mensagens seguintes no mesmo canal (`channel.send`), com as menções bloqueadas.
- Uma seção vazia não aparece. Se a ficha inteira estiver vazia, o cartão mostra a mensagem própria daquele comando.

### 4.3 `!personagens`
- **Título:** `📜 Personagens do Grimório (N)`.
- **Descrição:** uma linha por personagem, em ordem alfabética, no formato `**Nome** — Raça · Classe · Nv N`.
- Se a lista passar de 4096 caracteres, continua em mais cartões.
- **Rodapé:** ``Use `!personagem Nome` para ver a ficha completa.``
- **Sem personagens:** `Nenhum personagem no Grimório ainda.`

### 4.4 `!personagem <nome>`
- **Título:** `📜 Nome`.
- **Descrição:** `Raça · Classe · Nível N · XP N`.
- **Campos em linha:** os 5 recursos.
- **Campos 💰 Moedas e 🧍 Perfil:**
  - Moedas: `100 ouro · 0 aço · 0 asteri`.
  - Perfil: `Idade 255 · Altura 12.75 · Peso 700 · Porte Médio`, pulando os valores vazios.
- **Listas**, um item por linha começando com `• `, na ordem:
  1. ✨ Habilidades
  2. 🔮 Passivas
  3. 🎯 Slots
  4. 🛡️ Buffs
  5. ☠️ Debuffs
  6. ✅ Vantagens
  7. ⚠️ Desvantagens
  8. 🏆 Conquistas
- **📦 Resumo:** `🎒 N itens na mochila · 🗡️ N equipados · 📖 N magias`. Itens e magias usam singular e plural; "equipados" conta os slots que não estão vazios.

### 4.5 `!status <nome>`
- **Título:** `📊 Status — Nome`.
- **Recursos:** os 5, em linha.
- **📐 Requisitos** e **🎲 Rolagem:** uma linha por atributo (`Força **37**`). No fim de cada grupo vem a linha `Total: **N pontos**`.
- **Sem documento de status:** um campo `📐 Atributos` com o texto `Nome ainda não tem status salvos no Grimório.`

### 4.6 `!inventario <nome>`
- **Título:** `🎒 Inventário — Nome`.
- **🗡️ Equipado:** uma linha por slot, na ordem do documento, no formato `**Arma:** Cajado — descrição`. O rótulo vem de `slotLabel`; um slot vazio aparece como `**Anel:** —`.
- **🎒 Mochila (N/capacidade):** uma linha por item, no formato `• **Poção de Cura** ×3 — descrição`. O `×N` só aparece quando existe `quantity`.
- **💰 Moedas:** igual ao `!personagem`.
- **Sem itens e sem equipamentos:** `Nome não carrega nada.`

### 4.7 `!magias <nome>`
- **Título:** `📖 Magias — Nome (N)`.
- **Grupos**, pela categoria de `categoryOf`, nesta ordem:
  1. ⚔️ Ataque
  2. 🛡️ Defesa
  3. 💚 Cura
  4. ✨ Passiva
- O nome do grupo leva a quantidade: `⚔️ Ataque (2)`.
- **Linha de cada magia:** `**Drenar Vida** · Dano 2d6 · 5 mana — descrição`. O efeito vem de `effectOf` e o custo é `N mana` ou `N energia`; as partes ausentes são puladas.
- **Sem magias:** `Nome ainda não conhece magias.`

### 4.8 `!ajuda`
- **Título:** `📖 Comandos do Grimório`.
- **Conteúdo:** um campo por comando, na ordem do registro. O nome do campo é o uso (``!personagem <nome>``); o valor é a descrição mais um exemplo.
- Gerado a partir dos metadados de cada comando (`Command.usage`, `Command.description`, `Command.example`), então um comando novo aparece sozinho.
- **Ordem:**
  1. `!personagens`
  2. `!personagem`
  3. `!status`
  4. `!inventario`
  5. `!magias`
  6. `!cenario`
  7. `!ajuda`
- `!comandos` e `!help` funcionam como apelidos (`Command.aliases`).

## 5. Comandos e registro

- `Command` ganha `usage`, `description`, `example` e `aliases?`. O registro trata os apelidos como nomes.
- `MessageLike.reply` aceita `{ content?, embeds?, files? }`. Também passa a existir `MessageLike.channel.send(options)`, usado para as mensagens seguintes. Ambos passam pela proteção de menções.
- Um único módulo, `src/commands/personagem.ts`, cria os quatro comandos de personagem a partir de `{ list, loadStatus, portrait }`. O passo comum (validar o nome, buscar, tratar ambíguo/não encontrado/erro) fica em uma função só.
- Cada comando de personagem chama `sendTyping` antes de ler.
- A espera de 3 s por canal e por comando continua.
- Não há fila: nada é desenhado, só texto.

## 6. Estrutura nova

```
src/characters/
  load.ts                listCharacters, loadStatus
  kit/                   cópia do Grimório (não editar)
  embeds/
    format.ts            número, barra, escape, corte, singular/plural, rodapé
    pack.ts              divisão em campos, cartões e mensagens
    personagem.ts        cartões de !personagem
    personagens.ts       cartões de !personagens
    status.ts            cartões de !status
    inventario.ts        cartões de !inventario
    magias.ts            cartões de !magias
src/commands/
  personagem.ts          os 4 comandos de personagem e !personagens
  ajuda.ts               !ajuda
```

Os construtores de cartão são **funções puras** que recebem `CharacterData` (e `CharacterStatus`) e devolvem objetos `APIEmbed` simples, fáceis de testar sem o Discord.

## 7. Testes (Vitest)

- **`format`:**
  - números pt-BR;
  - barra com 0, cheia, meio e máximo 0;
  - escape de `*_~|`;
  - corte com `…`;
  - singular e plural.
- **`pack`:**
  - 60 itens se dividem em vários campos `(cont.)`, nenhum campo passa de 1024 e nenhum cartão passa de 6000;
  - mais de 25 campos viram outro cartão;
  - mais de 10 cartões viram outra mensagem;
  - seção vazia não aparece.
- **Cartões:** os testes usam uma ficha no formato real, com:
  - números absurdos como os do Preccis;
  - um slot de equipamento extra (`botas_maluca`);
  - um item sem `quantity`;
  - uma magia sem categoria;
  - listas vazias.

  Para cada cartão, conferir o título, a ordem das seções, os textos exatos de cada caso vazio e a ausência de Notas.
- **Comandos:** com dependências falsas, cobrir:
  - uso sem nome;
  - ambíguo;
  - não encontrado com sugestão;
  - erro de leitura;
  - retrato anexado e referenciado;
  - status ausente;
  - menções bloqueadas;
  - eco do texto limitado a 60 caracteres;
  - mensagens seguintes quando passa de 10 cartões.
- **`!ajuda`:** lista todos os comandos registrados, na ordem, e os apelidos respondem.
- **`load`:**
  - normaliza as fichas (atual limitado ao máximo);
  - status ausente devolve `null`;
  - sem conexão, falha.
- **Script de cópia:** o apelido `@/` é reescrito e um import para fora do kit falha (teste do script com pastas temporárias).
- **Verificação real:** um script lê o Firestore de verdade e imprime o JSON dos cartões do Preccis e do Vagro. Tamanhos e limites são conferidos a olho.

## 8. Entrega

- O README ganha a seção de comandos (a mesma lista do `!ajuda`).
- Commits no ramo `personagens`. Juntar ao `main` e enviar ao GitHub só quando o usuário pedir.

## 9. Fora do escopo

- Editar fichas pelo Discord, rolar dados e comandos de barra.
- Botões de paginação: a divisão automática resolve o tamanho.
- Cache das fichas: cada comando lê de novo (são poucos documentos).
- Permissões por cargo (qualquer membro do canal vê qualquer ficha, como no site, que não tem login).
