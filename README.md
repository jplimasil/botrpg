# Bot do Grimório

Bot de Discord que conversa com o **Grimório** (projeto Firebase `altair-287d5`).

## O que ele faz

| Comando | Resposta |
|---|---|
| `!eu sou <nome>` | Liga a sua conta do Discord ao seu personagem. Depois disso, `!personagem`, `!status`, `!inventario`, `!magias` e `!meusbuffs` funcionam sem o nome, e `!dano 12` / `!cura 2d6` valem para o seu personagem. `!eu` mostra quem você é e `!eu esquecer` desfaz. |
| `!personagens` | Lista todos os personagens do Grimório, com raça, classe e nível. |
| `!personagem <nome>` | Ficha completa em cartão: recursos (vida, mana, energia, cosmos, popularidade), moedas, perfil, habilidades, passivas, slots, buffs, debuffs, vantagens, desvantagens e conquistas. As Notas nunca aparecem. |
| `!status <nome>` | Recursos e todos os atributos (Requisitos e Rolagem), com o total de pontos de cada grupo. |
| `!inventario <nome>` | Equipamentos por slot, mochila (com quantidade e capacidade) e moedas. |
| `!magias <nome>` | Magias conhecidas, por categoria (Ataque, Defesa, Cura, Passiva), com efeito, custo e descrição. |
| `!dano <nome> <valor>` | Tira vida do personagem no Grimório (nunca abaixo de 0). O valor pode ser número (`120`) ou dados (`2d6+3`, `1d8+1d6+2`). |
| `!cura <nome> <valor>` | Devolve vida ao personagem (nunca acima do máximo), com número ou dados. |
| `!mana <+ ou -valor> <nome>` | `!mana -10 aya` tira mana; `!mana +10 aya` ou `!mana 10 aya` devolve. Aceita dados (`-2d6`), o nome pode vir antes do valor, e fica sempre entre 0 e o máximo. Por extenso: `!gastarmana` e `!recuperarmana`. |
| `!energia <+ ou -valor> <nome>` | O mesmo para a energia. Por extenso: `!gastarenergia` e `!recuperarenergia`. |
| `!pagar <nome> <valor> [moeda]` | Seu personagem (o do `!eu sou`) paga ouro, aço ou asteri a outro. Sem moeda, é ouro. Ex.: `!pagar aya 50 ouro`. |
| `!dar [qtd] <item> para <nome>` | Seu personagem passa um item da mochila para outro. Ex.: `!dar 2 poção de cura para aya`. |
| `!ranking [campo]` | Tabela do grupo por nível (padrão), xp, ouro, aço, asteri ou popularidade. Também funciona como `!top`. |
| `!cenario <nome>` | Imagem PNG do cenário tático exatamente como ele está agora no Grimório, com a coordenada de cada célula. |
| `!buffs [status]` | Ganhos de cada status por nível (Força, Velocidade, Intuição…). Sem nome, lista todos os status e em quais níveis cada um libera algo. Os textos ficam em `src/buffs/data.ts`. |
| `!meusbuffs <nome>` | Buffs que o personagem já liberou, status por status, de acordo com o valor de cada um na ficha, e quanto falta para o próximo marco. Também funciona como `!buffsde`. |
| `!ajuda` | Mostra todos os comandos com exemplo. Também funciona como `!comandos` e `!help`. |

Os cartões de personagem (`!personagem`, `!status`, `!inventario`, `!magias` e `!meusbuffs`) vêm com botões **📜 Ficha · 📊 Status · 🎒 Inventário · 📖 Magias · ✨ Buffs**. Um clique troca o conteúdo do cartão, lendo a ficha de novo, então mostra sempre os dados atuais. Qualquer pessoa no canal pode clicar, e os botões continuam funcionando depois que o bot reinicia. Se a tela nova precisar de mais de uma mensagem, o restante vem logo abaixo.

Os cartões de personagem levam o retrato como miniatura. Listas muito grandes continuam em outros campos e cartões, sem cortar nada.

A busca pelo nome é flexível: ignora maiúsculas e acentos e aceita parte do nome (`!personagem precc` encontra “Preccis”, `!cenario cripta` encontra “A Cripta Esquecida”).

- Se vários nomes combinarem, o bot lista as opções.
- Se nenhum combinar, ele sugere os mais parecidos.

### Dano e cura

- **O que muda no Grimório:** só a vida (`hp`) do personagem, gravada numa transação. Dois golpes ao mesmo tempo não se perdem.
- **No site:** com a ficha aberta, a barra de vida se atualiza sozinha em menos de um segundo, sem recarregar. Isso vale a partir da versão do Grimório com a "ficha em tempo real". Se você estiver editando outra coisa na ficha, a sua edição e a vida nova ficam juntas.
- **Quem pode usar:** qualquer pessoa que veja o canal. Cada resposta mostra quem aplicou o dano ou a cura.
- **Sem espera entre usos:** golpes seguidos no mesmo canal não são ignorados.

### Rolar dados

- No canal de `DADOS_CANAL_ID`, digite a rolagem direto, sem `!`: `d20`, `1d20+5 para acertar`, `4d6kh3`, `6#4d6kh3`. É a mesma sintaxe da aba **Dados** do site (a do Rollem).
- O bot responde no canal e a rolagem aparece na aba **Dados**, no nome do seu personagem do `!eu sou` (sem ele, no seu nome do Discord).
- As rolagens feitas no site também saem nesse canal.
- Se o bot Rollem original também estiver no canal, os dois respondem: tire um deles de lá.

### Quem é você (`!eu sou`)

- Cada conta do Discord liga a um personagem. Várias contas podem ligar ao mesmo personagem, e `!eu sou` com outro nome troca o vínculo.
- Com o vínculo, digitar o nome continua funcionando: `!status aya` mostra a Aya, e `!dano aya 5` acerta a Aya, mesmo que você seja o Vagro.
- O vínculo guarda o ID da ficha, então renomear o personagem no Grimório não o desfaz. Se a ficha for apagada, o bot pede um `!eu sou` novo.
- Os vínculos ficam no arquivo `data/vinculos.json`, na pasta do bot (ou no caminho de `VINCULOS_ARQUIVO`), e não no Grimório. Esse arquivo não vai para o Git. Apagar o arquivo desfaz todos os vínculos.

### Pagar e dar

- Quem paga ou dá é sempre o **seu** personagem, o do `!eu sou`. Ninguém mexe no dinheiro ou na mochila dos outros.
- Tudo acontece numa transação: o bot confere o saldo (ou a quantidade do item) no momento da gravação e muda as duas fichas juntas, ou nenhuma. Sem saldo, nada muda.
- Item igual (mesmo nome, descrição e tipo) que quem recebe já tenha soma na quantidade. Se não tiver, o item ocupa um espaço novo, e o bot recusa quando a mochila de quem recebe está cheia.
- Para nomes com espaço, use `para`: `!dar espada longa para Mestre das Sombras`. Sem `para`, a última palavra é quem recebe.
- O bot grava só os campos `moedas` e `backpack`. Com a ficha aberta, o site mostra a mudança sozinho, a menos que alguém esteja editando esse mesmo campo no site naquele momento; aí a edição do site prevalece quando for salva.

### Avisos automáticos

O bot escuta o Grimório em tempo real e avisa num canal quando algo muda na ficha, seja pelo site ou pelo `!dano`:

- `📈 Aya subiu para o nível 62`
- `🏆 Cratus ganhou a conquista Primeiros Passos`
- `💪 Aya aumentou Força (48 → 50)` (só personagens de jogador)
- `🔓 Vagro liberou Músculos Divinos (Força 50)` quando um status sobe e alcança um marco da tabela de buffs (veja `!buffs` e `!meusbuffs`)
- `🩸 Ekom está com 24% de vida` (abaixo de 25%), `💀 Ekom está com 10% de vida` (abaixo de 10%), `☠️ Ekom caiu (0 de vida)`

Como funciona:

- **Um canal para cada assunto:** `FICHA_CANAL_ID` (nível, conquistas, vida baixa, dano e cura), `STATUS_CANAL_ID` (aumentos de status e buffs liberados) e `MISSOES_CANAL_ID` (Mural de Missões). Sem `STATUS_CANAL_ID`, os status saem junto das fichas; o que mais ficar sem canal sai em `AVISOS_CANAL_ID`.
- **Cópia de segurança:** com `BACKUP_CANAL_ID`, o bot posta um arquivo com as fichas e o resto da campanha 1 hora depois da última mudança nas fichas (o fim do jogo), ou na hora com `!backup`. Só posta se algo mudou. Para restaurar uma ficha: site → Mestre do Universo → Cópia de segurança.
- **Quem caiu (0 de vida):** sai em `AVISOS_CANAL_ID`, e não no canal das fichas.
- **Imagens do `!cenario`:** com `CENARIOS_CANAL_ID`, saem sempre nesse canal, e quem pediu em outro recebe o link dele.
- **Ligar:** coloque o ID do canal em `AVISOS_CANAL_ID` no `.env` e reinicie o bot. Para copiar o ID, ative o **Modo desenvolvedor** no Discord (Configurações → Avançado) e clique com o botão direito no canal → **Copiar ID do canal**. Sem essa linha, os avisos ficam desligados.
- **Espera de 5 segundos:** o bot só avisa depois que a ficha fica 5 s sem mudar. Assim, digitar "62" no nível não avisa "6", e vários cliques na vida viram um aviso só.
- **Vida baixa** avisa só quando a vida entra numa faixa pior (25%, 10%, 0). Curar não avisa; se a vida cair de novo depois, avisa de novo.
- **Ao ligar o bot**, ele guarda como as fichas estão e não anuncia nada. O que mudou enquanto ele estava desligado não é avisado.
- **Personagem novo** no Grimório entra sem aviso; os próximos ganhos dele são avisados normalmente.
- **Conquista renomeada** no site conta como conquista nova.

O resto do bot só **lê** o Firestore.

> O bot usa uma **conta de serviço do Firebase** (veja "Chave do Firebase" abaixo), então continua lendo e gravando mesmo com o login e as regras fechadas do Grimório.

## 1. Criar o bot no Discord

1. Acesse o [Discord Developer Portal](https://discord.com/developers/applications) e abra o seu aplicativo (ou crie um com **New Application**).
2. Em **Bot**, clique em **Reset Token** e copie o token. Ele só aparece uma vez.
3. Ainda em **Bot**, ative **Message Content Intent** e salve. Sem isso o bot não consegue ler o `!cenario`.
4. Convide o bot para o seu servidor por este link (troque `<APP_ID>` pelo **Application ID**, que fica em **General Information**):

   ```
   https://discord.com/oauth2/authorize?client_id=<APP_ID>&scope=bot&permissions=117760
   ```

   Para o aplicativo atual, o link é:
   https://discord.com/oauth2/authorize?client_id=1184940507428831322&scope=bot&permissions=117760

   As permissões pedidas são: ver canais, enviar mensagens, inserir links, anexar arquivos e ler o histórico de mensagens.

> **Segurança:** o token é a senha do bot. Não o coloque no código, em prints nem em mensagens. Se ele vazar, use **Reset Token** de novo e atualize o `.env`. O mesmo vale para o **Client Secret** (em **OAuth2**), que este bot não usa.

## 2. Instalar e rodar no seu computador

Requisitos: [Node.js](https://nodejs.org) 20 ou mais novo.

```bash
npm install
cp .env.example .env      # no Windows: copy .env.example .env
```

Abra o `.env` e preencha:

```
DISCORD_TOKEN=cole_o_token_aqui
AVISOS_CANAL_ID=id_do_canal_dos_avisos   # opcional
STATUS_CANAL_ID=id_do_canal_de_status    # opcional
MISSOES_CANAL_ID=id_do_canal_das_missoes # opcional
CENARIOS_CANAL_ID=id_do_canal_dos_mapas  # opcional: imagens do !cenario
FICHA_CANAL_ID=id_do_canal_das_fichas    # opcional: avisos das fichas (sem ela, usam AVISOS_CANAL_ID)
BACKUP_CANAL_ID=id_do_canal_de_backup    # opcional: cópias de segurança (deixe o canal só para o Mestre)
DADOS_CANAL_ID=id_do_canal_dos_dados     # opcional: rolagens da aba Dados do site (sem ela, não são postadas)
GOOGLE_APPLICATION_CREDENTIALS=C:\Users\voce\chaves\altair-bot.json
```

A chave do Firebase é obrigatória: veja [Chave do Firebase](#chave-do-firebase-conta-de-serviço) para gerá-la.

Depois rode:

```bash
npm run dev               # modo desenvolvimento (reinicia ao salvar)
```

O console deve mostrar `Bot conectado como <nome do bot>`. Num canal do servidor, digite `!cenario NomeDoCenário`.

### Falar pelo bot

Com `AVISOS_CANAL_ID` preenchido, o que você digitar no terminal do bot (e confirmar com Enter) é enviado pelo bot nesse canal. Use:

```bash
npm run terminal          # igual ao dev, mas sem reiniciar ao salvar
```

No `npm run dev` isso não funciona: lá o Enter reinicia o bot. Com `npm start` funciona normalmente.

Para rodar a versão compilada:

```bash
npm run build
npm start
```

Outros comandos:

- `npm test` roda os testes automatizados.

## 3. Manter o bot igual ao Grimório

Duas partes do Grimório são copiadas para dentro do bot. Não edite esses arquivos à mão.

- `src/render/kit/`: as peças que desenham o mapa (formas, terrenos, marcadores e textos).
- `src/characters/kit/`: o modelo de personagem e as regras de leitura das fichas, para o bot interpretar tudo igual ao site.

Sempre que o visual do cenário ou a ficha de personagem mudar no Grimório, rode:

```bash
npm run sync-kit
```

O script espera encontrar o Grimório na pasta vizinha `../necromancer-interactive-grimoire`. Depois de rodar, confira com `npm test` e faça o commit das cópias atualizadas.

## 4. Publicar na nuvem (quando quiser)

O bot é um processo que fica sempre ligado e não precisa de porta HTTP. Qualquer serviço que rode um contêiner Docker serve, por exemplo Railway, Fly.io, Render (Background Worker) ou uma VPS.

```bash
docker build -t bot-grimorio .
docker run -d --restart unless-stopped -v bot-grimorio-dados:/app/data -v C:\caminho\altair-bot.json:/run/secrets/firebase.json:ro -e GOOGLE_APPLICATION_CREDENTIALS=/run/secrets/firebase.json -e DISCORD_TOKEN=seu_token -e AVISOS_CANAL_ID=id_do_canal bot-grimorio
```

O `-v bot-grimorio-dados:/app/data` guarda os vínculos do `!eu sou` fora do contêiner; sem ele, cada atualização do bot os apaga. Em serviços como Railway ou Fly.io, crie um volume montado em `/app/data`.

No serviço escolhido, configure `DISCORD_TOKEN` e `FIREBASE_SERVICE_ACCOUNT_JSON` (o conteúdo da chave) como variáveis de ambiente ou segredos. Nunca envie o arquivo `.env`.

### Wispbyte (atualização pelo GitHub)

A cada `git push` na `main`, o fluxo `.github/workflows/wispbyte.yml` testa, compila e publica o bot pronto na branch `wispbyte`. Não edite essa branch à mão.

1. Dê o `git push` e espere o fluxo ficar verde na aba **Actions** do GitHub.
2. Reinicie o servidor no Wispbyte. Com `AUTO_UPDATE` ligado, ele faz `git pull` dessa branch antes de iniciar.

Se os testes falharem, nada é publicado e o servidor continua na versão anterior. O `.env`, a chave do Firebase e a pasta `data` existem só no servidor: a atualização não mexe neles, e uma variável nova precisa ser acrescentada no `.env` de lá.

## Problemas comuns

| Mensagem | O que fazer |
|---|---|
| `Defina DISCORD_TOKEN no arquivo .env` | Crie o `.env` a partir do `.env.example` e cole o token. |
| `Token inválido…` | Gere um token novo em **Bot → Reset Token** e atualize o `.env`. |
| `…ative a opção "Message Content Intent"…` | Ative a intent em **Bot** no Developer Portal. |
| O bot fica online mas não responde | Confira se ele tem permissão para ver e escrever no canal. Repetir o comando no mesmo canal em menos de 3 segundos é ignorado. |
| `Avisos das fichas/missões desligados: não encontrei o canal…` | Confira o ID na variável citada na mensagem (`FICHA_CANAL_ID`, `STATUS_CANAL_ID`, `MISSOES_CANAL_ID`) e se o bot pode ver e escrever nesse canal. |
| `Não consegui ler o Grimório agora…` | O Firestore não respondeu a tempo. Tente de novo e confira a conexão e a chave do Firebase. |

## Chave do Firebase (conta de serviço)

O bot entra no Firestore com uma **conta de serviço**, que pode tudo e ignora as regras do Grimório. Sem ela, o bot não inicia.

1. No [Firebase Console](https://console.firebase.google.com/), projeto `altair-287d5`, abra **⚙️ Configurações do projeto → Contas de serviço**.
2. Com **Firebase Admin SDK** selecionado, clique em **Gerar nova chave privada** e salve o `.json` **fora da pasta do bot** (por exemplo, `C:\Users\voce\chaves\altair-bot.json`).
3. No `.env`, aponte para o arquivo: `GOOGLE_APPLICATION_CREDENTIALS=C:\Users\voce\chaves\altair-bot.json`.
   - Em hospedagens sem arquivo, cole o conteúdo inteiro do `.json` em `FIREBASE_SERVICE_ACCOUNT_JSON` (tem prioridade).
   - No Docker, monte o arquivo como somente leitura (veja o comando abaixo).

**Cuidados:** a chave dá poder total sobre o banco. Nunca faça commit dela, não cole em chats e não mostre em logs. Se vazar: Google Cloud → **IAM → Contas de serviço** → `firebase-adminsdk-…` → aba **Chaves** → apague a chave e gere outra.
