class ConfirmacaoPage {
  constructor(pagina) {
    this.pagina = pagina;
  }

  async lerTitulo() {
    return (await this.pagina.locator('h1').innerText()).trim();
  }

  async lerDados() {
    const dados = {};
    for (const linha of await this.pagina.locator('table tr').all()) {
      const colunas = await linha.locator('td').allTextContents();
      if (colunas.length < 2) continue;
      const rotulo = colunas[0].trim();
      if (rotulo) dados[rotulo] = colunas[1].trim();
    }
    return dados;
  }
}

module.exports = ConfirmacaoPage;
