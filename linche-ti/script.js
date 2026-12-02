const raiz = document.documentElement;
const botaoTema = document.querySelector("#alternar-tema");
const temaDoSistema = matchMedia("(prefers-color-scheme: dark)");
const chaveTema = "linche-ti.tema";

function modoEscuroAtivo() {
  return raiz.dataset.tema ? raiz.dataset.tema === "escuro" : temaDoSistema.matches;
}

function atualizarBotaoTema() {
  botaoTema.setAttribute("aria-pressed", String(modoEscuroAtivo()));
}

atualizarBotaoTema();
botaoTema.hidden = false;
temaDoSistema.addEventListener("change", atualizarBotaoTema);
botaoTema.addEventListener("click", () => {
  const tema = modoEscuroAtivo() ? "claro" : "escuro";
  raiz.dataset.tema = tema;
  atualizarBotaoTema();
  try {
    localStorage.setItem(chaveTema, tema);
  } catch {
    // O tema ainda funciona nesta visita.
  }
});

// A animação roda uma vez por bloco. O CSS respeita a preferência de movimento.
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

const podeInclinar = matchMedia("(any-hover: hover) and (prefers-reduced-motion: no-preference)");
for (const espaco of document.querySelectorAll("[data-tilt]")) {
  const card = espaco.querySelector(".card");

  espaco.addEventListener("pointermove", (evento) => {
    if (!podeInclinar.matches || evento.pointerType !== "mouse") return;

    // Medimos o contêiner estável para o giro do card não deslocar a referência.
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
    // Mesmo com armazenamento indisponível, o aviso fecha nesta visita.
  }
});

const form = document.querySelector("#form-contato");
if (location.hostname === "linceh.onrender.com") {
  form.action = "https://linceh-portal.onrender.com/contato.php";
} else if (location.protocol === "file:") {
  form.action = "http://127.0.0.1:43829/contato.php";
}
const telefone = form.elements.telefone;
function atualizarObrigatoriedadeTelefone() {
  telefone.required = form.elements.canal.value === "telefone";
}
form.addEventListener("change", atualizarObrigatoriedadeTelefone);
atualizarObrigatoriedadeTelefone();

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

// O CSS controla a abertura pelo :target. Aqui cuidamos do teclado e do foco.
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
