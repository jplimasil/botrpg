/**
 * Ganhos dos Status de Altair: o que cada status libera ao atingir cada marco.
 * Texto como veio da tabela oficial (dúvidas sobre as regras: falar com o Criss).
 *
 * Cada linha de `lines` vira um item da lista no cartão. Linhas que começam com
 * "◦" são subitens e as que começam com "⚠️" são avisos; nenhuma das duas ganha marcador.
 */
const MAGIC_NOTES = [
    "Continua como requisito para magias, mas não tem mais limite de 50: dá para ganhar pontos mágicos no jogo (itens, treinamentos etc.).",
    "Ainda sem ganhos por nível. Novas atualizações virão (aumento de dano, eficácia etc.).",
];
export const STATUS_BUFFS = [
    // ───────────── Requisitos ─────────────
    {
        name: "Força",
        group: "Requisitos",
        levels: [
            { level: 10, title: "Aumento Gradativo", kind: "Habilidade", lines: ["A cada 10 de força seu dano total aumenta em +1d100."] },
            { level: 25, title: "Tremor de Músculos", kind: "Vantagem", lines: ["O usuário ganha +1d4 nos seus testes de força."] },
            {
                level: 40,
                title: "Salto de poder",
                kind: "Habilidade",
                lines: ["Ao atingir esse marco nos seus Status o usuário aumenta todos seus danos em +1d1500 por 1d8 de ações diárias."],
            },
            {
                level: 50,
                title: "Músculos Divinos",
                kind: "Passiva",
                lines: [
                    "Ataques Críticos aumentam em +1d2.500 seu dano naquela ação, em caso de críticos puro o seu dano aumenta em +1d6.000",
                    "Todos seus danos ganham o aumento de +1d2500 permanente",
                ],
            },
        ],
    },
    {
        name: "Velocidade",
        group: "Requisitos",
        levels: [
            {
                level: 10,
                title: "Corrida ao Horizonte",
                kind: "Vantagem",
                lines: ["+1d50 em energia.", "Gasta 10 de energia para atacar inimigos até 6 metros de você"],
            },
            {
                level: 20,
                title: "Pela estrada eu vou",
                kind: "Passiva",
                lines: [
                    "Em viagens seu cansaço é menor dos que possuem um número inferior nesse Status, isso possibilita campanhas mais longas e evita uma extrema fadiga",
                    "+1d50 de energia",
                ],
            },
            {
                level: 30,
                title: "Diferenças",
                kind: "Vantagem",
                lines: [
                    "+1d50 de energia",
                    "(Passiva - Passos Trocados) Ao conseguir um crítico bem sucedido a sua próxima ação de defesa recebe +1d4",
                ],
            },
            {
                level: 40,
                title: "Avanço rápido",
                kind: "Vantagem",
                lines: ["Ao tirar crítico no dado você ganha a oportunidade de fazer mais uma ação de rolagem (2 vezes por dia)"],
            },
            {
                level: 50,
                title: "Deslizzz",
                kind: "Habilidade",
                lines: ["Uma vez ao dia o usuário consegue esquivar de um ataque, ANTES de rolar o dado ele deve ativar está habilidade."],
            },
        ],
    },
    {
        name: "Equilíbrio",
        group: "Requisitos",
        levels: [
            {
                level: 20,
                title: "Corpo e alma",
                kind: "Vantagem",
                lines: [
                    "Ao meditar o usuário recebe um aumento de regeneração de vida e mana, caso esteja em condições de quase morte se torna capaz de prolongar um pouco sua vida podendo ajudar até chegar em uma possível ajuda",
                ],
            },
            {
                level: 40,
                title: "Espírito Livre",
                kind: "Vantagem",
                lines: [
                    "Magias de controle ao te atingirem pela 1° vez recebem -1d4",
                    "Ao estar em templos ou locais sagrados se torna mais capacitado a poder conversar com entidades",
                ],
            },
            {
                level: 50,
                title: "Silêncio",
                kind: "Habilidade",
                lines: [
                    "Uma vez na vida você consegue conversar com a morte",
                    "Você dispara uma aura que todos aqueles presentes próximos a você caso tenha menos de 50 em equilíbrio recebem -1d4 na próxima ação",
                    "Você consegue analisar a aura de seres (Rolagem)",
                ],
            },
        ],
    },
    {
        name: "Técnica",
        group: "Requisitos",
        levels: [
            {
                level: 25,
                title: "Uso Básico",
                kind: "Vantagem",
                lines: [
                    "Suas habilidades ficam acima de algo comum, construir carroças, armas improvisadas, construções básicas em geral ganham +1d4",
                ],
            },
            { level: 35, title: "Uso Mediano", kind: "Vantagem", lines: ["Criações de porte médio ganham +1d4"] },
            { level: 40, title: "Uso avançado", kind: "Vantagem", lines: ["Toda rolagem de técnica você ganha +1d4"] },
            {
                level: 50,
                title: "Uso de Mestre",
                kind: "Vantagem",
                lines: [
                    "Suas ações de técnica recebem +1d6, suas criações ganham a possibilidade de ganhar alguma condição fora do comum como:",
                    "◦ Benção Divina",
                    "◦ Magias Únicas",
                    "◦ Entre outros",
                ],
            },
        ],
    },
    {
        name: "Técnica com arma",
        group: "Requisitos",
        levels: [
            { level: 30, title: "Lendas Únicas", kind: "Vantagem", lines: ["+3 Espaços de Habilidades", "+3 Habilidades"] },
            {
                level: 40,
                title: "Afiado como papel",
                kind: "Vantagem",
                lines: [
                    "Todas suas armas recebem +1d1500 de dano",
                    "Capaz de usar praticamente qualquer arma (Isso não ultrapassa Requisitos ou custos de uso)",
                ],
            },
            {
                level: 50,
                title: "Um mestre em armas",
                kind: "Vantagem",
                lines: ["Críticos dobram seu dano, Porém reduzem sua energia em 50% (Uma vez por dia)"],
            },
        ],
    },
    {
        name: "Técnica com magia",
        group: "Requisitos",
        levels: [
            { level: 30, title: "Magias vibrantes", kind: "Vantagem", lines: ["+3 Espaços de magia", "+1 magia de nível médio"] },
            {
                level: 40,
                title: "Execelcius",
                kind: "Vantagem",
                lines: ["Magias causam +1d1500 de dano", "-1d100 de Custo de Mana para todas suas magias", "+1000 de mana"],
            },
            {
                level: 50,
                title: "Arquipélago de magias",
                kind: "Vantagem",
                lines: ["+1 Magia de nível único", "+1 magia de nível médio", "+1 magia de nível básico"],
            },
        ],
    },
    {
        name: "Sapiência",
        group: "Requisitos",
        levels: [
            {
                level: 10,
                title: "Mente de um Gênio",
                kind: "Vantagem",
                lines: ["Ao falhar em leituras ou estudos poderá rolar o dado novamente com uma % de aprendizagem menor"],
            },
            { level: 20, title: "A frente", kind: "Passiva", lines: ["Testes de Sapiência recebem +1d4"] },
            {
                level: 30,
                title: "Estudo únicos",
                kind: "Passiva",
                lines: ["O usuário recebe +1 caso tenha falhado em um teste anterior (apenas para estudos ou leituras de grimórios)"],
            },
            {
                level: 50,
                title: "Mente de gigantes",
                kind: "Vantagem",
                lines: [
                    "Inicia novas classes já com 10%",
                    "+1500 hp",
                    "+1000 mana",
                    "Aprenda 1 idioma qualquer do início (Idiomas únicos não são capazes de serem compreendidos)",
                ],
            },
        ],
    },
    {
        name: "Raciocínio",
        group: "Requisitos",
        levels: [
            {
                level: 20,
                title: "Vozes da imaginação",
                kind: "Passiva",
                lines: ["Em caso de enigmas, pode rolar o dado uma vez para receber uma dica, mas isso diminui espólios"],
            },
            {
                level: 50,
                title: "Mentalizando a frente",
                kind: "Vantagem",
                lines: [
                    "+1 sorte diária",
                    "+1d4 em testes de raciocínio",
                    "\"Caminho limpo\" (Magia)",
                    "◦ Verifica sobre uma área possíveis armadilhas que daram vantagens as quem entender",
                ],
            },
        ],
    },
    {
        name: "Coragem",
        group: "Requisitos",
        notes: ["⚠️ Coragem só é liberado após o nível 20, e conseguir sua licença de aventureiro"],
        levels: [
            { level: 10, kind: "Passiva", lines: ["Sua 1° ação do dia de defesa e ataque recebem +1d4"] },
            {
                level: 20,
                kind: "Vantagem",
                lines: ["+1d3000 HP", "+1d2000 MP", "+1d100 energia", "+1d6 de pontos de Status"],
            },
            {
                level: 30,
                title: "Pressão de aura",
                kind: "Habilidade",
                lines: [
                    "Ao chegar com sua presença todos aqueles que não possuem força ou coragem para estar sobre a sua presença recebem:",
                    "◦ Medo",
                    "◦ -1d4",
                ],
            },
            {
                level: 40,
                kind: "Passiva",
                lines: [
                    "Ao entrar em batalha um integrante do grupo pode rolar esse dado, se criara por todos aqueles que passarem no teste a vantagem em força de vontade de +1d10",
                    "Recebe como vantagem um escudo de 500 de sobre-vida",
                ],
            },
            {
                level: 50,
                title: "Tormento",
                kind: "Habilidade",
                lines: [
                    "O usuário cria uma espiral, quem for atingido pela espiral perderá sua próxima ação e ganhará \"Tormento\"",
                    "◦ Tormento: pelas próximas 1d6 de ações o inimigo receberá -1d4 no dado",
                ],
            },
        ],
    },
    {
        name: "Carisma",
        group: "Requisitos",
        levels: [
            {
                level: 10,
                title: "Sorriso Elegante",
                lines: [
                    "É possível tentar convencer alguns vendedores a baixar o preço caso sua lábia for boa, os descontos variam de acordo com o valor que você tem nesse status, quanto mais carisma mais fácil de conseguir coisas",
                ],
            },
            { level: 20, title: "Língua afiada", lines: ["Em testes de mentira recebe +1d4"] },
            {
                level: 30,
                title: "Que acolhedor",
                lines: ["Seu carisma te torna capaz de te salvar de situações, (as vezes pagar um suborno ou coisas do tipo também ajudam)"],
            },
            {
                level: 40,
                title: "Certezas e Duvidas",
                lines: [
                    "O usuário consegue tentar se comunicar através de mímicas ou apresentações com outros seres que não falam sua língua, ele pode também tentar fazer gracejos ou atuações para tentar mudar opiniões e pensamentos de NPC",
                ],
            },
            {
                level: 50,
                title: "Chuva de Carisma",
                lines: [
                    "Ao entrar em uma masmorra é possível tentar uma vez usar a magia, ao ativar um espólio aleatório ia se iluminar para quem usar e ele conseguirá ver através de paredes ou objetos que o escondam (não supera ítens ocultos por magia)",
                    "Á chances de aumentar os espólios ou conceder novas habilidades e funções mágicas, mesmo que as chances sejam baixas",
                ],
            },
        ],
    },
    {
        name: "Precisão",
        group: "Requisitos",
        levels: [
            {
                level: 10,
                title: "Na mira",
                kind: "Passiva",
                lines: ["Ao tirar um crítico em uma batalha, ítens e armas arremessável ganham +1 no dado na próxima ação"],
            },
            {
                level: 20,
                title: "Extorsão de vantagens",
                kind: "Vantagem",
                lines: [
                    "Role um dado para fixar um inimigo, caso ele não se mova você terá +1d4 na sua próxima ação de arremesso",
                    "⚠️ Isso não consta como uma ação mas caso perca gera custos",
                    "40 energia",
                ],
            },
            {
                level: 30,
                title: "Olhos de Falcão",
                kind: "Passiva",
                lines: [
                    "Ao atingir esse Status seu personagem melhora a visão consideravelmente",
                    "Ataques surpresas mal elaborados geram suspeitas no personagem",
                ],
            },
            {
                level: 40,
                title: "Aquilo que eu preciso",
                kind: "Passiva",
                lines: [
                    "Ao acertar um golpe crítico é possível rolar mais um dado para infligir um dano físico maior no inimigo, em casos pode ocorrer até uma amputação de membro",
                ],
            },
            {
                level: 50,
                title: "Ao ponto",
                kind: "Vantagem",
                lines: [
                    "A distâncias longas é possível fazer um ataque com +1d20",
                    "Golpes críticos reiniciam sua reação",
                    "\"Contra ataque direto\"",
                    "⚠️ Após sofrer um dano do inimigo é capaz uma vez ao dia fazer essa ação e fazer um contra ataque mesmo que não seja sua ação",
                    "⚠️ Uma vez por 1d4 vezes por dia",
                    "⚠️ 150 de energia",
                ],
            },
        ],
    },
    {
        name: "Constituição Física",
        aliases: ["Constituição"],
        group: "Requisitos",
        levels: [
            {
                level: 10,
                title: "Feito de aço",
                kind: "Vantagem",
                lines: [
                    "A cada marco em constituição aumenta sua vida permanente em:",
                    "◦ 10: +100",
                    "◦ 20: +200",
                    "◦ 30: +500",
                    "◦ 40: +1000",
                    "◦ 50: +1500",
                ],
            },
            {
                level: 20,
                title: "Refração de dores",
                kind: "Habilidade",
                lines: [
                    "O usuário rola o mesmo dano recebido, o valor que cair será subtraído do dano e será ignorado, caso falhe o dano pode gerar mais ferimentos",
                    "⚠️ 1 uso diário",
                    "⚠️ 30 energia",
                ],
            },
            {
                level: 30,
                title: "Duro como Pedra",
                kind: "Vantagem",
                lines: [
                    "Sua resistência aumenta, danos de criaturas fracas podem nem surtir efeito, sua pele se torna um tanto mais regida",
                    "+500 Vida",
                ],
            },
            {
                level: 50,
                title: "Defesa contra a morte",
                kind: "Habilidade/Passiva",
                lines: [
                    "Após ficar com 100 de vida danos abaixo desse valor são ignorados",
                    "⚠️ 1d4 de vezes por dia",
                    "Aumenta as chances de sobrevier de ferimentos fatais",
                    "+2500 de vida",
                ],
            },
        ],
    },
    // ───────────── Status mágicos ─────────────
    { name: "Constituição Mágica", group: "Status mágicos", notes: MAGIC_NOTES, levels: [] },
    { name: "Molde de Magia", group: "Status mágicos", notes: MAGIC_NOTES, levels: [] },
    { name: "Consistência de Magia", group: "Status mágicos", notes: MAGIC_NOTES, levels: [] },
    // ───────────── Rolagem ─────────────
    {
        name: "Intuição",
        group: "Rolagem",
        notes: [
            "⚠️ A intuição é algo a fora do seu personagem, ela pode simplesmente não dizer nada muitas vezes, mas pode servir como uma ajuda de decisões em ALGUNS casos, a intuição não dá respostas fixas ou totalmente corretas",
        ],
        levels: [
            { level: 1, lines: ["Consegue rolar Intuição"] },
            { level: 10, title: "Mais uma chance", lines: ["É possível rolar novamente o dado de intuição"] },
            { level: 30, title: "Agora vai!", lines: ["Após 2 erros é possível rolar uma terceira vez com +1d4 como vantagem"] },
            {
                level: 40,
                title: "Isso é Desespero?",
                lines: ["Caso obtenha sucesso em uma intuição as chances de intuir algo realmente bom aumenta"],
            },
            {
                level: 50,
                title: "Sério?",
                lines: ["Ao atingir esse marco você possui +1d20 em intuição, se perder cairá um raio em você"],
            },
        ],
    },
    {
        name: "Percepção",
        group: "Rolagem",
        levels: [
            { level: 1, lines: ["Consegue rolar percepção"] },
            { level: 10, title: "Uma segunda olhada", lines: ["É possível rolar novamente o dado de percepção"] },
            {
                level: 30,
                title: "Botando o óculos para ver melhor",
                lines: ["Após 2 erros é possível rolar uma terceira vez com +1d4 como vantagem"],
            },
            {
                level: 40,
                title: "Percebendo oque Já deveria ter percebido",
                lines: ["Caso obtenha sucesso sua percepção pode descobrir coisas a mais em algumas situações"],
            },
            {
                level: 50,
                title: "Você realmente quer perceber",
                lines: ["Ao atingir esse marco você possui +1d20 em intuição, se perder cairá um meteoro em cima do grupo inteiro"],
            },
        ],
    },
    {
        name: "Força de Vontade",
        group: "Rolagem",
        notes: [
            "Após ser derrotado em batalha é possível tentar se levantar com 1 de vida novamente, porém isso pode gerar mais danos irreversíveis a seu personagem em falhas constantes",
        ],
        levels: [
            { level: 1, lines: ["Consegue rolar força de vontade"] },
            {
                level: 10,
                title: "Uma força além da vontade",
                lines: ["Após se levantar 1d50 de vida é curado a cada 10 nesse status aumenta em +100"],
            },
            { level: 30, title: "Uma vontade além da força", lines: ["Sua primeira força de vontade recebe +1d4"] },
            {
                level: 50,
                title: "Um último ato de força de vontade",
                lines: [
                    "Após usar isso você não será mais capaz de utilizar força de vontade por um longo tempo, acarratera em danos grandes",
                    "Você se levantará com metade da sua vida",
                    "Desvantagens serão removidas temporariamente",
                ],
            },
        ],
    },
    {
        name: "Furtividade",
        group: "Rolagem",
        notes: [
            "⚠️ Após entrar em furtividade seu personagem se encontra em um estado de \"invisibilidade\", você se esconderá em muros, barracas, multidões e etc e isso dificultará ou ajudar você em suas situações",
        ],
        levels: [
            { level: 1, lines: ["Você consegue rolar furtividade"] },
            { level: 10, title: "Silêncio", lines: ["O usuário recebe +1d4 na sua fuga caso esteja em furtividade"] },
            {
                level: 20,
                title: "Patas de veludo",
                lines: [
                    "Suas habilidades em furtividade aumentam, caso você estiver furtivo e for fazer um ataque em furtividade receberá +1d4",
                ],
            },
            {
                level: 30,
                title: "Nas sombras",
                lines: ["O usuário consegue puxar companheiros de porte igual ou menor para sua furtividade, assim os escondendo"],
            },
            {
                level: 50,
                title: "Vazio",
                lines: [
                    "O usuário instaura uma sala imaginária quadrada, nessa sala o usuário tá sempre em furtividade mas ao sair da sala você receberá a desvantagem de não conseguir entrar em furtividade por algumas ações",
                    "⚠️ A sala será desfeita caso o usuário receba um ataque, todos na sala são afetados",
                    "⚠️ Na sala para o inimigo te atacar ele precisará 1° te encontrar rolando 1d20",
                ],
            },
        ],
    },
];
