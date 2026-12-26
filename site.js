(function () {
  const C = window.ODIN, $ = (s) => document.querySelector(s);
  const movel = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
  document.documentElement.classList.toggle("movel", movel);

  // ---- download e GitHub ----
  for (const b of document.querySelectorAll("[data-baixar]")) {
    if (C.download) b.href = C.download;
    else { b.removeAttribute("href"); b.setAttribute("aria-disabled", "true"); b.textContent = "Download em breve"; }
  }
  $("#aviso").textContent = C.download ? `O Odin ${C.versao.replace(/\.0$/, "")} já está disponível para Windows` : `O Odin ${C.versao.replace(/\.0$/, "")} está chegando para Windows`;
  if (C.github) for (const b of document.querySelectorAll("[data-github]")) { b.href = C.github; b.hidden = false; }

  async function copiar(texto) {
    try { await navigator.clipboard.writeText(texto); return true; } catch { return false; }
  }
  function avisar(botao, texto) {
    const antes = botao.dataset.antes ??= botao.textContent;
    botao.textContent = texto;
    clearTimeout(botao.volta);
    botao.volta = setTimeout(() => { botao.textContent = antes; }, 2500);
  }
  $("#mandar").addEventListener("click", async (e) => {
    const botao = e.currentTarget, url = location.href.split("#")[0];
    if (navigator.share) { try { await navigator.share({ title: document.title, url }); return; } catch (erro) { if (erro.name === "AbortError") return; } }
    avisar(botao, (await copiar(url)) ? "Link copiado" : "Copie o endereço da página");
  });

  // o topo é transparente só em cima da abertura
  new IntersectionObserver(([v]) => $(".topo").classList.toggle("solido", !v.isIntersecting), { rootMargin: "-90px 0px 0px" }).observe($(".chamada"));

  // ---- apoio ----
  const caixa = $("#pix"), { pix } = C, valores = $("#valores");
  let valor = 0;
  const reais = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: v % 1 ? 2 : 0 });
  function mostrar() {
    const codigo = Pix.codigo(pix, valor);
    caixa.innerHTML = Pix.qr(codigo) + '<p></p><button class="botao cheio" type="button">Copiar código Pix</button>';
    caixa.querySelector("p").textContent = valor ? `Pix de ${reais(valor)}` : "Pix: você escolhe o valor no app do banco";
    caixa.querySelector("button").addEventListener("click", async (e) => {
      const botao = e.currentTarget;
      if (await copiar(codigo)) return avisar(botao, "Código copiado");
      if (caixa.querySelector("textarea")) return;
      const campo = document.createElement("textarea"); // sem permissão para copiar: deixa o código à mão
      campo.readOnly = true; campo.rows = 5; campo.value = codigo; campo.setAttribute("aria-label", "Código Pix");
      caixa.append(campo); campo.select();
    });
  }
  if (pix.chave && pix.nome && pix.cidade) {
    valores.hidden = false;
    [0, ...C.valores].forEach((v, i) => {
      const l = document.createElement("label"), r = document.createElement("input"), s = document.createElement("span");
      Object.assign(r, { type: "radio", name: "valor", value: v, checked: !i });
      s.className = "botao"; s.textContent = v ? reais(v) : "Livre";
      r.addEventListener("change", () => { valor = v; mostrar(); });
      l.append(r, s); valores.append(l);
    });
    mostrar();
  } else {
    caixa.classList.add("vazio");
    caixa.innerHTML = "<p>O QR Code e o código Pix entram aqui em breve.</p>";
  }
  for (const { nome, link } of C.outros) {
    const a = document.createElement("a");
    a.className = "botao"; a.href = link; a.textContent = nome; a.rel = "noopener";
    $("#outros").append(a);
  }

  // ---- a prévia fixa troca de tela com o texto que está sendo lido ----
  const telas = document.querySelectorAll("#previa img"), partes = [...document.querySelectorAll(".regras article")];
  const vigia = new IntersectionObserver((vistas) => {
    for (const v of vistas) if (v.isIntersecting) {
      for (const t of telas) t.classList.toggle("visivel", t.dataset.tela === v.target.dataset.tela);
      for (const p of partes) p.classList.toggle("lendo", p === v.target);
    }
  }, { rootMargin: "-45% 0px -45% 0px" });
  partes.forEach((p) => vigia.observe(p));

  // ---- o Odin: segue o ponteiro, pisca e dorme quando ninguém mexe ----
  const figura = $("#figura"), calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (calmo) return;
  let mexeu = Date.now(), piscando = 0;
  const abre = (v) => figura.style.setProperty("--abre", v);
  const olhar = (x, y) => { figura.style.setProperty("--ox", `${x}%`); figura.style.setProperty("--oy", `${y}%`); };
  function acordar() {
    mexeu = Date.now();
    if (figura.classList.contains("dorme")) { figura.classList.remove("dorme"); abre(1); }
  }
  function piscar(vezes = 1) {
    clearTimeout(piscando); abre(0.08);
    piscando = setTimeout(() => { abre(1); if (vezes > 1) piscando = setTimeout(() => piscar(vezes - 1), 130); }, 120);
  }
  addEventListener("pointermove", (e) => {
    acordar();
    const r = figura.getBoundingClientRect(), lim = (v) => Math.max(-1, Math.min(1, v));
    olhar(lim((e.clientX - r.left - r.width / 2) / (innerWidth / 2)) * 0.35, lim((e.clientY - r.top - r.height * 0.34) / (innerHeight / 2)) * 0.2);
  }, { passive: true });
  addEventListener("scroll", acordar, { passive: true });
  addEventListener("keydown", acordar);
  figura.addEventListener("click", () => { acordar(); piscar(2); });
  setInterval(() => {
    if (document.hidden) return;
    if (Date.now() - mexeu > 25000) { if (!figura.classList.contains("dorme")) { clearTimeout(piscando); figura.classList.add("dorme"); olhar(0, 0.15); abre(0.12); } } else if (Math.random() < 0.6) piscar();
  }, 4200);
})();
