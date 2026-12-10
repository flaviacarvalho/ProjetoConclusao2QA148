const { chromium } = require('playwright');

const site = 'https://blazedemo.com/';
const trechos = [
  { origem: 'Paris', destino: 'Buenos Aires' },
  { origem: 'Boston', destino: 'Dublin' },
];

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

function comparar(etapa, esperado, observado, passou = observado === esperado) {
  if (passou) {
    console.log(`  OK   ${etapa}`);
    return;
  }

  console.log(`  FALHA ${etapa} | esperado: ${esperado} | observado: ${observado || '(vazio)'}`);
  process.exitCode = 1;
}

function emCentavos(valor) {
  const numero = valor.replace(/^\$/, '').replace(/\s+USD$/i, '');
  if (!/^\d+(\.\d{1,2})?$/.test(numero)) return null;
  return Math.round(Number(numero) * 100);
}

function compararPreco(etapa, esperado, observado) {
  const esperadoEmCentavos = emCentavos(esperado);
  const observadoEmCentavos = emCentavos(observado);
  comparar(etapa, esperado, observado, esperadoEmCentavos !== null && esperadoEmCentavos === observadoEmCentavos);
}

async function testarCompra(pagina, { origem, destino }) {
  console.log(`\n${origem} → ${destino}`);
  await pagina.goto(site);
  await pagina.locator('[name=fromPort]').selectOption({ label: origem });
  await pagina.locator('[name=toPort]').selectOption({ label: destino });
  await pagina.getByRole('button', { name: 'Find Flights', exact: true }).click();
  await pagina.waitForURL('**/reserve.php');

  const tituloBusca = (await pagina.locator('h3').innerText()).trim();
  comparar('Trecho na pesquisa', `Flights from ${origem} to ${destino}:`, tituloBusca);

  // Ler os dados da mesma linha em que o botão de selecionar será acionado.
  const primeiroVoo = pagina.locator('table tbody tr').first();
  const escolherVoo = primeiroVoo.getByRole('button', { name: 'Choose This Flight', exact: true });
  await escolherVoo.waitFor();
  const colunas = await primeiroVoo.locator('td').allTextContents();
  if (colunas.length < 6) {
    throw new Error('A primeira linha da listagem não tem as colunas esperadas.');
  }
  const numero = colunas[1].trim();
  const companhia = colunas[2].trim();
  const preco = colunas[5].trim();
  if (!numero || !companhia || !preco) {
    throw new Error('A primeira linha da listagem não contém número, companhia e preço.');
  }
  await escolherVoo.click();
  await pagina.waitForURL('**/purchase.php');

  const tituloCompra = (await pagina.locator('h2').innerText()).trim();
  const resumo = await pagina.locator('p').allTextContents();
  function valorDoResumo(rotulo) {
    const linha = resumo.find(texto => texto.startsWith(rotulo));
    if (!linha) return '';
    return linha.slice(rotulo.length).trim();
  }

  comparar('Trecho na compra', `Your flight from ${origem} to ${destino} has been reserved.`, tituloCompra);
  comparar('Companhia na compra', companhia, valorDoResumo('Airline:'));
  comparar('Número do voo na compra', numero, valorDoResumo('Flight Number:'));
  compararPreco('Preço do voo antes das taxas', preco, valorDoResumo('Price:'));
  const totalCompra = valorDoResumo('Total Cost:');

  for (const [campo, valor] of Object.entries(comprador)) {
    await pagina.locator(`#${campo}`).fill(valor);
  }
  await pagina.locator('#cardType').selectOption({ label: 'Visa' });
  await pagina.getByRole('button', { name: 'Purchase Flight', exact: true }).click();
  await pagina.waitForURL('**/confirmation.php');

  const tituloConfirmacao = (await pagina.locator('h1').innerText()).trim();
  comparar('Mensagem de confirmação', 'Thank you for your purchase today!', tituloConfirmacao);

  const confirmacao = {};
  for (const linha of await pagina.locator('table tr').all()) {
    const colunas = await linha.locator('td').allTextContents();
    if (colunas.length < 2) continue;
    const rotulo = colunas[0].trim();
    if (rotulo) confirmacao[rotulo] = colunas[1].trim();
  }

  comparar('Identificador da compra', 'preenchido', confirmacao.Id, Boolean(confirmacao.Id));
  console.log(`  OBS  Status da compra: ${confirmacao.Status || '(vazio)'}. Regra de negócio a esclarecer.`);
  compararPreco('Total da compra na confirmação', totalCompra, confirmacao.Amount ?? '');

  const finalCartao = comprador.creditCardNumber.slice(-4);
  const cartaoConfirmado = (confirmacao['Card Number'] ?? '').replace(/[\s-]/g, '');
  const cartaoMascarado = /^[x*•]+\d{4}$/i.test(cartaoConfirmado);
  const finalConfirmado = cartaoMascarado ? cartaoConfirmado.slice(-4) : '(máscara ausente ou inválida)';
  comparar('Cartão mascarado com o final informado', finalCartao, finalConfirmado);

  const validade = (confirmacao.Expiration ?? '').replace(/\s/g, '');
  comparar('Validade do cartão na confirmação', `${comprador.creditCardMonth}/${comprador.creditCardYear}`, validade);
}

async function executar() {
  const navegador = await chromium.launch({ headless: process.env.HEADLESS !== 'false' });
  try {
    for (const trecho of trechos) {
      const pagina = await navegador.newPage();
      pagina.setDefaultTimeout(15000);
      try {
        await testarCompra(pagina, trecho);
      } catch (erro) {
        console.error(`  ERRO na transação: ${erro.message}`);
        process.exitCode = 1;
      } finally {
        await pagina.close();
      }
    }
  } finally {
    await navegador.close();
  }
}

executar().catch(erro => {
  console.error(erro.message);
  process.exitCode = 1;
});
