class PesquisaPage {
  constructor(pagina) {
    this.pagina = pagina;
  }

  async abrir() {
    await this.pagina.goto('https://blazedemo.com/');
  }

  async pesquisar(origem, destino) {
    await this.pagina.locator('[name=fromPort]').selectOption({ label: origem });
    await this.pagina.locator('[name=toPort]').selectOption({ label: destino });
    await this.pagina.getByRole('button', { name: 'Find Flights', exact: true }).click();
    await this.pagina.waitForURL('**/reserve.php');
  }
}

module.exports = PesquisaPage;
