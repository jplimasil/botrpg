# Bot do Grimório

Bot de Discord que conversa com o **Grimório** (projeto Firebase `altair-287d5`).

## O que ele faz

| Comando | Resposta |
|---|---|
| `!personagens` | Lista todos os personagens do Grimório, com raça, classe e nível. |
| `!personagem <nome>` | Ficha completa em cartão: recursos (vida, mana, energia, cosmos, popularidade), moedas, perfil, habilidades, passivas, slots, buffs, debuffs, vantagens, desvantagens e conquistas. As Notas nunca aparecem. |
| `!status <nome>` | Recursos e todos os atributos (Requisitos e Rolagem), com o total de pontos de cada grupo. |
| `!inventario <nome>` | Equipamentos por slot, mochila (com quantidade e capacidade) e moedas. |
| `!magias <nome>` | Magias conhecidas, por categoria (Ataque, Defesa, Cura, Passiva), com efeito, custo e descrição. |
| `!dano <nome> <valor>` | Tira vida do personagem no Grimório (nunca abaixo de 0). O valor pode ser número (`120`) ou dados (`2d6+3`, `1d8+1d6+2`). |
| `!cura <nome> <valor>` | Devolve vida ao personagem (nunca acima do máximo), com número ou dados. |
| `!cenario <nome>` | Imagem PNG do cenário tático exatamente como ele está agora no Grimório, com a coordenada de cada célula. |
| `!ajuda` | Mostra todos os comandos com exemplo. Também funciona como `!comandos` e `!help`. |

Os cartões de personagem levam o retrato como miniatura. Listas muito grandes continuam em outros campos e cartões, sem cortar nada.

A busca pelo nome é flexível: ignora maiúsculas e acentos e aceita parte do nome (`!personagem precc` encontra “Preccis”, `!cenario cripta` encontra “A Cripta Esquecida”).

- Se vários nomes combinarem, o bot lista as opções.
- Se nenhum combinar, ele sugere os mais parecidos.

### Dano e cura

- **O que muda no Grimório:** só a vida (`hp`) do personagem, gravada numa transação. Dois golpes ao mesmo tempo não se perdem.
- **No site:** com a ficha aberta, a barra de vida se atualiza sozinha em menos de um segundo, sem recarregar. Isso vale a partir da versão do Grimório com a "ficha em tempo real". Se você estiver editando outra coisa na ficha, a sua edição e a vida nova ficam juntas.
- **Quem pode usar:** qualquer pessoa que veja o canal. Cada resposta mostra quem aplicou o dano ou a cura.
- **Sem espera entre usos:** golpes seguidos no mesmo canal não são ignorados.

O resto do bot só **lê** o Firestore.

> **Atenção:** o bot grava usando as regras abertas do Firestore, que valem até **22/11/2026**. Quando o Grimório ganhar login e as regras forem fechadas, o bot vai precisar de uma credencial própria (conta de serviço do Firebase) para continuar aplicando dano e cura.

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
```

Depois rode:

```bash
npm run dev               # modo desenvolvimento (reinicia ao salvar)
```

O console deve mostrar `Bot conectado como <nome do bot>`. Num canal do servidor, digite `!cenario NomeDoCenário`.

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
docker run -d --restart unless-stopped -e DISCORD_TOKEN=seu_token bot-grimorio
```

No serviço escolhido, configure `DISCORD_TOKEN` como variável de ambiente ou segredo. Nunca envie o arquivo `.env`.

## Problemas comuns

| Mensagem | O que fazer |
|---|---|
| `Defina DISCORD_TOKEN no arquivo .env` | Crie o `.env` a partir do `.env.example` e cole o token. |
| `Token inválido…` | Gere um token novo em **Bot → Reset Token** e atualize o `.env`. |
| `…ative a opção "Message Content Intent"…` | Ative a intent em **Bot** no Developer Portal. |
| O bot fica online mas não responde | Confira se ele tem permissão para ver e escrever no canal. Repetir o comando no mesmo canal em menos de 3 segundos é ignorado. |
| `Não consegui ler o Grimório agora…` | O Firestore não respondeu a tempo. Tente de novo e confira se as regras do Firestore permitem leitura. |
