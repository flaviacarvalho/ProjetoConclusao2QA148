class CompraPage {
  constructor(pagina) {
    this.pagina = pagina;
  }

  async lerResumo() {
    const titulo = (await this.pagina.locator('h2').innerText()).trim();
    const resumo = await this.pagina.locator('p').allTextContents();
    function valorDoResumo(rotulo) {
      const linha = resumo.find(texto => texto.startsWith(rotulo));
      if (!linha) return '';
      return linha.slice(rotulo.length).trim();
    }

    return {
      titulo,
      companhia: valorDoResumo('Airline:'),
      numero: valorDoResumo('Flight Number:'),
      preco: valorDoResumo('Price:'),
      total: valorDoResumo('Total Cost:'),
    };
  }

  async comprar(dados) {
    for (const [campo, valor] of Object.entries(dados)) {
      await this.pagina.locator(`#${campo}`).fill(valor);
    }
    await this.pagina.locator('#cardType').selectOption({ label: 'Visa' });
    await this.pagina.getByRole('button', { name: 'Purchase Flight', exact: true }).click();
    await this.pagina.waitForURL('**/confirmation.php');
  }
}

module.exports = CompraPage;
