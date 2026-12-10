# language: pt
Funcionalidade: Compra de passagem no BlazeDemo

  Esquema do Cenário: Manter os dados da compra de <origem> para <destino>
    Dado que estou na página de pesquisa de voos
    Quando pesquiso voos de "<origem>" para "<destino>"
    Então a listagem exibe o trecho pesquisado
    Quando seleciono o primeiro voo da listagem
    Então a tela de compra mantém o trecho, a companhia, o número e o preço do voo
    Quando envio a compra com dados fictícios
    Então a confirmação exibe uma mensagem, um ID, o total e os dados do cartão esperados

    Exemplos:
      | origem | destino      |
      | Paris  | Buenos Aires |
      | Boston | Dublin       |
