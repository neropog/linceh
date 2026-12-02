// O catálogo continua completo quando o JavaScript está desativado.
const palco = document.querySelector(".servicos-grid");
if (palco) {
  const cenas = [...palco.querySelectorAll("article")];
  const menu = document.createElement("nav");
  menu.className = "palco-nav";
  menu.setAttribute("aria-label", "Apresentação dos serviços");
  const botoes = cenas.map((cena, i) => {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.textContent = cena.querySelector("h3").textContent;
    cena.id = "cena-" + i;
    botao.setAttribute("aria-controls", cena.id);
    botao.addEventListener("click", () => selecionar(i));
    menu.append(botao);
    return botao;
  });
  function selecionar(indice) {
    cenas.forEach((cena, i) => {
      cena.hidden = i !== indice;
      botoes[i].setAttribute("aria-pressed", String(i === indice));
    });
  }
  menu.addEventListener("keydown", evento => {
    const passo = { ArrowLeft: -1, ArrowRight: 1 }[evento.key];
    if (!passo) return;
    evento.preventDefault();
    const indice = (botoes.indexOf(document.activeElement) + passo + cenas.length) % cenas.length;
    selecionar(indice);
    botoes[indice].focus();
  });
  palco.before(menu);
  palco.classList.add("apresentacao");
  selecionar(0);
}

const origemPortal = location.hostname === "linceh.onrender.com"
  ? "https://linceh-portal.onrender.com/"
  : location.protocol === "file:" ? "http://127.0.0.1:43829/" : "";
const enderecoPortal = origemPortal + "portal.php";
const acesso = document.querySelector("[data-portal]");
if (acesso) aparencia.prepararLink(acesso, enderecoPortal);

const abrirChat = document.createElement("button");
abrirChat.type = "button";
abrirChat.className = "chat-abrir";
abrirChat.textContent = "Assistente";
const chat = document.createElement("dialog");
chat.className = "chat-caixa";
chat.setAttribute("aria-labelledby","titulo-chat");
chat.innerHTML = `<header><div><small>Atendimento virtual</small><h2 id="titulo-chat">Assistente Linche</h2></div><button type="button" aria-label="Fechar conversa">×</button></header>
<div class="chat-log" role="log" aria-live="polite"><p>Olá! Como posso ajudar hoje? Escolha um assunto ou escreva sua pergunta.</p></div>
<div class="sugestoes" aria-label="Perguntas sugeridas"><button type="button">Abrir um chamado</button><button type="button">Consultar meu plano</button><button type="button">Ver monitoramento</button><button type="button">Últimas notícias</button></div>
<form><label for="pergunta-chat">Sua pergunta</label><div class="chat-compor"><input id="pergunta-chat" required maxlength="400" autocomplete="off" placeholder="Ex.: como recupero um arquivo?"><button aria-label="Enviar pergunta">Enviar</button></div></form>`;
document.body.append(abrirChat,chat);
const formularioChat = chat.querySelector("form");
const entradaChat = formularioChat.querySelector("input");
const sugestoes = chat.querySelectorAll(".sugestoes button");
const log = chat.querySelector(".chat-log");

abrirChat.addEventListener("click", () => {
  chat.showModal();
  sugestoes[0].focus();
});
chat.querySelector("header button").addEventListener("click", () => chat.close());
chat.addEventListener("close", () => abrirChat.focus());
for (const botao of sugestoes) {
  botao.addEventListener("click", () => {
    entradaChat.value = botao.textContent;
    formularioChat.requestSubmit();
  });
}
const assuntos = [
  [/backup|recuper|copia|nuvem/, "Para planejar um backup, identifique os arquivos importantes e quando foram copiados pela última vez. Para pedir ajuda com restauração, abra um chamado.", "assistencia"],
  [/rede|wifi|wi-fi|internet|conex/, "A conexão falhou em um equipamento ou em vários? Informe isso e o horário da falha no chamado.", "assistencia"],
  [/monitor|status|banco|servidor/, "Monitoramento exibe a disponibilidade do portal e o tempo de resposta de uma consulta ao banco local. Use Atualizar leitura para medir novamente.", "monitoramento"],
  [/plano|preco|valor|contrat/, "Na área de planos você pode comparar três perfis e salvar sua seleção demonstrativa. Para uma proposta comercial, use o contato da Linche.", "planos"],
  [/erro|bug|falha/, "Registre a tela afetada, o horário e a mensagem exibida. Pelo relatório de erros você também pode consultar e encerrar registros.", "erros"],
  [/noticia|seguranca|protec|ataque/, "O painel reúne publicações técnicas com data, fonte e sua relação com os serviços de TI.", "noticias"],
  [/senha|login|cadastro|registr/, "Abra a área do cliente e escolha Criar minha conta. Depois, use o e-mail e a senha do cadastro para entrar.", "monitoramento"],
  [/chamado|suporte|ajuda|atendimento|assistencia|humano/, "Abra Assistência, descreva o problema e salve o chamado. Ele fica no histórico local da conta. Para falar com a empresa, use o contato da landing page.", "assistencia"]
];
const rotulosAbas = {
  assistencia: "Ir para assistência",
  planos: "Ver meus planos",
  erros: "Ver relatório de erros",
  monitoramento: "Acessar painel",
  noticias: "Ler notícias"
};
const guiaIBM = "https://www.ibm.com/br-pt/think/topics/it-management";
let resultados = [];
let posicaoNoticia = 0;
let conversandoSobreNoticias = false;
let buscando = false;

function normalizar(texto) {
  return texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function anexarLink(bloco, url, titulo, linkDoPortal = false) {
  const link = document.createElement("a");
  if (linkDoPortal) aparencia.prepararLink(link, url);
  else link.href = url;
  link.textContent = titulo;
  bloco.append(link);
}

function mostrarNoticia(bloco) {
  const materia = resultados[posicaoNoticia];
  bloco.textContent = materia.titulo + " · " + materia.data + ". " + materia.contexto;
  anexarLink(bloco, materia.url, "Ler em " + materia.fonte);
  if (posicaoNoticia + 1 < resultados.length) bloco.append("Para continuar, peça a próxima notícia.");
}

async function buscarNoticias(pergunta) {
  const resposta = await fetch(origemPortal + "noticias-api.php", {signal: AbortSignal.timeout(15000)});
  if (!resposta.ok) throw new Error("Edição indisponível");
  const edicao = await resposta.json();
  const grupos = [
    [/backup|recuper|armazen|nuvem/, "nuvem"],
    [/segur|ataque|ameaca|protec|monitor/, "seguranca"],
    [/rede|microsoft 365|colabora/, "redes"],
    [/gestao|suporte|infraestrutura/, "gestao"]
  ];
  const temas = grupos.filter(([regra]) => regra.test(pergunta)).map(([, tema]) => tema);
  const termos = pergunta.split(/[^a-z0-9]+/).filter(t => t.length >= 3 &&
    !/^(quais|qual|sao|sobre|ultimas?|noticias?|novidades?|recentes?|mais|uma|tem|das|dos|para|busque|buscar|quero|ver|por|favor|mostre|materias?|hoje|que|aconteceu|mundo|tech|tecnologia|agora|equipe|pode|traga|alguma)$/.test(t));
  const linhas = edicao.materias.map(materia => {
    const area = normalizar(materia.area);
    const texto = normalizar([materia.titulo,materia.area,materia.fonte,materia.contexto].join(" "));
    const pontos = termos.filter(t => texto.includes(t)).length + 3 * temas.filter(t => area.includes(t)).length;
    const dataOrdenavel = materia.data.split("/").reverse().join("");
    return {materia, pontos, dataOrdenavel};
  });
  return linhas.filter(linha => !termos.length || linha.pontos > 0)
    .sort((a, b) => b.pontos - a.pontos || b.dataOrdenavel.localeCompare(a.dataOrdenavel))
    .map(linha => linha.materia);
}

formularioChat.addEventListener("submit", async evento => {
  evento.preventDefault();
  const pergunta = entradaChat.value.trim();
  if (!pergunta || buscando) return;
  const msg = document.createElement("p");
  msg.textContent = "Você · " + pergunta;
  msg.className = "mensagem-cliente";
  const resposta = document.createElement("p");
  const normal = normalizar(pergunta);
  log.append(msg, resposta);
  entradaChat.value = "";
  const proxima = conversandoSobreNoticias && /^(outra|mais|proxim[ao]|seguinte)\b/.test(normal);
  const detalhes = conversandoSobreNoticias && /^(fonte|qual a fonte|resum|explique|detalh|por que)/.test(normal);
  const novaBusca = /noticia|novidade|manchete|materia|o que aconteceu/.test(normal) ||
    (conversandoSobreNoticias && /^(e |sobre )/.test(normal));
  if (proxima || detalhes) {
    if (proxima && posicaoNoticia + 1 >= resultados.length) {
      resposta.textContent = "Você chegou ao fim dos resultados. Quer buscar notícias de outro assunto?";
    } else if (detalhes) {
      const materia = resultados[posicaoNoticia];
      resposta.textContent = /fonte/.test(normal)
        ? "A publicação é de " + materia.fonte + ", em " + materia.data + "."
        : (materia.tipo ? "Prévia da publicação: " : "Relação com " + materia.area + ": ") + materia.contexto;
      anexarLink(resposta, materia.url, "Consultar a publicação original");
    } else {
      posicaoNoticia++;
      mostrarNoticia(resposta);
    }
  } else if (novaBusca) {
    buscando = true;
    resposta.textContent = "Consultando a edição de notícias…";
    log.scrollTop = log.scrollHeight;
    try {
      resultados = await buscarNoticias(normal);
      posicaoNoticia = 0;
      conversandoSobreNoticias = resultados.length > 0;
      if (resultados.length) mostrarNoticia(resposta);
      else resposta.textContent = "Nenhuma matéria nesta edição corresponde à busca. Experimente notícias de backup, segurança, redes ou gestão.";
    } catch {
      conversandoSobreNoticias = false;
      resposta.textContent = "Não consegui consultar a edição. Abra o portal local pelo XAMPP e tente novamente.";
    } finally { buscando = false; }
  } else if (/gestao de ti|gerenciamento de ti|infraestrutura de ti/.test(normal)) {
    conversandoSobreNoticias = false;
    resposta.textContent = "Gestão de TI reúne decisões sobre equipamentos, sistemas, redes e suporte. Por exemplo, ao instalar um novo servidor, a equipe também planeja os acessos, acompanha o desempenho e define como recuperar os dados se houver uma falha.";
    anexarLink(resposta, guiaIBM, "Consultar o guia de gerenciamento de TI da IBM");
  } else {
    conversandoSobreNoticias = false;
    const item = assuntos.find(([padrao]) => padrao.test(normal));
    if (item) {
      const [, texto, aba] = item;
      resposta.textContent = texto + " ";
      anexarLink(resposta, enderecoPortal + "?aba=" + aba, rotulosAbas[aba], true);
    } else {
      resposta.textContent = "Minha base local cobre os serviços da Linche. Você pode perguntar, por exemplo, como abrir um chamado ou consultar o monitoramento.";
    }
  }
  log.scrollTop = log.scrollHeight;
  if (chat.open && chat.contains(document.activeElement)) entradaChat.focus();
});
