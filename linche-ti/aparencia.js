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
