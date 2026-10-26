# `!dano` e `!cura`, com a ficha do site em tempo real

- **Data:** 2026-10-26
- **Status:** design aprovado em conversa ("pode seguir"); implementação direta, sem plano separado (preferência do usuário)
- **Ramos:**
  - BotDiscord `combate`, criado de `personagens`;
  - Grimório `ficha-tempo-real`, criado de `main`.

## 1. Objetivo

Aplicar dano e cura pelo Discord. A mudança vai para o Firestore e **aparece no site sem recarregar**.

| Comando | Efeito |
|---|---|
| `!dano <personagem> <valor>` | Diminui a vida atual (`hp.current`), sem ficar abaixo de 0 |
| `!cura <personagem> <valor>` | Aumenta a vida atual, sem passar do máximo (`hp.max`) |

### Decisões do usuário
| Tema | Decisão |
|---|---|
| Quem pode usar | **Qualquer pessoa do servidor.** Como compensação, cada resposta mostra quem aplicou o dano ou a cura. |
| Valor | **Número e dados**, por exemplo `120`, `2d6+3` ou `1d8+1d6+2`. |

## 2. Bot

### 2.1 Entrada
- O valor fica no **fim** da mensagem e o nome é o que vem antes. Antes de separar os dois, o bot junta os espaços em volta de `+` e `-` (`2d6 + 3` vira `2d6+3`) e depois pega a última palavra.
- **Gramática do valor:** termos separados por `+` ou `-`. Cada termo é um inteiro (`3`) ou um dado (`NdM` ou `dM`; o `d` aceita maiúscula). O primeiro termo pode ter sinal.
- **Limites:** no máximo 100 dados no total, faces de 1 a 1.000.000, cada número até 1.000.000.000 e no máximo 20 termos.
- **O total precisa ser ≥ 1.** Se não for:
  - valor ausente ou inválido: ``Use `!dano NomeDoPersonagem 12` ou `!dano NomeDoPersonagem 2d6+3`.`` (com `!cura` no `!cura`);
  - total ≤ 0: `O valor precisa ser maior que zero (deu N).`;
  - acima dos limites: `Valor grande demais: até 100 dados, 1.000.000 faces e 1.000.000.000 por número.`
- A busca do personagem é a mesma de sempre: ambíguo, não encontrado e eco de 60 caracteres. Sem nome: a mensagem de uso.
- **Rolagem:** `rollExpression(expr, random)` devolve `{ total, rolls: { term, values }[], flat, text }`. O `random` é injetável, para os testes.
  - Com até 20 dados, o texto mostra cada valor: `🎲 2d6+3: [4, 5] + 3 = **12**`.
  - Com mais dados: `🎲 30d6: **105**`.
  - Valor fixo (`120`): não há linha de dados.

### 2.2 Gravação
- `applyHp(id, delta)` faz um `runTransaction`: lê `characters/{id}`; se o documento não existe, falha com "personagem sumiu".
  - Normaliza com `clampResource` do kit e calcula `adjustResource(hp, delta)`. Isso arredonda, limita entre 0 e o máximo e garante máximo ≥ 1, como no site.
  - Grava só o campo `hp` (`{ current, max }`) com `tx.update`.
  - Devolve `{ before, after, max }`.
  - Tem limite de 10 s. Sem rede, falha (transações não usam o cache).
- **Cura com a vida já cheia:** não grava nada. A resposta é `Nome já está com a vida cheia.`, sem cartão.
- **Falha ao gravar:** `Não consegui salvar no Grimório agora. Nada foi alterado.`

### 2.3 Resposta (cartão)
- **Cores:** vermelho `0xB33A3A` para dano, verde `0x3FA35B` para cura. O retrato vai como miniatura (`retrato.png`).
- **Título:**
  - dano: `💥 Nome sofreu N de dano`, com N = antes − depois (o que realmente saiu);
  - cura: `💚 Nome recuperou N de vida`, com N = depois − antes.
- **Descrição, por linha:**
  1. `❤️ <barra> depois/máx (era antes)`;
  2. se houve dados, a linha 🎲;
  3. dano que zerou a vida: `☠️ **Nome caiu!**`;
  4. dano maior que a vida que restava: `(o golpe foi de X)`;
  5. cura além do máximo: `✨ Vida cheia! (a cura foi de X)`.
- **Rodapé:** `Aplicado por <nome de exibição> · Grimório Arcano`.
- Sem menções, como em todo o bot.

### 2.4 Comandos
- `createHpCommands({ list, applyHp, portrait, random? })` cria o `dano` e o `cura`.
- **Metadados para o `!ajuda`:**

  | Comando | Uso | Exemplo |
  |---|---|---|
  | `dano` | `!dano <nome> <valor>` | `!dano vagro 2d6+3` |
  | `cura` | `!cura <nome> <valor>` | `!cura aya 15` |

- **Sem espera entre comandos:** `Command.cooldownMs = 0`, que vale por comando e sobrepõe o padrão do registro. Em combate, dois golpes seguidos no mesmo canal não podem ser ignorados.
- `MessageLike.author` ganha `displayName?` e `username`. No `index.ts` vem de `message.member?.displayName ?? message.author.displayName`.

## 3. Site (Grimório)

### 3.1 Ficha em tempo real
- **Serviço:** `subscribeCharacter(id, onRemote): Unsubscribe` usa `onSnapshot(doc(db, "characters", id))`.
  - Ignora os eventos com `metadata.hasPendingWrites` (o eco local) e os de documento inexistente.
  - Entrega `normalizeCharacter({ ...data, id })`.
- **`useCharacter`:** depois de carregar, assina a ficha. A cada versão remota:
  - **base** é o que o site sabe que está no banco (o último estado carregado ou gravado);
  - **local** é o estado atual da tela;
  - **remoto** é o que chegou.
- **Junção por campo de primeiro nível da ficha** (`mergeRemote(base, local, remote)`, função pura):
  - se `local[k]` é igual a `base[k]` (sem edição local), fica com `remote[k]`;
  - se não, fica com `local[k]` (a edição feita no site vence);
  - a comparação é profunda e não depende da ordem das chaves.
- **Depois da junção:**
  - a base passa a ser o remoto;
  - se o resultado difere do remoto, agenda a gravação normal (`AUTOSAVE_DELAY_MS`); se é igual, nada é gravado;
  - se nada mudou na tela, o estado não é trocado (sem render à toa).
- O status (`characterStatus`) não é assinado: o bot não mexe nele.
- **Ao trocar de personagem ou desmontar a tela:** cancela a assinatura.

### 3.2 Testes do site
- **`mergeRemote`:**
  - sem edição local, adota o remoto;
  - com moedas editadas e vida mudada no bot, fica com as duas;
  - mesmo campo editado nos dois lados: o local vence;
  - ordem das chaves diferente: conta como igual.
- **`useCharacter`, com o serviço simulado:**
  - uma versão remota atualiza `character.hp` sem gravar;
  - com uma edição pendente, a versão remota é juntada e a gravação seguinte leva a vida nova;
  - o eco (`hasPendingWrites`) é ignorado;
  - a assinatura é cancelada ao trocar de personagem.

## 4. Testes do bot

- **Rolagem e entrada:** gramática, sinais, maiúsculas, limites, total ≤ 0, `random` fixo, texto da linha 🎲 com até 20 dados e com mais.
- **Separar nome e valor:** `Vagro 2d6 + 3`, `Goblin 2 5` (nome "Goblin 2"), só o nome e só o valor.
- **Cartões:**
  - títulos e cores;
  - `(era X)`;
  - queda a 0;
  - golpe maior que a vida;
  - cura além do máximo;
  - rodapé com o autor.
- **Comandos, com dependências falsas:**
  - uso;
  - ambíguo;
  - valor inválido;
  - vida cheia (não chama `applyHp`);
  - erro ao gravar;
  - sem espera entre golpes seguidos;
  - aparecem no `!ajuda`.
- **`applyHp`, com o Firestore simulado:**
  - grava só o `hp` com os limites;
  - documento inexistente;
  - sem conexão, falha.
- **Verificação real:**
  1. cria um personagem temporário `__teste_bot__`;
  2. aplica dano e cura pela função real;
  3. confere no Firestore;
  4. **apaga o personagem**.

## 5. Riscos e entrega

- As regras do Firestore estão abertas até **2026-11-22**. Quando o login fechar as regras, o bot vai precisar de uma credencial própria (conta de serviço com Admin SDK) para continuar gravando. Isso fica registrado no README.
- **Janela de corrida restante:** se o site gravar a ficha inteira entre a gravação do bot e a chegada da versão remota (frações de segundo), a vida antiga volta. A chance é pequena e fica documentada.
- O site só muda para os jogadores depois que o ramo `ficha-tempo-real` for juntado ao `main`, enviado ao GitHub e publicado. Isso fica a pedido do usuário.
- **Fora do escopo:**
  - dano e cura em mana e energia;
  - desfazer;
  - aviso visual no site de que a vida mudou pelo Discord.
