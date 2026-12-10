# Projeto de Conclusão 2 — Automação Web

**Aluna:** Flavia Pereira de Carvalho  
**Curso:** Formação em Teste de Software, Iterasys — Turma 148

## Objetivo

Automatizar uma compra de passagem no [BlazeDemo](https://blazedemo.com/) e verificar se os dados se mantêm da pesquisa à confirmação. As duas versões executam a mesma transação com dados fictícios nos trechos Paris → Buenos Aires e Boston → Dublin.

## Ferramentas e estrutura

JavaScript, Node.js 24, npm, Playwright com Chromium e Cucumber.js com Gherkin em português.

| Item | Arquivos |
|---|---|
| **2.1 — Script simples** | [`scripts/compra.cjs`](scripts/compra.cjs) |
| **2.2 — Feature e Steps** | [`features/compra-de-voo.feature`](features/compra-de-voo.feature) e [`features/steps/compra.steps.cjs`](features/steps/compra.steps.cjs) |
| **2.3 — Page Objects** | [`pages/`](pages/), com as páginas de pesquisa, resultados, compra e confirmação usadas pelos Steps |

## Instalação

Na pasta do projeto, com Node.js e npm disponíveis:

```sh
npm ci
npx playwright install chromium
```

Se o Chromium compatível com a versão do Playwright já estiver disponível, basta instalar as dependências com `npm ci`.

## Execução

Os comandos com `HEADLESS=false` usam a sintaxe de terminal do macOS e do Linux.

```sh
npm test                         # Item 2.1, headless
npm run test:bdd                 # Itens 2.2 e 2.3, headless
HEADLESS=false npm test          # Item 2.1, navegador visível
HEADLESS=false npm run test:bdd  # Itens 2.2 e 2.3, navegador visível
```

## Resultados

As duas versões chegaram à confirmação para os dois trechos. Cada trecho teve **3 verificações aprovadas, 7 reprovadas e 1 observação** em cada versão.

| Verificação | Esperado | Observado |
|---|---|---|
| Trecho, companhia, número e preço antes das taxas | Trecho pesquisado, Virgin America, voo 43, US$ 472,56 | TLV → SFO, United, voo UA954, US$ 400,00 |
| Total da compra | US$ 914,76, exibidos antes do envio | US$ 555,00 na confirmação |
| Cartão mascarado e validade | Final 4242 e 12/2028 | Final 1111 e 11/2018 |

O trecho na listagem, a mensagem de confirmação e o ID da compra passaram. `PendingCapture` foi registrado como observação a esclarecer, pois a regra de negócio dos status válidos precisa ser confirmada. O código de saída `1` sinaliza as divergências encontradas ao longo da compra.

## Vídeo demonstrativo

[Assistir à execução das duas versões no GitHub Pages](https://flaviacarvalho.github.io/ProjetoConclusao2QA148/evidencias/demonstracao.webm)
