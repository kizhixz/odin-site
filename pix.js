// Pix "copia e cola" (padrão BR Code do Banco Central) e o desenho do QR Code. Tudo na página, sem serviço de fora.
(function () {
  const campo = (id, v) => id + String(v.length).padStart(2, "0") + v;
  const limpo = (s, n) => s.normalize("NFD").replace(/[^\x20-\x7e]/g, "").trim().slice(0, n);
  function crc(s) {
    let c = 0xffff;
    for (const l of s) { c ^= l.charCodeAt(0) << 8; for (let i = 0; i < 8; i++) c = (c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1) & 0xffff; }
    return c.toString(16).toUpperCase().padStart(4, "0");
  }
  function pix({ chave, nome, cidade }, valor) {
    const s = campo("00", "01") + campo("26", campo("00", "br.gov.bcb.pix") + campo("01", chave.trim())) + campo("52", "0000") + campo("53", "986")
      + (valor ? campo("54", valor.toFixed(2)) : "") + campo("58", "BR") + campo("59", limpo(nome, 25)) + campo("60", limpo(cidade, 15))
      + campo("62", campo("05", "***")) + "6304";
    return s + crc(s);
  }

  // ---- QR Code: modo byte, correção M, versões 1 a 13 ----
  // [bytes de correção por bloco, blocos, dados por bloco, blocos maiores (dados + 1)]
  const BLOCOS = [[10, 1, 16, 0], [16, 1, 28, 0], [26, 1, 44, 0], [18, 2, 32, 0], [24, 2, 43, 0], [16, 4, 27, 0], [18, 4, 31, 0],
    [22, 2, 38, 2], [22, 3, 36, 2], [26, 4, 43, 1], [30, 1, 50, 4], [22, 6, 36, 2], [22, 8, 37, 1]];
  const ALINHA = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50], [6, 30, 54], [6, 32, 58], [6, 34, 62]];
  const EXP = [], LOG = [];
  for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  const vezes = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
  function correcao(dados, n) {
    let g = [1];
    for (let i = 0; i < n; i++) { const p = [...g, 0]; g.forEach((c, j) => { p[j + 1] ^= vezes(c, EXP[i]); }); g = p; }
    const r = [...dados, ...Array(n).fill(0)];
    for (let i = 0; i < dados.length; i++) { const f = r[i]; if (f) g.forEach((c, j) => { r[i + j] ^= vezes(c, f); }); }
    return r.slice(dados.length);
  }
  const MASCARAS = [(y, x) => (y + x) % 2, (y) => y % 2, (y, x) => x % 3, (y, x) => (y + x) % 3, (y, x) => ((y >> 1) + Math.floor(x / 3)) % 2,
    (y, x) => (y * x) % 2 + (y * x) % 3, (y, x) => ((y * x) % 2 + (y * x) % 3) % 2, (y, x) => ((y + x) % 2 + (y * x) % 3) % 2];

  function matriz(texto) {
    const bytes = [...new TextEncoder().encode(texto)];
    const cabe = (v) => { const [, a, d, b] = BLOCOS[v - 1]; return a * d + b * (d + 1); };
    let v = 1;
    while (v <= 13 && cabe(v) * 8 < 4 + (v < 10 ? 8 : 16) + bytes.length * 8) v++;
    if (v > 13) throw new Error("texto grande demais para o QR Code");
    const bits = [];
    const poe = (n, t) => { for (let i = t - 1; i >= 0; i--) bits.push((n >> i) & 1); };
    poe(4, 4); poe(bytes.length, v < 10 ? 8 : 16); bytes.forEach((b) => poe(b, 8));
    const total = cabe(v);
    poe(0, Math.min(4, total * 8 - bits.length)); while (bits.length % 8) bits.push(0);
    const dados = [];
    for (let i = 0; i < bits.length; i += 8) dados.push(parseInt(bits.slice(i, i + 8).join(""), 2));
    for (let i = 0; dados.length < total; i++) dados.push(i % 2 ? 17 : 236);
    const [ec, a, d, b] = BLOCOS[v - 1], blocos = [];
    for (let i = 0, p = 0; i < a + b; i++) { const t = i < a ? d : d + 1; blocos.push(dados.slice(p, p + t)); p += t; }
    const cor = blocos.map((x) => correcao(x, ec)), fim = [];
    for (let i = 0; i <= d; i++) for (const x of blocos) if (i < x.length) fim.push(x[i]);
    for (let i = 0; i < ec; i++) for (const x of cor) fim.push(x[i]);

    const n = 17 + 4 * v, m = Array.from({ length: n }, () => Array(n).fill(0)), fixo = Array.from({ length: n }, () => Array(n).fill(false));
    const marca = (y, x, p) => { if (y >= 0 && x >= 0 && y < n && x < n) { m[y][x] = p ? 1 : 0; fixo[y][x] = true; } };
    for (let i = 0; i < n; i++) { marca(6, i, i % 2 === 0); marca(i, 6, i % 2 === 0); }
    for (const [cy, cx] of [[3, 3], [3, n - 4], [n - 4, 3]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const r = Math.max(Math.abs(y), Math.abs(x)); marca(cy + y, cx + x, r !== 2 && r !== 4); }
    const al = ALINHA[v - 1], u = al.length - 1;
    al.forEach((cy, i) => al.forEach((cx, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === u) || (i === u && j === 0)) return;
      for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) marca(cy + y, cx + x, Math.max(Math.abs(y), Math.abs(x)) !== 1);
    }));
    const formato = (mas) => {
      let r = mas; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 0x537); // correção M = 00
      const f = ((mas << 10) | r) ^ 0x5412, bit = (i) => (f >> i) & 1;
      for (let i = 0; i < 6; i++) marca(i, 8, bit(i));
      marca(7, 8, bit(6)); marca(8, 8, bit(7)); marca(8, 7, bit(8));
      for (let i = 9; i < 15; i++) marca(8, 14 - i, bit(i));
      for (let i = 0; i < 8; i++) marca(8, n - 1 - i, bit(i));
      for (let i = 8; i < 15; i++) marca(n - 15 + i, 8, bit(i));
      marca(n - 8, 8, 1);
    };
    formato(0);
    if (v >= 7) {
      let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >> 11) * 0x1f25);
      const f = (v << 12) | r;
      for (let i = 0; i < 18; i++) { const p = (f >> i) & 1, l = n - 11 + (i % 3), k = Math.floor(i / 3); marca(k, l, p); marca(l, k, p); }
    }
    let k = 0;
    for (let dir = n - 1; dir > 0; dir -= 2) {
      if (dir === 6) dir = 5;
      for (let i = 0; i < n; i++) for (const x of [dir, dir - 1]) {
        const y = ((dir + 1) & 2) === 0 ? n - 1 - i : i;
        if (!fixo[y][x]) { m[y][x] = k < fim.length * 8 ? (fim[k >> 3] >> (7 - (k & 7))) & 1 : 0; k++; }
      }
    }
    const vira = (q) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fixo[y][x] && MASCARAS[q](y, x) === 0) m[y][x] ^= 1; };
    const nota = () => {
      let s = 0, escuros = 0;
      const linhas = [...m, ...m.map((_, x) => m.map((l) => l[x]))];
      for (const l of linhas) {
        for (let i = 0, c = 1; i < n; i++, c++) if (i === n - 1 || l[i] !== l[i + 1]) { if (c >= 5) s += c - 2; c = 0; }
        const t = l.join(""); for (const p of ["10111010000", "00001011101"]) for (let i = t.indexOf(p); i >= 0; i = t.indexOf(p, i + 1)) s += 40;
      }
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { escuros += m[y][x]; if (y && x && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) s += 3; }
      return s + Math.floor(Math.abs(escuros * 20 / (n * n) - 10)) * 10;
    };
    let melhor = 0, menor = Infinity;
    for (let q = 0; q < 8; q++) { vira(q); formato(q); const s = nota(); if (s < menor) { menor = s; melhor = q; } vira(q); }
    vira(melhor); formato(melhor);
    return m;
  }
  function svg(texto) {
    const m = matriz(texto), t = m.length + 8;
    let d = "";
    m.forEach((l, y) => l.forEach((p, x) => { if (p) d += `M${x + 4} ${y + 4}h1v1h-1z`; }));
    return `<svg viewBox="0 0 ${t} ${t}" role="img" aria-label="QR Code do Pix" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${t}v${t}H0z"/><path fill="#000" d="${d}"/></svg>`;
  }
  window.Pix = { codigo: pix, qr: svg };
})();
