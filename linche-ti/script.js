"use strict";


const aparencia = (() => {
  const raiz = document.documentElement;
  const temaSistema = matchMedia("(prefers-color-scheme: dark)");
  const chaveTema = "linche-ti.tema";
  const chaveAcessibilidade = "linche-ti.acessibilidade";
  const hosts = ["linceh.onrender.com", "linceh-portal.onrender.com"];
  const parametro = "aparencia";

  function ler(chave) {
    try { return localStorage.getItem(chave); } catch { return null; }
  }

  function salvar(chave, valor) {
    try { localStorage.setItem(chave, valor); } catch {}
  }

  function carregarAcessibilidade() {
    try { return JSON.parse(ler(chaveAcessibilidade)); } catch { return null; }
  }

  function carregarTema() {
    const salvo = ler(chaveTema);
    return salvo === "claro" || salvo === "escuro" ? salvo : null;
  }

  let tema = carregarTema();
  let preferencias = carregarAcessibilidade();

  function atualizar() {
    if (tema === "claro" || tema === "escuro") raiz.dataset.tema = tema;
    else delete raiz.dataset.tema;
    raiz.classList.toggle("alto-contraste", preferencias?.contraste === true);
    raiz.classList.toggle("monocromatico", preferencias?.cinza === true);
    const tamanho = preferencias?.tamanho;
    raiz.style.fontSize = ["125", "150"].includes(tamanho) ? tamanho + "%" : "";

    const botao = document.querySelector("#alternar-tema");
    if (botao) {
      botao.setAttribute("aria-pressed", String(modoEscuro()));
      botao.hidden = false;
    }
    document.querySelectorAll("[data-aparencia-destino]").forEach(link => {
      link.href = enderecoComPreferencias(link.dataset.aparenciaDestino);
    });
    window.dispatchEvent(new Event("aparenciaalterada"));
  }

  function modoEscuro() {
    return raiz.dataset.tema ? raiz.dataset.tema === "escuro" : temaSistema.matches;
  }

  function enderecoComPreferencias(destino) {
    const url = new URL(destino, location.href);
    if (location.protocol !== "https:" || url.protocol !== "https:"
      || !hosts.includes(location.host) || !hosts.includes(url.host) || url.origin === location.origin) {
      return destino;
    }
    if (tema || preferencias) {
      const opcoes = preferencias
        ? [preferencias.contraste === true ? 1 : 0, preferencias.cinza === true ? 1 : 0, preferencias.tamanho || "100"].join(".")
        : "-";
      url.searchParams.set(parametro, (tema || "-") + "." + opcoes);
    }
    return url.href;
  }

  const pagina = new URL(location.href);
  if (pagina.protocol === "https:" && hosts.includes(pagina.host) && pagina.searchParams.has(parametro)) {
    const escolha = /^(claro|escuro|-)(?:\.([01])\.([01])\.(100|125|150)|\.-)$/.exec(pagina.searchParams.get(parametro));
    if (escolha) {
      if (escolha[1] !== "-") {
        tema = escolha[1];
        salvar(chaveTema, tema);
      }
      if (escolha[2]) {
        preferencias = { contraste: escolha[2] === "1", cinza: escolha[3] === "1", tamanho: escolha[4] };
        salvar(chaveAcessibilidade, JSON.stringify(preferencias));
      }
    }
    pagina.searchParams.delete(parametro);
    try { history.replaceState(history.state, "", pagina.href); } catch {}
  }

  function prepararLink(link, destino) {
    link.dataset.aparenciaDestino = destino;
    link.href = enderecoComPreferencias(destino);
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (location.host === "linceh-portal.onrender.com") {
      document.querySelectorAll("[data-site-publico]").forEach(link => {
        prepararLink(link, "https://linceh.onrender.com/linche-ti/");
      });
    }
    document.querySelector("#alternar-tema")?.addEventListener("click", () => {
      tema = modoEscuro() ? "claro" : "escuro";
      salvar(chaveTema, tema);
      atualizar();
    });
    atualizar();
  });
  temaSistema.addEventListener("change", atualizar);
  window.addEventListener("storage", evento => {
    if (evento.key === chaveTema) tema = carregarTema();
    else if (evento.key === chaveAcessibilidade) preferencias = carregarAcessibilidade();
    else return;
    atualizar();
  });
  atualizar();

  return {
    prepararLink,
    lerAcessibilidade: () => preferencias || {},
    salvarAcessibilidade(novasPreferencias) {
      preferencias = novasPreferencias;
      salvar(chaveAcessibilidade, JSON.stringify(preferencias));
      atualizar();
    }
  };
})();

const origemPortal = location.hostname === "linceh.onrender.com"
  ? "https://linceh-portal.onrender.com/"
  : location.protocol === "file:" ? "http://127.0.0.1:43829/" : "";

function iniciarEntradas() {
  if ("IntersectionObserver" in window) {
    const observador = new IntersectionObserver((entradas) => {
      for (const entrada of entradas) {
        if (!entrada.isIntersecting) continue;
        entrada.target.classList.add("entrou-na-tela");
        observador.unobserve(entrada.target);
      }
    }, { threshold: 0.14 });

    for (const bloco of document.querySelectorAll(".sobre-foto, .sobre-texto, .secao-topo, .card-espaco, .galeria-item")) {
      observador.observe(bloco);
    }
  }
}

function iniciarCarrossel() {
  const slides = Array.from(document.querySelectorAll(".slide"));
  const controlesSlide = document.querySelector(".controles-slide");
  const posicaoSlide = document.querySelector("#posicao-slide");
  let slideAtual = 0;
  const movimentoReduzido = matchMedia("(prefers-reduced-motion: reduce)");
  let transicaoSlide;

  function concluirTroca() {
    if (transicaoSlide) {
      transicaoSlide.onfinish = null;
      transicaoSlide.cancel();
      transicaoSlide = null;
    }
    slides.forEach((slide, indice) => {
      slide.hidden = indice !== slideAtual;
      slide.removeAttribute("aria-hidden");
      slide.style.removeProperty("z-index");
    });
  }
  controlesSlide.hidden = false;
  function trocarSlide(direcao) {
    concluirTroca();
    const anterior = slides[slideAtual];
    slideAtual = (slideAtual + direcao + slides.length) % slides.length;
    const proximo = slides[slideAtual];
    proximo.hidden = false;
    posicaoSlide.textContent = `${slideAtual + 1} / ${slides.length}`;
    if (movimentoReduzido.matches || !proximo.animate) {
      concluirTroca();
      return;
    }
    anterior.setAttribute("aria-hidden", "true");
    proximo.style.zIndex = "1";
    const inicio = direcao > 0 ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)";
    transicaoSlide = proximo.animate([
      { clipPath: inicio, transform: "scale(1.035)" },
      { clipPath: "inset(0)", transform: "scale(1)" }
    ], { duration: 520, easing: "cubic-bezier(.22,.7,.22,1)" });
    transicaoSlide.onfinish = concluirTroca;
  }

  const pausaSlide = document.querySelector("#pausa-slide");
  let pausado = movimentoReduzido.matches;
  let temporizador;

  function atualizarPausa() {
    pausaSlide.textContent = pausado ? "Retomar" : "Pausar";
    pausaSlide.setAttribute("aria-label", pausado ? "Retomar apresentação" : "Pausar apresentação");
    posicaoSlide.setAttribute("aria-live", pausado ? "polite" : "off");
    agendarSlide();
  }

  function agendarSlide() {
    clearTimeout(temporizador);
    if (pausado || document.hidden) return;
    temporizador = setTimeout(() => {
      trocarSlide(1);
      agendarSlide();
    }, 10000);
  }
  pausaSlide.hidden = false;
  pausaSlide.addEventListener("click", () => {
    pausado = !pausado;
    atualizarPausa();
  });
  controlesSlide.addEventListener("click", evento => {
    const botao = evento.target.closest("[data-slide]");
    if (botao) { trocarSlide(Number(botao.dataset.slide)); agendarSlide(); }
  });
  document.addEventListener("visibilitychange", agendarSlide);
  movimentoReduzido.addEventListener("change", () => {
    concluirTroca();
    pausado = movimentoReduzido.matches;
    atualizarPausa();
  });
  atualizarPausa();
}

function iniciarInclinacaoCards() {
  const podeInclinar = matchMedia("(any-hover: hover) and (prefers-reduced-motion: no-preference)");
  for (const espaco of document.querySelectorAll("[data-tilt]")) {
    const card = espaco.querySelector(".card");

    espaco.addEventListener("pointermove", (evento) => {
      if (!podeInclinar.matches || evento.pointerType !== "mouse") return;

      const area = espaco.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (evento.clientX - area.left) / area.width));
      const y = Math.min(1, Math.max(0, (evento.clientY - area.top) / area.height));
      card.style.setProperty("--giro-x", `${(0.5 - y) * 3}deg`);
      card.style.setProperty("--giro-y", `${(x - 0.5) * 3}deg`);
      card.style.setProperty("--brilho-x", `${x * 100}%`);
      card.style.setProperty("--brilho-y", `${y * 100}%`);
      espaco.classList.add("inclinado");
    });

    function zerarGiro() {
      espaco.classList.remove("inclinado");
      card.style.removeProperty("--giro-x");
      card.style.removeProperty("--giro-y");
    }

    espaco.addEventListener("pointerleave", zerarGiro);
    espaco.addEventListener("pointercancel", zerarGiro);
    podeInclinar.addEventListener("change", zerarGiro);
  }
}

function iniciarAvisoCookies() {
  const aviso = document.querySelector("#aviso-cookies");
  const chaveAviso = "linche-ti.aviso-cookies";

  try {
    aviso.hidden = localStorage.getItem(chaveAviso) === "dispensado";
  } catch {
    aviso.hidden = false;
  }
  document.querySelector("#aceitar-cookies").addEventListener("click", () => {
    aviso.hidden = true;
    try {
      localStorage.setItem(chaveAviso, "dispensado");
    } catch {
    }
  });
}

function iniciarContato() {
  const form = document.querySelector("#form-contato");
  form.action = origemPortal + "contato.php";
  const telefone = form.elements.telefone;
  function atualizarObrigatoriedadeTelefone() {
    telefone.required = form.elements.canal.value === "telefone";
  }
  form.addEventListener("change", atualizarObrigatoriedadeTelefone);
  atualizarObrigatoriedadeTelefone();
}

function iniciarSubmenu() {
  const submenu = document.querySelector(".submenu");
  submenu.addEventListener("click", evento => {
    if (evento.target.closest("a")) submenu.open = false;
  });
  document.addEventListener("keydown", evento => {
    if (evento.key === "Escape" && submenu.open && submenu.contains(document.activeElement)) {
      submenu.open = false;
      submenu.querySelector("summary").focus();
    }
  });
}

function iniciarModais() {
  const fundo = document.querySelectorAll(".cabecalho, main, .rodape, .pular, .aviso-cookies");
  let modalAtual = null;
  let linkDeOrigem = null;
  let rolagemOriginal = null;
  let indoParaContato = false;

  document.addEventListener("click", (evento) => {
    const link = evento.target.closest("a[href^='#']");
    if (!link || evento.defaultPrevented || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
    acompanharAncora();

    const destino = document.getElementById(link.hash.slice(1));
    if (!modalAtual && destino?.classList.contains("sobreposicao")) {
      linkDeOrigem = link;
      rolagemOriginal = window.scrollY;
    }

    if (modalAtual && link.hasAttribute("data-fechar")) {
      evento.preventDefault();
      fecharModal();
    } else if (modalAtual && (destino?.classList.contains("sobreposicao") || link.hash === "#contato")) {
      evento.preventDefault();
      indoParaContato = link.hash === "#contato";
      window.location.replace(link.hash);
    }
  });

  function fecharModal() {
    if (linkDeOrigem) {
      window.history.back();
      return;
    }
    window.location.replace(modalAtual.querySelector("[data-fechar]").hash);
  }

  function acompanharAncora() {
    const proximoModal = document.querySelector(".sobreposicao:target");
    if (proximoModal === modalAtual) return;

    modalAtual = proximoModal;
    for (const item of fundo) item.inert = Boolean(modalAtual);

    if (modalAtual) {
      modalAtual.querySelector(".fechar").focus({ preventScroll: true });
      return;
    }

    if (indoParaContato) {
      const contato = document.querySelector("#contato");
      contato.scrollIntoView();
      contato.focus({ preventScroll: true });
    } else if (linkDeOrigem) {
      window.scrollTo(0, rolagemOriginal);
      linkDeOrigem.focus({ preventScroll: true });
    }
    linkDeOrigem = null;
    rolagemOriginal = null;
    indoParaContato = false;
  }

  window.addEventListener("hashchange", acompanharAncora);
  acompanharAncora();

  document.addEventListener("keydown", (evento) => {
    acompanharAncora();
    if (!modalAtual) return;

    if (evento.key === "Escape") {
      evento.preventDefault();
      fecharModal();
      return;
    }

    if (modalAtual.classList.contains("lightbox")) {
      const seletor = { ArrowLeft: "[data-foto-anterior]", ArrowRight: "[data-foto-proxima]" }[evento.key];
      if (typeof seletor === "string") {
        evento.preventDefault();
        window.location.replace(modalAtual.querySelector(seletor).hash);
      }
    }

    if (evento.key === "Tab") {
      const links = modalAtual.querySelectorAll("a:not([tabindex='-1'])");
      const primeiro = links[0];
      const ultimo = links[links.length - 1];
      if (evento.shiftKey && document.activeElement === primeiro) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primeiro.focus();
      }
    }
  });
}

function iniciarCatalogo() {
  const palco = document.querySelector(".servicos-grid");
  if (!palco) return;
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

function iniciarAssistente() {
  const enderecoPortal = origemPortal + "portal.php";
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
}

function iniciarAcessibilidade() {
  const abrir = document.querySelector(".abrir-acessibilidade");
  if (!abrir) return;
  const painel = document.createElement("dialog");
  painel.className = "painel-acessibilidade";
  painel.setAttribute("aria-labelledby", "titulo-acessibilidade");
  painel.innerHTML = `<h2 id="titulo-acessibilidade">Acessibilidade</h2>
    <fieldset><legend>Aparência</legend>
      <label><input type="checkbox" name="contraste"> Alto contraste</label>
      <label><input type="checkbox" name="cinza"> Preto e branco</label>
      <label>Tamanho do texto <select name="tamanho">
        <option value="100">Padrão (100%)</option><option value="125">Ampliado (125%)</option>
        <option value="150">Grande (150%)</option></select></label>
    </fieldset>
    <fieldset><legend>Leitura em voz alta</legend>
      <p>Selecione um trecho antes de abrir o menu ou ouça o conteúdo principal.</p>
      <button type="button" data-ouvir>Ouvir conteúdo</button>
      <button type="button" data-parar disabled>Parar leitura</button>
      <p role="status"></p>
    </fieldset>
    <button type="button" data-fechar>Fechar</button>`;
  document.body.append(painel);
  const contraste = painel.querySelector("[name=contraste]");
  const cinza = painel.querySelector("[name=cinza]");
  const tamanho = painel.querySelector("select");
  function preencherPreferencias() {
    const preferencias = aparencia.lerAcessibilidade();
    contraste.checked = preferencias.contraste === true;
    cinza.checked = preferencias.cinza === true;
    tamanho.value = ["125", "150"].includes(preferencias.tamanho) ? preferencias.tamanho : "100";
  }
  preencherPreferencias();
  window.addEventListener("aparenciaalterada", preencherPreferencias);
  painel.addEventListener("change", () => {
    aparencia.salvarAcessibilidade({ contraste: contraste.checked, cinza: cinza.checked, tamanho: tamanho.value });
  });
  let trecho = "";
  let selecaoPonteiro = "";
  abrir.hidden = false;
  abrir.addEventListener("pointerdown", () => { selecaoPonteiro = String(getSelection()).trim(); });
  abrir.addEventListener("click", evento => {
    trecho = (evento.detail && selecaoPonteiro) || String(getSelection()).trim();
    selecaoPonteiro = "";
    ouvir.textContent = trecho ? "Ouvir seleção" : "Ouvir conteúdo";
    painel.showModal();
    contraste.focus();
  });
  painel.querySelector("[data-fechar]").onclick = () => painel.close();
  painel.addEventListener("close", () => abrir.focus());

  const ouvir = painel.querySelector("[data-ouvir]");
  const parar = painel.querySelector("[data-parar]");
  const estado = painel.querySelector("[role=status]");
  const voz = window.speechSynthesis;
  if (!voz || !window.SpeechSynthesisUtterance) {
    ouvir.disabled = true;
    estado.textContent = "A leitura em voz alta está indisponível neste navegador.";
    return;
  }
  let rodada = 0;
  function finalizar(mensagem) {
    rodada++;
    voz.cancel();
    ouvir.disabled = false;
    parar.disabled = true;
    estado.textContent = mensagem;
  }
  ouvir.onclick = () => {
    const conteudo = document.querySelector(".conteudo") || document.querySelector("main");
    const texto = trecho || [...conteudo.querySelectorAll("h1,h2,h3,p,figcaption")]
      .filter(el => el.getClientRects().length && !el.closest("form"))
      .map(el => el.innerText).join("\n");
    const partes = texto.match(/.{1,180}(?:\s|$)|\S{1,180}/gu) || [];
    if (!partes.length) { estado.textContent = "Nenhum texto disponível para leitura."; return; }
    const vez = ++rodada;
    ouvir.disabled = true;
    parar.disabled = false;
    estado.textContent = "Leitura em andamento.";
    let indice = 0;
    function proxima() {
      if (rodada !== vez) return;
      if (indice === partes.length) { finalizar("Leitura concluída."); return; }
      const fala = new SpeechSynthesisUtterance(partes[indice++]);
      fala.lang = "pt-BR";
      fala.onend = proxima;
      fala.onerror = () => { if (rodada === vez) finalizar("A voz não está disponível. Verifique as vozes do navegador ou do sistema."); };
      voz.speak(fala);
    }
    proxima();
  };
  parar.onclick = () => finalizar("Leitura interrompida.");
  window.addEventListener("pagehide", () => { rodada++; voz.cancel(); });
}

function iniciarLeituraNoticias() {
  if (!document.querySelector(".leitura")) return;

  const intervaloNoticias = 60 * 60 * 1000;
  let ultimaLeitura = Date.now();
  let consultando = false;

  async function atualizarLeitura() {
    if (document.hidden || consultando || Date.now() - ultimaLeitura < intervaloNoticias) return;
    consultando = true;
    try {
      const resposta = await fetch(location.href, {cache: "no-store", signal: AbortSignal.timeout(20000)});
      if (!resposta.ok) return;
      const pagina = new DOMParser().parseFromString(await resposta.text(), "text/html");
      const atual = document.querySelector(".leitura");
      const nova = pagina.querySelector(".leitura");
      if (!nova) { location.reload(); return; }
      ultimaLeitura = Date.now();
      if (atual.textContent === nova.textContent) return;
      nova.querySelector("details").open = atual.querySelector("details").open;
      let idVisivel;
      let topo;
      for (const item of atual.querySelectorAll("article[id], li[id]")) {
        const area = item.getBoundingClientRect();
        if (area.bottom > 0 && area.top < innerHeight) {
          idVisivel = item.id;
          topo = area.top;
          break;
        }
      }
      atual.replaceWith(nova);
      const ancora = idVisivel && document.getElementById(idVisivel);
      if (ancora) window.scrollBy(0, ancora.getBoundingClientRect().top - topo);
    } catch {
    } finally {
      consultando = false;
    }
  }
  setInterval(atualizarLeitura, 60000);
  document.addEventListener("visibilitychange", atualizarLeitura);

  function fichaDoPonteiro(evento) {
    if (evento.pointerType !== "mouse") return null;
    const artigo = evento.target.closest(".leitura article");
    if (!artigo || artigo.contains(evento.relatedTarget)) return null;
    return artigo.querySelector(".detalhes-noticia");
  }
  document.addEventListener("pointerover", evento => {
    const ficha = fichaDoPonteiro(evento);
    if (ficha && !ficha.open) {
      ficha.open = true;
      ficha.dataset.hover = "1";
    }
  });
  document.addEventListener("pointerout", evento => {
    const ficha = fichaDoPonteiro(evento);
    if (ficha?.dataset.hover && !ficha.contains(document.activeElement)) {
      ficha.open = false;
      delete ficha.dataset.hover;
    }
  });
  document.addEventListener("click", evento => {
    const ficha = evento.target.closest(".detalhes-noticia");
    if (ficha) delete ficha.dataset.hover;
  });
  document.addEventListener("keydown", evento => {
    if (evento.key !== "Escape") return;
    const ficha = document.activeElement.closest(".detalhes-noticia[open]") ||
      document.querySelector(".detalhes-noticia[data-hover][open]");
    if (!ficha) return;
    if (ficha.contains(document.activeElement)) ficha.querySelector("summary").focus();
    ficha.open = false;
    delete ficha.dataset.hover;
  });
}

document.addEventListener("DOMContentLoaded", () => {
  const acesso = document.querySelector("[data-portal]");
  if (acesso) {
    aparencia.prepararLink(acesso, origemPortal + "portal.php");
    iniciarEntradas();
    iniciarCarrossel();
    iniciarInclinacaoCards();
    iniciarAvisoCookies();
    iniciarContato();
    iniciarSubmenu();
    iniciarModais();
  }

  iniciarCatalogo();
  if (document.body.hasAttribute("data-assistente")) iniciarAssistente();
  iniciarAcessibilidade();
  iniciarLeituraNoticias();

  document.querySelector("[data-imprimir-resumo]")?.addEventListener("click", () => window.print());
});
