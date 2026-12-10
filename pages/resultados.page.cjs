class ResultadosPage {
  constructor(pagina) {
    this.pagina = pagina;
  }

  async lerTitulo() {
    return (await this.pagina.locator('h3').innerText()).trim();
  }

  async selecionarPrimeiroVoo() {
    const primeiroVoo = this.pagina.locator('table tbody tr').first();
    const botao = primeiroVoo.getByRole('button', { name: 'Choose This Flight', exact: true });
    await botao.waitFor();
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

    await botao.click();
    await this.pagina.waitForURL('**/purchase.php');
    return { numero, companhia, preco };
  }
}

module.exports = ResultadosPage;
