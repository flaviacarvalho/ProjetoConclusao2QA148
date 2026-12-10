const { Before, After, Given, When, Then, setDefaultTimeout } = require('@cucumber/cucumber');
const { chromium } = require('playwright');
const PesquisaPage = require('../../pages/pesquisa.page.cjs');
const ResultadosPage = require('../../pages/resultados.page.cjs');
const CompraPage = require('../../pages/compra.page.cjs');
const ConfirmacaoPage = require('../../pages/confirmacao.page.cjs');

setDefaultTimeout(45000);

const comprador = {
  inputName: 'Pessoa Teste',
  address: 'Rua Exemplo 10',
  city: 'Cidade Teste',
  state: 'SP',
  zipCode: '01000',
  creditCardNumber: '4242424242424242',
  creditCardMonth: '12',
  creditCardYear: String(new Date().getFullYear() + 2),
  nameOnCard: 'Pessoa Teste',
};

function comparar(falhas, etapa, esperado, observado, passou = observado === esperado) {
  if (passou) {
    console.log(`  OK   ${etapa}`);
    return;
  }

  // O step pode terminar sem exceção. As falhas registradas reprovam o cenário no último step.
  const divergencia = `${etapa} | esperado: ${esperado} | observado: ${observado || '(vazio)'}`;
  console.log(`  FALHA ${divergencia}`);
  falhas.push(divergencia);
}

function emCentavos(valor) {
  const numero = valor.replace(/^\$/, '').replace(/\s+USD$/i, '');
  if (!/^\d+(\.\d{1,2})?$/.test(numero)) return null;
  return Math.round(Number(numero) * 100);
}

function compararPreco(falhas, etapa, esperado, observado) {
  const esperadoEmCentavos = emCentavos(esperado);
  const observadoEmCentavos = emCentavos(observado);
  comparar(falhas, etapa, esperado, observado, esperadoEmCentavos !== null && esperadoEmCentavos === observadoEmCentavos);
}

Before(async function () {
  this.navegador = await chromium.launch({ headless: process.env.HEADLESS !== 'false' });
  const pagina = await this.navegador.newPage();
  pagina.setDefaultTimeout(15000);
  this.pesquisa = new PesquisaPage(pagina);
  this.resultados = new ResultadosPage(pagina);
  this.compra = new CompraPage(pagina);
  this.confirmacao = new ConfirmacaoPage(pagina);
  this.falhas = [];
});

After(async function () {
  await this.navegador?.close();
});

Given('que estou na página de pesquisa de voos', async function () {
  await this.pesquisa.abrir();
});

When('pesquiso voos de {string} para {string}', async function (origem, destino) {
  this.origem = origem;
  this.destino = destino;
  console.log(`\n${origem} → ${destino}`);
  await this.pesquisa.pesquisar(origem, destino);
});

Then('a listagem exibe o trecho pesquisado', async function () {
  const titulo = await this.resultados.lerTitulo();
  comparar(this.falhas, 'Trecho na pesquisa', `Flights from ${this.origem} to ${this.destino}:`, titulo);
});

When('seleciono o primeiro voo da listagem', async function () {
  this.voo = await this.resultados.selecionarPrimeiroVoo();
});

Then('a tela de compra mantém o trecho, a companhia, o número e o preço do voo', async function () {
  const resumo = await this.compra.lerResumo();
  this.totalCompra = resumo.total;
  const trechoEsperado = `Your flight from ${this.origem} to ${this.destino} has been reserved.`;
  comparar(this.falhas, 'Trecho na compra', trechoEsperado, resumo.titulo);
  comparar(this.falhas, 'Companhia na compra', this.voo.companhia, resumo.companhia);
  comparar(this.falhas, 'Número do voo na compra', this.voo.numero, resumo.numero);
  compararPreco(this.falhas, 'Preço do voo antes das taxas', this.voo.preco, resumo.preco);
});

When('envio a compra com dados fictícios', async function () {
  await this.compra.comprar(comprador);
});

Then('a confirmação exibe uma mensagem, um ID, o total e os dados do cartão esperados', async function () {
  const titulo = await this.confirmacao.lerTitulo();
  const dados = await this.confirmacao.lerDados();
  comparar(this.falhas, 'Mensagem de confirmação', 'Thank you for your purchase today!', titulo);
  comparar(this.falhas, 'Identificador da compra', 'preenchido', dados.Id, Boolean(dados.Id));
  console.log(`  OBS  Status da compra: ${dados.Status || '(vazio)'}. Regra de negócio a esclarecer.`);
  compararPreco(this.falhas, 'Total da compra na confirmação', this.totalCompra, dados.Amount ?? '');

  const finalCartao = comprador.creditCardNumber.slice(-4);
  const cartaoConfirmado = (dados['Card Number'] ?? '').replace(/[\s-]/g, '');
  const cartaoMascarado = /^[x*•]+\d{4}$/i.test(cartaoConfirmado);
  const finalConfirmado = cartaoMascarado ? cartaoConfirmado.slice(-4) : '(máscara ausente ou inválida)';
  comparar(this.falhas, 'Cartão mascarado com o final informado', finalCartao, finalConfirmado);

  const validade = (dados.Expiration ?? '').replace(/\s/g, '');
  comparar(this.falhas, 'Validade do cartão na confirmação', `${comprador.creditCardMonth}/${comprador.creditCardYear}`, validade);

  if (this.falhas.length) {
    throw new Error(this.falhas.join('\n'));
  }
});
