// O ÚNICO arquivo que você precisa editar para lançar o site.
// Campo vazio ("") = o site mostra "em breve" no lugar, sem link quebrado.
window.ODIN = {
  versao: "2.0.0",
  download: "",   // link do instalador (vai ser o da página de Releases do GitHub)
  github: "",     // https://github.com/usuario/odin

  // Este site é público: todo mundo vê a chave. Use uma chave ALEATÓRIA, criada no app do banco.
  // Não use CPF, telefone nem e-mail pessoal. O banco ainda mostra o seu nome a quem for pagar.
  pix: {
    chave: "",
    nome: "",     // como está na conta, até 25 letras
    cidade: "",   // até 15 letras
  },
  valores: [5, 10, 25, 50],

  // Outras formas de apoio. Exemplo: { nome: "PayPal", link: "https://..." }
  outros: [],
};
