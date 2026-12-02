(() => {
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
})();
