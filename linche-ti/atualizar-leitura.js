// Atualiza apenas o texto das notícias, preservando o restante do portal.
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
    // Durante uma queda de rede, a edição atual continua disponível para leitura.
  } finally {
    consultando = false;
  }
}
setInterval(atualizarLeitura, 60000);
document.addEventListener("visibilitychange", atualizarLeitura);

// A abertura por toque ou teclado é nativa do elemento details.
// Só recolhemos ao sair quando foi o próprio ponteiro que abriu a ficha.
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
