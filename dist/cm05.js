/* SID34 · CM 05 — Cycle ML & métriques d’évaluation, en diapositives (moteur deck-engine.js, repris de MLF110).
   Parties 1 à 5 : d’après le support SID34 2025-2026 de l’enseignante (lecture5.pdf, « Cycle ML », figures assets/lecture5)
   et son cours DEML (lecture 3-4 : métriques de régression, « pas juste un score »).
   Parties 6 et 7 : reprises telles quelles du CM 7 de MLF110 (lab-cm07-svm.js : courbe ROC et AUC, métriques avancées),
   recolorées aux couleurs de SID34. */
(function () {
  'use strict';
  const L = window.Lab;
  // Palette SID34 : mauve (chats, accent), vert (chiens), rouille (attention).
  const TEAL = '#8a4f8c', AMBER = '#b45309', ORANGE = '#b4532a', GREY = '#6e7380', INK = '#1d2433';
  const HEAD = {def: TEAL, warn: ORANGE, keep: '#2e6b4f'};
  const BODY = {def: '#f3eaf3', warn: '#f6e4dc', keep: '#e3efe8'};
  const block = (title, html, kind = 'def') => `<div style="border-radius:12px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.12);margin:0 0 16px;font-size:clamp(15px,3.8vw,18px);line-height:1.65">` +
    (title ? `<div style="background:${HEAD[kind]};color:#fff;font-weight:700;padding:7px 16px">${title}</div>` : '') +
    `<div style="background:${BODY[kind]};padding:12px 16px">${html}</div></div>`;
  const fig = (src, alt, h = 40) => `<figure style="margin:0 auto;text-align:center"><img src="assets/lecture5/${src}" alt="${alt}" style="display:inline-block;max-width:100%;width:auto;height:auto;max-height:min(${h}vh,${h * 10}px)"></figure>`;
  const ul = items => `<ul style="margin:0;padding-left:1.2em;line-height:1.75">${items.map(t => `<li>${t}</li>`).join('')}</ul>`;
  const ol = items => `<ol style="margin:0;padding-left:1.4em;line-height:1.85">${items.map(t => `<li>${t}</li>`).join('')}</ol>`;
  const big = html => `<div style="font-size:clamp(16px,4vw,19px);line-height:1.75">${html}</div>`;
  const cols = (a, b, wa = 1, wb = 1) => `<div style="display:flex;flex-wrap:wrap;gap:24px;align-items:center;justify-content:center"><div style="flex:${wa} 1 320px;min-width:0">${a}</div><div style="flex:${wb} 1 320px;min-width:0">${b}</div></div>`;
  const table = (head, rows) => `<div style="overflow-x:auto;max-width:100%"><table class="lab-bigtable" style="margin:0 auto;border-collapse:collapse;font-size:clamp(14px,3.8vw,17px)"><thead><tr>${head.map(h => `<th style="padding:6px 16px;border-bottom:2px solid ${INK};border-top:2px solid ${INK}">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => `<tr>${r.map(c => `<td style="padding:5px 16px;text-align:center;white-space:nowrap;${i === rows.length - 1 ? `border-bottom:2px solid ${INK}` : ''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  /* Place libre sous le contenu : il est agrandi (jusqu'à ×1,6) et centré verticalement.
     Mesuré après le rendu des formules et le chargement des images ; inactif sous 720 px (défilement naturel). */
  function centerLight(visual) {
    const body = visual.querySelector('.cm6-body');
    const go = () => {
      if (!visual.isConnected || innerWidth < 720) return;
      const screen = visual.closest('.lab-screen'), sheet = visual.closest('.lab-sheet');
      if (!screen || !sheet) return;
      body.style.zoom = ''; Object.assign(visual.style, {minHeight: '', display: '', flexDirection: '', justifyContent: ''});
      // Même hauteur disponible que lab-viewport.js ; « free » = place laissée au contenu de la diapositive.
      const availH = screen.clientHeight - sheet.offsetTop - 16, h = body.offsetHeight, free = availH - (sheet.scrollHeight - visual.offsetHeight) - 4;
      if (h <= 0 || h >= free) return;
      Object.assign(visual.style, {minHeight: free + 'px', display: 'flex', flexDirection: 'column', justifyContent: 'center'});
      const z = Math.min(1.6, (free * .85) / h);
      if (z > 1.05) {
        body.style.zoom = z;
        if (sheet.scrollHeight > availH || body.scrollWidth > visual.clientWidth + 2 || [...body.querySelectorAll('div,pre')].some(d => d.scrollWidth > d.clientWidth + 2)) body.style.zoom = '';   // trop haut ou trop large : taille normale
      }
      if (sheet.scrollHeight > availH) visual.style.minHeight = '';
    };
    requestAnimationFrame(() => requestAnimationFrame(go));
    visual.querySelectorAll('img').forEach(img => img.complete || img.addEventListener('load', go, {once: true}));
  }
  const slide = (title, render, prompt = '') => ({title, free: true, prompt, render(ctx) { ctx.visual.innerHTML = `<div class="cm6-body">${render()}</div>`; centerLight(ctx.visual); }});
  /* Diapositive + question à 3 choix (comme aux CM précédents) : la suite se débloque après la bonne réponse ou deux essais. */
  const quiz = (title, render, prompt, items) => ({title, prompt, render(ctx) { ctx.visual.innerHTML = `<div class="cm6-body">${render()}</div>`; ctx.choices(items); centerLight(ctx.visual); }});

  const BLUE = '#2e6b4f', RED = '#b4532a', BLUE_SOFT = '#e3efe8', RED_SOFT = '#f6e4dc';
  const fr = (v, d = 2) => Number(v).toLocaleString('fr-FR', {minimumFractionDigits: 0, maximumFractionDigits: d});
  const fr2 = v => Number(v).toLocaleString('fr-FR', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const code = s => `<pre style="margin:0;font-size:clamp(12px,1.35vw,15px);line-height:1.5;background:#f6f8fa;border-radius:10px;padding:12px 16px;white-space:pre-wrap;overflow-wrap:anywhere">${s}</pre>`;
  const legend = (a, b) => `<div style="display:flex;gap:16px;justify-content:center;flex-wrap:wrap;font-size:14px;color:${GREY};margin-top:4px"><span><b style="color:${BLUE}">●</b> ${a}</span><span><b style="color:${RED}">●</b> ${b}</span></div>`;

  /* ---------- Générateur pseudo-aléatoire à graine (données affichées déterministes). ---------- */
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  const POS = [.95, .85, .8, .7, .55, .4], NEG = [.75, .6, .45, .3, .2, .1];
  const CUTS = [1, ...[...POS, ...NEG].sort((a, b) => b - a), 0];   // seuil : spam si score ≥ seuil (1 = personne, 0 = tout le monde)
  const rocAt = t => ({tp: POS.filter(s => s >= t).length, fp: NEG.filter(s => s >= t).length});
  const AUC_PAIRS = POS.reduce((s, p) => s + NEG.filter(q => q < p).length, 0);   // 30 paires sur 36
  function rocSvg(k) {
    const W = 260, P = 30, S = W - 2 * P, X = v => P + v * S, Y = v => W - P - v * S;
    const pts = CUTS.map(t => rocAt(t)).map(r => [r.fp / 6, r.tp / 6]);
    let g = `<rect x="${P}" y="${P}" width="${S}" height="${S}" fill="#fff" stroke="#d6dde6"/><line x1="${X(0)}" y1="${Y(0)}" x2="${X(1)}" y2="${Y(1)}" stroke="${GREY}" stroke-dasharray="5 4"/>`;
    g += `<path d="M${pts.map(([a, b]) => `${X(a)} ${Y(b)}`).join(' L')} L${X(1)} ${Y(0)} Z" fill="${TEAL}" opacity=".12"/>`;
    g += `<polyline points="${pts.map(([a, b]) => `${X(a)},${Y(b)}`).join(' ')}" fill="none" stroke="${TEAL}" stroke-width="3"/>`;
    const [a, b] = pts[k];
    g += `<circle cx="${X(a)}" cy="${Y(b)}" r="8" fill="${ORANGE}" stroke="#fff" stroke-width="2"/>`;
    g += `<text x="${W / 2}" y="${W - 6}" text-anchor="middle" font-size="12" fill="${GREY}">FPR = 1 − spécificité</text><text x="11" y="${W / 2}" text-anchor="middle" font-size="12" fill="${GREY}" transform="rotate(-90 11 ${W / 2})">TPR = sensibilité</text>`;
    g += `<text x="${X(0) - 4}" y="${Y(0) + 13}" font-size="11" fill="${GREY}" text-anchor="end">0</text><text x="${X(1)}" y="${Y(0) + 13}" font-size="11" fill="${GREY}" text-anchor="middle">1</text><text x="${X(0) - 5}" y="${Y(1) + 4}" font-size="11" fill="${GREY}" text-anchor="end">1</text>`;
    return `<svg viewBox="0 0 ${W} ${W}" style="width:min(100%,300px);display:block;margin:0 auto" role="img" aria-label="Courbe ROC du filtre à spams">${g}</svg>`;
  }
  function scoreStrip(t) {
    const all = [...POS.map(s => [s, 1]), ...NEG.map(s => [s, -1])].sort((a, b) => b[0] - a[0]);
    return `<div style="display:flex;gap:4px;justify-content:center;flex-wrap:wrap;margin:6px 0">${all.map(([s, y]) => `<span style="display:inline-flex;flex-direction:column;align-items:center;font-size:12px;padding:4px 6px;border-radius:8px;border:2px solid ${s >= t ? INK : 'transparent'};background:${y > 0 ? BLUE_SOFT : RED_SOFT}"><b style="color:${y > 0 ? BLUE : RED}">${y > 0 ? 'spam' : 'normal'}</b>${fr2(s)}</span>`).join('')}</div>`;
  }

  /* ---------- Exemple multi-classes du cours : 45 exemples, 4 classes (lignes = vraie classe, colonnes = prédite). ---------- */
  const CLS = ['A', 'B', 'C', 'D'], CM = [[13, 2, 0, 0], [4, 1, 0, 0], [1, 0, 9, 0], [0, 0, 1, 14]];
  const SUP = CM.map(r => r.reduce((s, v) => s + v, 0)), PRED = CLS.map((_, j) => CM.reduce((s, r) => s + r[j], 0));
  const TP = CLS.map((_, k) => CM[k][k]), FN = SUP.map((s, k) => s - TP[k]), FP = PRED.map((s, k) => s - TP[k]);
  const PREC = TP.map((t, k) => t / PRED[k]), REC = TP.map((t, k) => t / SUP[k]), F1 = TP.map((t, k) => 2 * t / (PRED[k] + SUP[k]));
  const N45 = 45, sum = a => a.reduce((s, v) => s + v, 0), mean = a => sum(a) / a.length;
  const MACRO = {p: mean(PREC), r: mean(REC), f: mean(F1)}, WEIGHTED_F1 = sum(F1.map((f, k) => f * SUP[k])) / N45, MICRO = sum(TP) / N45;
  function cmTable(hl) {
    const cell = (v, i, j) => { const on = hl && hl(i, j); return `<td style="padding:6px 14px;text-align:center;font-weight:${i === j ? 700 : 400};background:${on ? '#ffe58f' : i === j ? '#e7f4f1' : '#fff'};border:1px solid #e2e8f0">${v}</td>`; };
    return `<div style="overflow-x:auto"><table style="margin:0 auto;border-collapse:collapse;font-size:clamp(14px,3.6vw,17px)"><tr><th style="padding:4px 10px;font-size:13px;color:${GREY}">vraie ↓ / prédite →</th>${CLS.map(c => `<th style="padding:4px 14px">${c}</th>`).join('')}<th style="padding:4px 10px;color:${GREY}">total</th></tr>` +
      CM.map((r, i) => `<tr><th style="padding:4px 10px">${CLS[i]}</th>${r.map((v, j) => cell(v, i, j)).join('')}<td style="padding:4px 10px;text-align:center;color:${GREY}">${SUP[i]}</td></tr>`).join('') +
      `<tr><th style="padding:4px 10px;color:${GREY}">total</th>${PRED.map(v => `<td style="padding:4px 14px;text-align:center;color:${GREY}">${v}</td>`).join('')}<td style="padding:4px 10px;text-align:center;font-weight:700">45</td></tr></table></div>`;
  }

  /* ---------- Cercles du cours (lecture5-6) : un cercle par exemple, rangé sous sa vraie classe,
     coloré par la classe prédite, ✓ si juste, ✗ sinon. Disposition fixe : les vues ne font que masquer ou estomper. ---------- */
  const DOT = {A: '#b9bdc4', B: '#f5a3a0', C: '#9fd98b', D: '#98c6ec'}, DOT_INK = {A: '#5b616b', B: '#c2410c', C: '#3f8f2a', D: '#2f62a3'};
  const ITEMS = (() => { const out = []; CM.forEach((row, t) => { const g = []; row.forEach((n, p) => { for (let i = 0; i < n; i++) g.push(p); });
    g.sort((a, b) => (b === t) - (a === t)); g.forEach((p, i) => out.push({t, p, i})); }); return out; })();
  /* view : 'true' | 'pred' | 'tp' | 'fn' | 'fp' ; rec / prec : classe mise en avant ; counts : nombre par groupe (en rouge). */
  function dotsSvg(o = {}) {
    const {view = 'pred', rec = -1, prec = -1, counts = null, max = 540, labels = true, cards = null} = o;
    const R = 13, ST = 31, PAD = 10, GAP = 14, TOP = (labels ? 30 : 8) + (counts ? 18 : 0), colsOf = k => Math.ceil(SUP[k] / 5);
    const x0 = []; let x = 4; CLS.forEach((_, k) => { x0.push(x); x += colsOf(k) * ST + 2 * PAD + GAP; });
    const W = x - GAP + 4, boxH = 5 * ST + 2 * PAD, H = TOP + boxH + 26 + (cards ? 74 : 0);
    let g = '';
    if (labels) CLS.forEach((c, k) => { g += `<circle cx="${x0[0] + k * 92 + 8}" cy="12" r="7" fill="${DOT[c]}"/><text x="${x0[0] + k * 92 + 19}" y="16" font-size="12" fill="${INK}">prédit « ${c} »</text>`; });
    CLS.forEach((c, k) => {
      const w = colsOf(k) * ST + 2 * PAD, focus = rec === k;
      g += `<rect x="${x0[k]}" y="${TOP}" width="${w}" height="${boxH}" rx="6" fill="${focus ? '#fff7d6' : '#fff'}" stroke="${focus ? '#d62828' : '#9aa1ab'}" stroke-width="${focus ? 2.5 : 1}"/>`;
      g += `<text x="${x0[k] + w / 2}" y="${TOP + boxH + 16}" text-anchor="middle" font-size="12" fill="${INK}">vrai « ${c} »</text>`;
      if (counts && counts[k] != null) g += `<text x="${x0[k] + w - 4}" y="${TOP - 4}" text-anchor="end" font-size="16" font-weight="700" fill="#d62828">${counts[k]}</text>`;
    });
    ITEMS.forEach(it => {
      const ok = it.t === it.p, cx = x0[it.t] + PAD + Math.floor(it.i / 5) * ST + ST / 2, cy = TOP + PAD + (it.i % 5) * ST + ST / 2;
      const show = view === 'true' || view === 'pred' || (view === 'tp' && ok) || ((view === 'fn' || view === 'fp') && !ok);
      if (!show) return;
      const faded = (rec >= 0 && it.t !== rec && prec < 0) || (prec >= 0 && it.p !== prec) || (cards && true);
      const fill = view === 'true' ? DOT[CLS[it.t]] : DOT[CLS[it.p]];
      g += `<g opacity="${faded ? .28 : 1}"><circle cx="${cx}" cy="${cy}" r="${R}" fill="${fill}" stroke="#fff" stroke-width="1.5"/>`;
      if (view !== 'true') g += ok ? `<path d="M${cx - 6},${cy} l4,5 l8,-10" fill="none" stroke="#15803d" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`
        : `<path d="M${cx - 5},${cy - 5} l10,10 M${cx + 5},${cy - 5} l-10,10" stroke="#d62828" stroke-width="2.6" stroke-linecap="round"/>`;
      g += '</g>';
    });
    if (cards) CLS.forEach((c, k) => {
      const w = colsOf(k) * ST + 2 * PAD, y = TOP + boxH + 26;
      g += `<rect x="${x0[k]}" y="${y}" width="${w}" height="66" rx="8" fill="#f6f8fa" stroke="#d5d9df"/><text x="${x0[k] + 8}" y="${y + 18}" font-size="13" font-weight="700" fill="${DOT_INK[c]}">${c}</text>` +
        `<text x="${x0[k] + 8}" y="${y + 37}" font-size="12" fill="${INK}">R ${cards.r[k]}</text><text x="${x0[k] + 8}" y="${y + 56}" font-size="12" fill="${INK}">P ${cards.p[k]}</text>`;
    });
    return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${max}px;display:block;margin:0 auto" role="img" aria-label="45 exemples rangés par vraie classe, colorés par la classe prédite">${g}</svg>`;
  }
  const pc = v => Math.round(v * 100) + ' %';

  /* Courbe ROC interactive : le seuil parcourt les 12 scores. */
  function rocSlide() {
    return {title: 'Courbe ROC : un point par seuil', free: true, prompt: 'Baissez le seuil : le point avance sur la courbe. Où se trouve un bon compromis ?', render(ctx) {
      ctx.visual.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:22px;align-items:center;justify-content:center"><div data-roc style="flex:0 1 300px"></div>
        <div style="flex:1 1 360px;max-width:520px;font-size:clamp(15px,3.6vw,17px);line-height:1.6"><p style="margin:0 0 6px">Un filtre à spams donne un <b>score</b> à 12 messages. On déclare « spam » si score ≥ seuil.</p><div data-strip></div><div data-ctl style="margin:8px 0"></div><div data-read></div></div></div>`;
      const roc = ctx.visual.querySelector('[data-roc]'), strip = ctx.visual.querySelector('[data-strip]'), read = ctx.visual.querySelector('[data-read]');
      const labels = CUTS.map((t, i) => (i === 0 ? 'personne' : i === CUTS.length - 1 ? 'tout' : fr2(t)));
      function draw(k) {
        const t = CUTS[k], r = rocAt(t);
        roc.innerHTML = rocSvg(k); strip.innerHTML = scoreStrip(t);
        read.innerHTML = `<div style="display:flex;gap:18px;flex-wrap:wrap"><div>TPR (sensibilité) = ${r.tp} / 6 = <b>${fr2(r.tp / 6)}</b></div><div>FPR (1 − spécificité) = ${r.fp} / 6 = <b>${fr2(r.fp / 6)}</b></div></div>`;
      }
      ctx.slider({label: 'Seuil', values: CUTS.map((_, i) => i), value: 5, format: i => labels[i], onInput: draw, into: ctx.visual.querySelector('[data-ctl]')});
      draw(5);
    }};
  }

  /* ---------- Deux populations, un seuil (d'après les vidéos de R. Patwari : sensibilité / spécificité, puis ROC).
     Valeur d'un test de 0 à 100 ; sains ~ N(μ0, σ), malades ~ N(μ1, σ). Tout est calculé avec la loi normale. ---------- */
  const SANE = '#8a4f8c', SICK = '#2e6b4f';
  const ZC = {TN: '#e9dcea', TP: '#cfe5d8', FP: ORANGE, FN: AMBER};
  function Phi(z) { const t = 1 / (1 + .3275911 * Math.abs(z) / Math.SQRT2), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-z * z / 2); return z >= 0 ? (1 + y) / 2 : (1 - y) / 2; }
  const pdf = (x, m, s) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
  /* Taux au seuil t : sensibilité = P(malade au-dessus), spécificité = P(sain en dessous). */
  const rates = (t, m0, m1, s) => ({sens: 1 - Phi((t - m1) / s), spec: Phi((t - m0) / s)});
  const aucOf = (d, s) => Phi(d / (s * Math.SQRT2));
  const pct = v => Math.round(v * 100) + ' %';
  let curvesSerial = 0;
  /* o : {t, m0, m1, s, w0, w1 (poids des deux groupes), zones, labels, small, noAxis} */
  function curvesSvg(o) {
    const {t = 50, m0 = 35, m1 = 65, s = 10, w0 = 1, w1 = 1, zones = true, labels = true, small = false} = o;
    const W = 460, H = small ? 170 : 230, base = H - 30, X = v => 20 + v * 4.2, top = 22;
    const peak = pdf(0, 0, s) * Math.max(w0, w1), Y = d => base - d / peak * (base - top);
    const id = 'cv' + (++curvesSerial);
    const area = (m, w, a, b) => { a = Math.max(0, a); b = Math.min(100, b); if (b <= a) return ''; let p = `M${X(a)},${base}`; for (let x = a; x <= b + 1e-9; x += .5) p += `L${X(x).toFixed(1)},${Y(w * pdf(x, m, s)).toFixed(1)}`; return p + `L${X(b)},${base}Z`; };
    const line = (m, w) => { let p = ''; for (let x = 0; x <= 100; x += .5) p += (x ? 'L' : 'M') + X(x).toFixed(1) + ',' + Y(w * pdf(x, m, s)).toFixed(1); return p; };
    let g = `<defs><pattern id="${id}fp" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#fff"/><line x1="0" y1="0" x2="0" y2="7" stroke="${ZC.FP}" stroke-width="3"/></pattern><pattern id="${id}fn" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="7" height="7" fill="#fff"/><line x1="0" y1="0" x2="0" y2="7" stroke="${ZC.FN}" stroke-width="3"/></pattern></defs>`;
    if (zones) {
      g += `<path d="${area(m0, w0, 0, t)}" fill="${ZC.TN}"/><path d="${area(m1, w1, t, 100)}" fill="${ZC.TP}" fill-opacity=".9"/>`;
      g += `<path d="${area(m0, w0, t, 100)}" fill="url(#${id}fp)" fill-opacity=".85"/><path d="${area(m1, w1, 0, t)}" fill="url(#${id}fn)" fill-opacity=".85"/>`;
    }
    g += `<path d="${line(m0, w0)}" fill="none" stroke="${SANE}" stroke-width="2.5"/><path d="${line(m1, w1)}" fill="none" stroke="${SICK}" stroke-width="2.5"/>`;
    g += `<line x1="${X(0)}" y1="${base}" x2="${X(100)}" y2="${base}" stroke="${INK}" stroke-width="1.5"/>`;
    [0, 25, 50, 75, 100].forEach(v => { g += `<line x1="${X(v)}" y1="${base}" x2="${X(v)}" y2="${base + 5}" stroke="${INK}"/><text x="${X(v)}" y="${base + 19}" text-anchor="middle" font-size="12" fill="${GREY}">${v}</text>`; });
    if (t > -1 && t < 101) g += `<line x1="${X(t)}" y1="8" x2="${X(t)}" y2="${base + 6}" stroke="#d62828" stroke-width="2.5" stroke-dasharray="7 5"/>`;
    if (labels) {
      const lab = (txt, x, y, c) => `<text x="${X(x)}" y="${y}" text-anchor="middle" font-size="${small ? 13 : 15}" font-weight="700" fill="${c}">${txt}</text>`;
      const h0 = Y(w0 * pdf(m0, m0, s)), h1 = Y(w1 * pdf(m1, m1, s));
      g += lab('sains', m0, h0 - 8, SANE) + lab('malades', m1, Math.max(h1 - 8, 14), SICK);
    }
    return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${small ? 300 : 520}px;display:block;margin:0 auto" role="img" aria-label="Deux courbes : valeurs du test chez les sains et chez les malades, avec un seuil">${g}</svg>`;
  }
  const zoneKey = `<div style="display:flex;flex-wrap:wrap;gap:6px 16px;justify-content:center;font-size:14px;color:${GREY};margin-top:4px">
    <span><i style="display:inline-block;width:14px;height:12px;background:${ZC.TN};vertical-align:-1px"></i> VN : sain, test −</span>
    <span><i style="display:inline-block;width:14px;height:12px;background:repeating-linear-gradient(45deg,${ZC.FP} 0 3px,#fff 3px 6px);vertical-align:-1px"></i> FP : sain, test +</span>
    <span><i style="display:inline-block;width:14px;height:12px;background:repeating-linear-gradient(-45deg,${ZC.FN} 0 3px,#fff 3px 6px);vertical-align:-1px"></i> FN : malade, test −</span>
    <span><i style="display:inline-block;width:14px;height:12px;background:${ZC.TP};vertical-align:-1px"></i> VP : malade, test +</span></div>`;
  /* Tableau 2 × 2 aux couleurs des zones, en % de chaque groupe. */
  function zoneTable(r) {
    const c = (bg, txt, hatch) => `<td style="padding:8px 14px;text-align:center;font-weight:700;border:2px solid #fff;background:${hatch ? `repeating-linear-gradient(${hatch},${bg}33 0 4px,#fff 4px 8px)` : bg}">${txt}</td>`;
    return `<table style="border-collapse:collapse;margin:0 auto;font-size:clamp(14px,3.6vw,17px)"><tr><th></th><th style="padding:4px 12px;color:${SICK}">malade</th><th style="padding:4px 12px;color:${SANE}">sain</th></tr>
      <tr><th style="padding:4px 10px;text-align:right">test +</th>${c(ZC.TP, 'VP ' + pct(r.sens))}${c(ZC.FP, 'FP ' + pct(1 - r.spec), '45deg')}</tr>
      <tr><th style="padding:4px 10px;text-align:right">test −</th>${c(ZC.FN, 'FN ' + pct(1 - r.sens), '-45deg')}${c(ZC.TN, 'VN ' + pct(r.spec))}</tr></table>`;
  }
  /* Petit graphique : un point sur une courbe paramétrée par le seuil. */
  function miniPlot(pts, cur, xl, yl, diag, fill) {
    const S = 170, P = 30, X = v => P + v * S, Y = v => P + S - v * S;
    let g = `<rect x="${P}" y="${P}" width="${S}" height="${S}" fill="#fff" stroke="#cfd6df"/>`;
    if (fill) g += `<path d="M${X(0)},${Y(0)}${pts.map(([a, b]) => `L${X(a).toFixed(1)},${Y(b).toFixed(1)}`).join('')}L${X(1)},${Y(0)}Z" fill="${TEAL}" fill-opacity=".14"/>`;
    if (diag) g += `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(1)}" y2="${Y(1)}" stroke="#9aa3ad" stroke-dasharray="5 4"/>`;
    g += `<path d="${pts.map(([a, b], i) => (i ? 'L' : 'M') + X(a).toFixed(1) + ',' + Y(b).toFixed(1)).join('')}" fill="none" stroke="${TEAL}" stroke-width="2.5"/>`;
    if (cur) g += `<circle cx="${X(cur[0])}" cy="${Y(cur[1])}" r="7" fill="#d62828" stroke="#fff" stroke-width="2"/>`;
    g += `<text x="${X(.5)}" y="${P + S + 22}" text-anchor="middle" font-size="13" fill="${INK}">${xl}</text><text transform="translate(${P - 12},${Y(.5)}) rotate(-90)" text-anchor="middle" font-size="13" fill="${INK}">${yl}</text>`;
    g += `<text x="${X(0)}" y="${P + S + 12}" text-anchor="middle" font-size="10" fill="${GREY}">0</text><text x="${X(1)}" y="${P + S + 12}" text-anchor="middle" font-size="10" fill="${GREY}">1</text><text x="${P - 4}" y="${Y(1) + 4}" text-anchor="end" font-size="10" fill="${GREY}">1</text>`;
    return `<svg viewBox="0 0 ${S + P + 12} ${S + P + 32}" style="width:100%;max-width:220px;display:block;margin:0 auto">${g}</svg>`;
  }
  const rocPts = (m0, m1, s) => { const a = []; for (let t = 130; t >= -30; t -= 1) { const r = rates(t, m0, m1, s); a.push([1 - r.spec, r.sens]); } return a; };
  const GRADE = a => (a = Math.round(a * 100) / 100, a >= .9 ? 'excellent' : a >= .8 ? 'bon' : a >= .7 ? 'passable' : a >= .6 ? 'médiocre' : 'échec : le hasard');

  /* Diapo : déplacer le seuil, lire la sensibilité et la spécificité. */
  function thresholdSlide() {
    return {title: 'Déplacer le seuil', free: true, prompt: 'Déplacez le seuil rouge. Que gagne-t-on, que perd-on ? Allez jusqu’aux deux bouts.', render(ctx) {
      ctx.visual.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:22px;align-items:center;justify-content:center"><div style="flex:1 1 380px;max-width:540px"><div data-fig></div>${zoneKey}<div data-ctl style="margin-top:8px"></div></div>
        <div style="flex:0 1 330px;font-size:clamp(15px,3.6vw,17px);line-height:1.6"><div data-tab></div><div data-read style="margin-top:10px"></div></div></div>`;
      const q = k => ctx.visual.querySelector(k);
      const draw = t => {
        const r = rates(t, 35, 65, 10);
        q('[data-fig]').innerHTML = curvesSvg({t}); q('[data-tab]').innerHTML = zoneTable(r);
        const msg = t <= 10 ? `<b style="color:${ORANGE}">Tout le monde est « positif ».</b> Aucun malade raté, mais le test ne distingue plus rien : inutile de le faire passer.`
          : t >= 90 ? `<b style="color:${ORANGE}">Tout le monde est « négatif ».</b> Aucun sain inquiété, mais on renvoie tous les malades chez eux.`
          : 'Seuil vers la droite : spécificité ↑, sensibilité ↓. Vers la gauche : l’inverse.';
        q('[data-read]').innerHTML = `<div>Sensibilité  = VP / malades = <b style="color:${SICK}">${pct(r.sens)}</b></div><div>Spécificité = VN / sains = <b style="color:${SANE}">${pct(r.spec)}</b></div><p style="margin:8px 0 0">${msg}</p>`;
      };
      const vals = []; for (let t = 0; t <= 100; t += 5) vals.push(t);
      ctx.slider({label: 'Seuil', values: vals, value: 50, format: v => String(v), onInput: draw, into: q('[data-ctl]')});
      draw(50);
    }};
  }

  /* Diapo : la même balance, tracée de deux façons ; la 2e est la courbe ROC. */
  function flipSlide() {
    return {title: 'De la balance à la courbe ROC', free: true, prompt: 'Le point rouge, c’est le seuil. Pourquoi met-on 1 − spécificité en abscisse ?', render(ctx) {
      const spPts = [], m0 = 35, m1 = 65, s = 10;
      for (let t = 130; t >= -30; t -= 1) { const r = rates(t, m0, m1, s); spPts.push([r.spec, r.sens]); }
      const roc = rocPts(m0, m1, s);
      ctx.visual.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:center"><div style="flex:1 1 340px;max-width:440px"><div data-fig></div><div data-ctl style="margin-top:6px"></div></div>
        <div style="flex:0 1 220px"><div data-a></div><p style="text-align:center;margin:2px 0 0;font-size:14px;color:${GREY}">une monte, l’autre descend</p></div>
        <div style="flex:0 1 220px"><div data-b></div><p style="text-align:center;margin:2px 0 0;font-size:14px;color:${TEAL};font-weight:700">courbe ROC : elles montent ensemble</p></div></div>
        <div data-read style="text-align:center;margin-top:10px;font-size:clamp(15px,3.6vw,17px)"></div>`;
      const q = k => ctx.visual.querySelector(k);
      const draw = t => {
        const r = rates(t, m0, m1, s);
        q('[data-fig]').innerHTML = curvesSvg({t, small: true});
        q('[data-a]').innerHTML = miniPlot(spPts, [r.spec, r.sens], 'spécificité', 'sensibilité');
        q('[data-b]').innerHTML = miniPlot(roc, [1 - r.spec, r.sens], '1 − spécificité (FPR)', 'sensibilité (TPR)', true);
        q('[data-read]').innerHTML = `Seuil ${t} : sensibilité <b>${pct(r.sens)}</b>, spécificité <b>${pct(r.spec)}</b>, donc 1 − spécificité = <b style="color:${ORANGE}">${pct(1 - r.spec)}</b> = la zone hachurée des sains (faux positifs).`;
      };
      const vals = []; for (let t = 10; t <= 90; t += 5) vals.push(t);
      ctx.slider({label: 'Seuil', values: vals, value: 50, format: v => String(v), onInput: draw, into: q('[data-ctl]')});
      draw(50);
    }};
  }

  /* Diapo : plus les courbes se séparent, plus l'AUC grandit. Écarts choisis pour AUC 0,5 / 0,7 / 0,8 / 0,9 / 0,98. */
  const GAPS = [0, 7.4, 11.9, 18.1, 30];
  function separationSlide() {
    return {title: 'Plus les courbes se séparent, plus l’AUC grandit', free: true, prompt: 'Quatre tests pour la même maladie. Lequel choisiriez-vous ?', render(ctx) {
      ctx.visual.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:22px;align-items:center;justify-content:center"><div style="flex:1 1 360px;max-width:500px"><div data-fig></div><div data-ctl style="margin-top:8px"></div></div>
        <div style="flex:0 1 240px"><div data-roc></div><div data-read style="text-align:center;font-size:clamp(16px,3.8vw,19px);margin-top:4px"></div></div>
        <div style="flex:0 1 230px">${table(['AUC', 'Test'], [['0,9 – 1', 'excellent'], ['0,8 – 0,9', 'bon'], ['0,7 – 0,8', 'passable'], ['0,6 – 0,7', 'médiocre'], ['0,5 – 0,6', 'échec']])}</div></div>`;
      const q = k => ctx.visual.querySelector(k);
      const draw = k => {
        const d = GAPS[k], m0 = 50 - d / 2, m1 = 50 + d / 2, a = aucOf(d, 10);
        q('[data-fig]').innerHTML = curvesSvg({t: -5, m0, m1, zones: false});
        q('[data-roc]').innerHTML = miniPlot(rocPts(m0, m1, 10), null, '1 − spécificité', 'sensibilité', true, true);
        q('[data-read]').innerHTML = `AUC ≈ <b style="color:${TEAL}">${fr2(a)}</b> · ${GRADE(a)}`;
      };
      ctx.slider({label: 'Écart entre les courbes', values: GAPS.map((_, i) => i), value: 3, format: i => ['aucun', 'faible', 'moyen', 'grand', 'énorme'][i], onInput: draw, into: q('[data-ctl]')});
      draw(3);
    }};
  }
  /* Trois tests à associer à leurs courbes ROC (quiz). */
  const MATCH = {tests: [['A', 30], ['B', 0], ['C', 11.9]], rocs: [['1', 30], ['2', 11.9], ['3', 0]]};
  const matchFig = () => `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,190px));gap:4px 18px;justify-content:center;align-items:end">` +
      MATCH.tests.map(([n, d]) => `<div style="text-align:center"><b style="font-size:20px">${n}</b>${curvesSvg({t: -5, m0: 50 - d / 2, m1: 50 + d / 2, zones: false, labels: false, small: true})}</div>`).join('') +
      MATCH.rocs.map(([n, d]) => `<div style="text-align:center;margin-top:8px"><b style="font-size:20px">${n}</b>${miniPlot(rocPts(50 - d / 2, 50 + d / 2, 10), null, 'FPR', 'TPR', true, true)}</div>`).join('') + `</div>`;

  /* Diapo : d'où vient le nom « ROC » ? Un écran radar, des avions et du bruit. */
  function radarSvg() {
    const c = 110, R = 96; let g = `<circle cx="${c}" cy="${c}" r="${R}" fill="#0b3b36"/>`;
    [32, 64, 96].forEach(r => { g += `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="#2f8f80" stroke-width="1"/>`; });
    g += `<line x1="${c}" y1="${c - R}" x2="${c}" y2="${c + R}" stroke="#2f8f80"/><line x1="${c - R}" y1="${c}" x2="${c + R}" y2="${c}" stroke="#2f8f80"/><path d="M${c},${c} L${c + R},${c} A${R},${R} 0 0,0 ${c + R * Math.cos(.6)},${c - R * Math.sin(.6)} Z" fill="#5eead4" fill-opacity=".25"/>`;
    [[60, 52, 1], [150, 70, 1], [140, 150, 1]].forEach(([x, y]) => { g += `<circle cx="${x}" cy="${y}" r="6" fill="#5eead4"/>`; });
    [[80, 140], [52, 100], [128, 40], [170, 118], [100, 170]].forEach(([x, y]) => { g += `<circle cx="${x}" cy="${y}" r="3" fill="#5eead4" fill-opacity=".55"/>`; });
    return `<svg viewBox="0 0 220 220" style="width:min(100%,240px);display:block;margin:0 auto" role="img" aria-label="Écran radar : trois avions et des échos de bruit">${g}</svg><p style="text-align:center;margin:4px 0 0;font-size:14px;color:${GREY}">gros points : avions · petits : bruit</p>`;
  }

  /* Diapo : maladie rare. Sensibilité et spécificité ne bougent pas ; la précision s'effondre. */
  const PREVS = [.5, .2, .1, .05, .01];
  function rareSlide() {
    return {title: 'Et si la maladie est rare ?', free: true, prompt: 'Même test, même seuil 50. On réduit la part de malades. Qu’est-ce qui change ?', render(ctx) {
      ctx.visual.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:22px;align-items:center;justify-content:center"><div style="flex:1 1 380px;max-width:520px"><div data-fig></div><div data-ctl style="margin-top:8px"></div></div>
        <div style="flex:0 1 360px;font-size:clamp(15px,3.6vw,17px);line-height:1.6"><div data-read></div></div></div>`;
      const q = k => ctx.visual.querySelector(k), r = rates(50, 35, 65, 10);
      const draw = k => {
        const p = PREVS[k], n1 = 1000 * p, n0 = 1000 - n1, tp = r.sens * n1, fp = (1 - r.spec) * n0, prec = tp / (tp + fp);
        q('[data-fig]').innerHTML = curvesSvg({t: 50, w0: 1 - p, w1: p});
        q('[data-read]').innerHTML = `<p style="margin:0 0 6px">Sur 1 000 personnes : <b>${fr(n1, 0)}</b> malades, <b>${fr(n0, 0)}</b> sains.</p>` +
          table(['', 'valeur'], [['Sensibilité (rappel)', pct(r.sens)], ['Spécificité', pct(r.spec)], [`Précision = VP / (VP + FP)`, `<b style="color:${prec < .5 ? ORANGE : TEAL}">${pct(prec)}</b>`], ['Accuracy de « tout négatif »', pct(1 - p)]]) +
          `<p style="margin:8px 0 0">${prec < .5 ? `Parmi les tests positifs, <b>${pct(1 - prec)}</b> sont des fausses alertes : ${fr(fp, 0)} FP contre ${fr(tp, 0)} VP.` : 'Sensibilité et spécificité se lisent dans chaque courbe séparément : elles ne dépendent pas de la part de malades.'}</p>`;
      };
      ctx.slider({label: 'Part de malades', values: PREVS.map((_, i) => i), value: 0, format: i => fr(PREVS[i] * 100, 0) + ' %', onInput: draw, into: q('[data-ctl]')});
      draw(0);
    }};
  }

  /* Effectifs par classe de l’exemple à 45 exemples. */
  function barSvg() {
    const W = 230, H = 170, bw = 36;
    let g = SUP.map((s, k) => `<rect x="${20 + k * 52}" y="${145 - s * 8}" width="${bw}" height="${s * 8}" rx="4" fill="${k === 1 ? ORANGE : TEAL}"/><text x="${20 + k * 52 + bw / 2}" y="${139 - s * 8}" text-anchor="middle" font-size="13" font-weight="700">${s}</text><text x="${20 + k * 52 + bw / 2}" y="162" text-anchor="middle" font-size="14">${CLS[k]}</text>`).join('');
    return `<svg viewBox="0 0 ${W} ${H}" style="width:min(100%,240px);display:block;margin:0 auto" role="img" aria-label="Effectifs par classe : A 15, B 5, C 10, D 15">${g}</svg>`;
  }

  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const py = s => code(esc(s));
  const out = s => `<pre style="margin:8px 0 0;font-size:clamp(12px,3.2vw,14px);line-height:1.45;background:#fff;border:1px solid #e5e7eb;border-radius:10px;padding:10px 14px;white-space:pre-wrap;word-break:break-word;color:${GREY}">${esc(s)}</pre>`;
  const cap = t => `<p style="text-align:center;margin:8px 0 0;font-size:15px;color:${GREY}">${t}</p>`;
  /* Matrice de corrélation de Pearson (figure du cours redessinée) : triangle inférieur, une seule teinte, plus foncé = plus corrélé.
     Cadres : variable 1 peu liée à la cible (rouille), variables 2 et 3 redondantes (mauve). */
  function pearsSvg() {
    const names = ['cible', 'variable 1', 'variable 2', 'variable 3'];
    const R = {'1,0': .3, '2,0': .7, '3,0': .8, '2,1': .4, '3,1': .2, '3,2': .6};
    const C = 92, X0 = 112, Y0 = 16, mix = t => { const a = [255, 255, 255], b = [138, 79, 140]; return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`; };
    let g = '';
    for (let i = 1; i < 4; i++) for (let j = 0; j < i; j++) {
      const r = R[i + ',' + j], x = X0 + j * C, y = Y0 + (i - 1) * C;
      g += `<rect x="${x + 3}" y="${y + 3}" width="${C - 6}" height="${C - 6}" rx="10" fill="${mix(r * .95)}"/>`;
      g += `<text x="${x + C / 2}" y="${y + C / 2 + 8}" text-anchor="middle" font-size="24" font-weight="700" fill="${r >= .55 ? '#fff' : INK}">${fr(r, 1)}</text>`;
    }
    const box = (i, j, c) => `<rect x="${X0 + j * C}" y="${Y0 + (i - 1) * C}" width="${C}" height="${C}" rx="12" fill="none" stroke="${c}" stroke-width="3.5"/>`;
    g += box(1, 0, ORANGE) + box(3, 2, TEAL);
    for (let i = 1; i < 4; i++) g += `<text x="${X0 - 12}" y="${Y0 + (i - 1) * C + C / 2 + 6}" text-anchor="end" font-size="17" fill="${INK}">${names[i]}</text>`;
    for (let j = 0; j < 3; j++) g += `<text x="${X0 + j * C + C / 2}" y="${Y0 + 3 * C + 24}" text-anchor="middle" font-size="17" fill="${INK}">${names[j]}</text>`;
    const lx = X0, ly = Y0 + 3 * C + 50, lw = 3 * C;
    g += `<defs><linearGradient id="pearsScale"><stop offset="0" stop-color="${mix(0)}"/><stop offset="1" stop-color="${mix(.95)}"/></linearGradient></defs>`;
    g += `<rect x="${lx}" y="${ly}" width="${lw}" height="12" rx="6" fill="url(#pearsScale)" stroke="#e5e7eb"/><text x="${lx}" y="${ly + 30}" font-size="14" fill="${GREY}">0 : aucun lien</text><text x="${lx + lw}" y="${ly + 30}" text-anchor="end" font-size="14" fill="${GREY}">1 : lien parfait</text>`;
    return `<svg viewBox="0 0 ${X0 + 3 * C + 10} ${ly + 40}" style="width:100%;max-width:420px;display:block;margin:0 auto" role="img" aria-label="Corrélations de Pearson : cible–variable 1 : 0,3 ; cible–variable 2 : 0,7 ; cible–variable 3 : 0,8 ; variable 1–variable 2 : 0,4 ; variable 1–variable 3 : 0,2 ; variable 2–variable 3 : 0,6">${g}</svg>`;
  }

  const etape = (src, alt) => slide('Où en est-on dans le cycle ?', () => fig(src, alt, 62));

  const chapters = [
    /* ================= 1. Cycle de vie ================= */
    {title: 'Cycle de vie du Machine Learning', minutes: 5, question: 'Pourquoi un modèle n’est-il jamais terminé ?', steps: [
      slide('Réflexion', () => cols(fig('pont.jpg', 'Un pont effondré au milieu, au-dessus d’une voie d’eau', 52),
        block('À votre avis', ul(['Un pont s’effondre-t-il parce que la dernière vis était mal choisie ?', 'À quelle étape les erreurs coûtent-elles le plus cher ?']), 'keep'), 1.2, .8)),
      slide('Du génie civil au Machine Learning', () => `<div style="max-width:720px;margin:0 auto">` + big(ul(['Le Machine Learning est une discipline d’<b>ingénierie</b>.', 'Les modèles échouent rarement à cause de l’algorithme.', 'Ils échouent à cause du <b>processus</b> : avant, pendant ou après l’entraînement.'])) +
        `<div style="margin-top:16px">${block('Pourquoi un cycle ?', ul(['Les données évoluent.', 'Les utilisateurs changent.', 'Les objectifs métier changent.']) + '<p style="margin:8px 0 0"><b>Un modèle n’est jamais terminé.</b></p>', 'keep')}</div></div>`),
      slide('Le cycle de vie', () => fig('cyc.png', 'Le cycle : problème métier, objectifs, collecte et préparation des données, feature engineering, entraînement, évaluation, déploiement, mise en service, suivi, maintenance, avec des retours en arrière', 60) +
        cap('Flèches en pointillé : retours en arrière. Le suivi renvoie vers les données, l’évaluation vers l’entraînement.'))
    ]},

    /* ================= 2. Préparation des données ================= */
    {title: 'Préparation des données', minutes: 19, question: 'Des données propres, bien découpées, avec les bonnes variables.', steps: [
      etape('cyc1.png', 'Le cycle de vie, étape « collecte et préparation des données » mise en évidence'),
      slide('Questions clés sur les données', () => `<div style="max-width:780px;margin:0 auto">` + block('Avant de modéliser', ul(['<b>Accessibilité</b> : aspects légaux, éthiques, coûts, confidentialité.', '<b>Taille</b> : données suffisantes ? évolution dans le temps ?',
          '<b>Utilisabilité</b> : qualité, valeurs manquantes, doublons, biais, données obsolètes.', '<b>Fiabilité</b> : qualité des labels, labels directs ou indirects, labels retardés.'])) + `</div>`),
      slide('Problèmes courants : la fuite de données', () => cols(fig('leak.png', 'Ligne du temps : à gauche l’information disponible au moment de la prédiction, à droite l’information non disponible ; une flèche « contamination » va de droite à gauche', 40),
        block('Data leakage', 'Le modèle apprend avec une information qu’il <b>n’aura pas</b> au moment de prédire.', 'warn') +
        block('Aussi', ul(['<b>Partitionnement</b> : mauvais ratio entraînement / validation / test.', '<b>Valeurs manquantes</b> : suppression ou imputation inadaptée.'])), 1.1, .9)),
      slide('Qualité et équilibre des données', () => cols(fig('aug.jpg', 'Une photo de camionnette déclinée en six versions : originale, retournée, tournée, recadrée, couleurs changées, bruit ajouté', 34) + cap('<b>Augmentation</b> : enrichir le jeu d’entraînement.'),
        fig('samp.png', 'Sur-échantillonnage : la petite classe est copiée jusqu’à la taille de la grande. Sous-échantillonnage : la grande classe est réduite à la taille de la petite', 34) + cap('<b>Classes déséquilibrées</b> : sur- ou sous-échantillonner, ou pondérer les classes.'))),
      slide('Sélection des variables', () => cols(fig('featse.png', 'Une matrice X de 5 lignes et 10 colonnes ; la sélection garde 3 colonnes : X_new de taille 5 × 3', 34) +
          block('Pourquoi ?', ul(['Réduire la dimension.', 'Mieux généraliser, mieux interpréter.', 'Supprimer les variables redondantes ou inutiles.'])),
        block('Trois familles', ul(['<b>Filtre</b> : corrélation ou test statistique, avant le modèle.', '<b>Wrapper</b> : on ajoute ou retire des variables, un modèle juge.', '<b>Intégrée</b> (embedded) : la sélection se fait dans le modèle.']), 'keep'))),
      slide('Méthodes de sélection des variables', () => fig('methods.png', 'Arbre des méthodes. Non supervisées : variables incomplètes, très colinéaires, de variance quasi nulle. Supervisées : wrappers (forward, backward, élimination récursive), filtres (Pearson, Kendall, Spearman, Chi2, information mutuelle, F-score, point-bisériale), intégrées (Lasso, auto-encodeur)', 64)),
      slide('Méthodes wrapper', () => cols(big('<p style="margin:0 0 8px">Une méthode <b>wrapper</b> évalue des sous-ensembles de variables avec un <b>modèle prédictif</b>.</p>' +
          ul(['Elle « enveloppe » un modèle autour de la sélection.', 'Elle garde les variables qui donnent la meilleure performance.'])),
        fig('hehe.jpg', 'Des arbres entièrement emballés dans de la toile', 40) + cap('Forêt aléatoire enveloppée ⌣̈'), 1, .9)),
      slide('Wrapper : forward search', () => cols(block('Algorithme', ol(['Commencer avec <b>aucune</b> variable.', '<b>Ajouter</b> la plus utile à chaque étape.', 'S’arrêter au nombre voulu.'])) +
          block('Attention', 'On peut rester « bloqué » par un mauvais choix fait plus tôt.', 'warn'),
        py(`from sklearn.feature_selection \\
    import SequentialFeatureSelector

forward = SequentialFeatureSelector(
    model,
    n_features_to_select=5,
    direction='forward')
forward.fit(X_train, y_train)`) + out(`# Churn : 30 variables
Selected forward: ['MonthlyCharges', 'TotalCharges', 'SeniorCitizen_Yes', 'OnlineBackup_Yes', 'TechSupport_Yes']
Accuracy (5 variables) : 0.802 | (30 variables) : 0.808
Feature selection time : 27.9 s`), .7, 1.4)),
      quiz('Wrapper : backward search', () => cols(block('Algorithme', ol(['Commencer avec <b>toutes</b> les variables.', '<b>Retirer</b> la moins utile à chaque étape.', 'S’arrêter au nombre voulu.'])),
        py(`backward = SequentialFeatureSelector(
    model,
    n_features_to_select=5,
    direction='backward')
backward.fit(X_train, y_train)`) + out(`Selected backward: ['tenure', 'PhoneService_Yes', 'MultipleLines_Yes', 'InternetService_Fiber optic', 'PaperlessBilling_Yes']
Accuracy (5 variables) : 0.801 | (30 variables) : 0.808
Feature selection time : 202.5 s`), .7, 1.4),
        'Même accuracy ou presque, mais 202 s de sélection contre 28 s en forward. Pourquoi ?', [
          {text: 'Le backward teste plus de modèles, et sur beaucoup de variables', right: true, why: 'Oui : de 30 à 5 variables, il faut 25 étapes et, à chacune, un modèle par variable à retirer (30 + 29 + … + 6 = 450 modèles), presque tous à 20 variables ou plus. Le forward : 30 + 29 + 28 + 27 + 26 = 140 petits modèles.'},
          {text: 'Le backward utilise un modèle plus lent', why: 'Non : même modèle (<code>model</code>) dans les deux cas. C’est le nombre et la taille des modèles testés qui changent.'},
          {text: 'Le backward choisit de meilleures variables, donc il calcule plus', why: 'Ses variables ne sont pas meilleures : accuracy 0,801 contre 0,802.'}]),
      slide('Méthodes filtre', () => cols(big('<p style="margin:0 0 8px">Une méthode <b>filtre</b> ne dépend d’aucun modèle : elle s’applique pendant le prétraitement.</p>' +
          ul(['On mesure le lien statistique entre chaque variable et la cible.', 'On garde les variables les plus liées.'])),
        table(['Cible ∼ variable', 'Méthode'], [['numérique ∼ numérique', 'corrélation de Pearson'], ['numérique ∼ catégorielle', 'ANOVA'], ['catégorielle ∼ catégorielle', 'V de Cramér, χ²'], ['binaire ∼ numérique', 'point-bisériale'], ['multiclasse ∼ numérique', 'ratio η, ANOVA']]), .9, 1.1)),
      slide('Filtre : corrélation de Pearson', () => cols(pearsSvg(),
        block('Peu liée à la cible', '<b>Variable 1</b> : 0,3 avec la cible : on peut la retirer.', 'warn') +
        block('Redondante', '<b>Variable 2</b> : 0,6 avec la variable 3, qui est plus liée à la cible (0,8 contre 0,7) : on peut retirer la variable 2.'), 1, 1)),
      slide('Filtre : corrélation point-bisériale', () => cols(fig('biser.png', 'Corrélation point-bisériale avec le churn : tenure environ −0,35, MonthlyCharges environ +0,19, TotalCharges environ −0,2', 46),
        big(ul(['<i>tenure</i> : lien le plus fort avec le churn (−0,3) : les clients anciens partent moins.', 'Des frais mensuels plus élevés augmentent le churn.', '<i>TotalCharges</i> ≈ <i>tenure</i> × <i>MonthlyCharges</i> : redondante, on peut la retirer.'])))),
      slide('Filtre : ANOVA (F-test)', () => `<div style="max-width:760px;margin:0 auto">` + block('Intuition', 'Une bonne variable <b>sépare les classes</b> : moyennes de classes éloignées, et chaque classe resserrée autour de sa moyenne.') +
        block('Score F', '\\[F=\\frac{\\text{variance inter-classe}}{\\text{variance intra-classe}}\\]Plus <b>F</b> est grand, mieux la variable sépare les classes.', 'keep') + `</div>`),
      slide('ANOVA sur les iris', () => cols(fig('iris.png', 'Nuages de points croisés des quatre mesures des iris, colorés par espèce ; les mesures du pétale séparent nettement les trois espèces', 52),
        table(['Variable', 'F', 'p-value'], [['longueur du pétale', '1180,16', '\\(2{,}86\\times10^{-91}\\)'], ['largeur du pétale', '960,01', '\\(4{,}17\\times10^{-85}\\)'], ['longueur du sépale', '119,26', '\\(1{,}67\\times10^{-31}\\)'], ['largeur du sépale', '49,16', '\\(4{,}49\\times10^{-17}\\)']]) +
        `<div style="margin-top:14px">${block('À retenir', 'Les deux meilleures variables : <b>longueur</b> et <b>largeur du pétale</b>.', 'keep')}</div>`)),
      slide('Régularisation', () => `<div style="max-width:780px;margin:0 auto">` + block('Principe', 'Pénaliser la taille des coefficients pour éviter le surapprentissage :\\[\\min_{\\beta}\\ \\Big(\\sum_i (y_i-\\hat y_i)^2+\\lambda\\,P(\\beta)\\Big)\\]') +
        block('Trois pénalités', ul(['<b>Ridge</b> (L2) : \\(P(\\beta)=\\sum_j\\beta_j^2\\) : rétrécit les coefficients, sans en annuler.', '<b>Lasso</b> (L1) : \\(P(\\beta)=\\sum_j|\\beta_j|\\) : met certains coefficients <b>exactement à zéro</b>.', '<b>Elastic Net</b> : L1 + L2.']), 'keep') + `</div>`),
      slide('Ridge (L2) et Lasso (L1)', () => cols(block('Ridge', '\\[\\frac1n\\sum_{i=1}^{n}(y_i-X_i\\beta)^2+\\lambda\\sum_{j=1}^{p}\\beta_j^2\\]' + ul(['Coefficients rétrécis, <b>jamais nuls</b> : pas de sélection.', 'Réduit la variance ; utile en cas de colinéarité.'])),
        block('Lasso', '\\[\\frac1n\\sum_{i=1}^{n}(y_i-X_i\\beta)^2+\\lambda\\sum_{j=1}^{p}|\\beta_j|\\]' + ul(['Certains coefficients <b>exactement nuls</b>.', 'Sélection automatique des variables : modèle parcimonieux.']), 'keep'))),
      quiz('Exemple : les manchots', () => cols(table(['Variable', 'Logistique', 'Ridge', 'Lasso'], [['bill_length_mm', '3,858', '1,606', '2,110'], ['bill_depth_mm', '−0,795', '−0,236', '0,000'], ['flipper_length_mm', '0,187', '0,318', '0,000'], ['body_mass_g', '−0,679', '−0,262', '−0,005']]),
        fig('geom.png', 'À gauche, L1 : les ellipses de la perte touchent le losange sur un coin, donc un coefficient est nul. À droite, L2 : elles touchent le cercle ailleurs, aucun coefficient nul', 34) + cap('L1 : le losange a des coins sur les axes. L2 : le cercle n’en a pas.'), 1.1, .9),
        'Quelles variables le Lasso a-t-il retirées ?', [
          {text: 'body_mass_g, car son coefficient est le plus petit', why: '−0,005 est petit mais pas nul : la variable reste dans le modèle.'},
          {text: 'Aucune : il a seulement rétréci les coefficients', why: 'Ça, c’est Ridge : tous ses coefficients restent non nuls.'},
          {text: 'bill_depth_mm et flipper_length_mm', right: true, why: 'Oui : leurs coefficients valent exactement 0. Le coin du losange L1 annule des coefficients ; le cercle L2 ne le fait jamais.'}]),
      slide('Choisir λ', () => cols(block('Validation croisée', ol(['K-Fold', 'LOOCV', 'Grid Search + CV'])),
        block('Critères d’information', ol(['AIC (Akaike)', 'BIC (bayésien)']) + '<p style="margin:8px 0 0">Aussi pour comparer des modèles : on garde le <b>plus petit</b> AIC ou BIC.</p>', 'keep'))),
      quiz('Exemple : AIC et BIC', () => `<div style="max-width:780px;margin:0 auto">` + big('<p style="margin:0 0 10px">Salaire de départ (k$) selon l’<b>expérience</b> (années) et le <b>niveau d’études</b> (1 à 5). 200 observations, deux régressions linéaires.</p>') +
        table(['', 'variables', 'R²', 'AIC', 'BIC'], [['1', 'études', '0,425', '4778', '4785'], ['2', 'expérience + études', '0,866', '4489', '4498']]) + `</div>`,
        'Quel modèle choisir ?', [
          {text: 'Le modèle 1 : moins de variables, donc AIC et BIC le préfèrent', why: 'AIC et BIC pénalisent chaque variable, mais ici le modèle 2 a quand même les plus petites valeurs.'},
          {text: 'Le modèle 2 : AIC et BIC plus petits malgré la variable en plus', right: true, why: 'Oui : l’expérience améliore tellement l’ajustement (R² 0,425 → 0,866) que la pénalité d’une variable de plus ne compte presque pas.'},
          {text: 'On ne peut pas trancher : il faut le plus grand AIC', why: 'C’est l’inverse : on garde le plus petit AIC ou BIC.'}])
    ]},

    /* ================= 3. Feature engineering ================= */
    {title: 'Feature engineering', minutes: 8, question: 'Transformer les variables pour que le modèle puisse s’en servir.', steps: [
      etape('cyc2.png', 'Le cycle de vie, étape « feature engineering » mise en évidence'),
      slide('Encoder une variable catégorielle', () => cols(fig('dummy.png', 'Encodage ordinal : Excellent, Good, Bad deviennent 3, 2, 1. Encodage one-hot : Red, Green, Yellow deviennent trois colonnes de 0 et de 1 ; la colonne Yellow est supprimée', 46),
        big(ul(['<b>Ordinal</b> : chaque catégorie devient un entier. Seulement s’il y a un <b>ordre</b>.', '<b>One-hot</b> : un vecteur de 0 et de 1 par catégorie.', 'En one-hot, on <b>supprime une colonne</b> pour éviter la redondance (colinéarité).'])), 1.1, .9)),
      slide('Discrétisation', () => cols(fig('bin.png', '25 valeurs d’une variable X découpées en 5 intervalles X1 à X5 de 5 valeurs chacun, qui deviennent 5 nouvelles variables', 30) +
          big(ul(['<b>Binning</b> : remplacer des intervalles de valeurs par des catégories.', 'Utile avec peu de données ; plus facile à interpréter.'])),
        fig('acc.jpg', 'Régression logistique sans discrétisation : frontière linéaire, accuracy 0,89. Avec discrétisation (KBinsDiscretizer) : frontière en escalier, accuracy 0,98', 40) + cap('Même régression logistique : accuracy 0,89 → 0,98 après discrétisation.'))),
      slide('Mise à l’échelle', () => cols(block('Normalisation', 'Valeurs ramenées dans \\([0,1]\\) :\\[X_{\\text{norm}}=\\frac{X-X_{\\min}}{X_{\\max}-X_{\\min}}\\]'),
        block('Standardisation', 'Moyenne 0, écart-type 1 :\\[X_{\\text{std}}=\\frac{X-\\mu}{\\sigma}\\]', 'keep'))),
      slide('Normaliser ou standardiser ?', () => cols(table(['Situation', 'Choix'], [['modèles basés sur la distance', 'normalisation'], ['modèles linéaires / statistiques', 'standardisation'], ['forts outliers', 'standardisation'], ['données déjà bornées (images)', 'normalisation'], ['ACP', 'standardisation']]),
        block('Rappel', 'Thé ou café (TD 3) : sans mise à l’échelle, le volume en mL écrasait la caféine en g.', 'keep'), 1.2, .8))
    ]},

    /* ================= 4. Entraînement ================= */
    {title: 'Entraînement et hyperparamètres', minutes: 5, question: 'Les hyperparamètres ne s’apprennent pas : on les cherche.', steps: [
      etape('cyc3.png', 'Le cycle de vie, étape « entraînement du modèle » mise en évidence'),
      slide('Chercher les hyperparamètres', () => cols(big('<p style="margin:0 0 8px">Les <b>hyperparamètres</b> contrôlent le comportement du modèle.</p>' + ul(['<b>Grid Search</b> : toutes les combinaisons d’une grille.', '<b>Random Search</b> : des combinaisons tirées au hasard ; souvent plus efficace.'])),
        fig('rand.png', 'Grid Search : les points évalués forment une grille régulière. Random Search : les points sont dispersés et plus de valeurs différentes de chaque paramètre sont essayées', 42), .9, 1.1)),
      quiz('Grid Search', () => cols(py(`from sklearn.model_selection \\
    import GridSearchCV
param_grid = {'C': [0.1, 1, 10, 100],
    'gamma': [0.1, 0.01, 0.001],
    'kernel': ['linear', 'rbf']}

grid = GridSearchCV(svm_model,
    param_grid, cv=5)
grid.fit(X_train, y_train)
print(grid.best_params_)`) + out(`{'C': 1, 'gamma': 0.1, 'kernel': 'linear'}`),
        table(['C', 'gamma', 'kernel', 'accuracy'], [['0,1', '0,1', 'linear', '0,950'], ['0,1', '0,1', 'rbf', '0,700'], ['1', '0,1', 'linear', '<b>0,983</b>'], ['1', '0,1', 'rbf', '0,933'], ['1', '0,001', 'rbf', '0,367'], ['10', '0,1', 'rbf', '0,967'], ['…', '…', '…', '…']]), 1.5, .7),
        'Avec une validation croisée à 5 plis, combien d’entraînements ?', [
          {text: '24', why: '24 combinaisons (4 × 3 × 2), mais chacune est entraînée 5 fois.'},
          {text: '9', why: '4 + 3 + 2 = 9 : on n’additionne pas, on multiplie les choix.'},
          {text: '120', right: true, why: 'Oui : 4 × 3 × 2 = 24 combinaisons, × 5 plis = 120 entraînements (plus un dernier sur tout X_train).'}]),
      slide('Random Search', () => cols(py(`from sklearn.model_selection \\
    import RandomizedSearchCV
param_dist = {'C': [0.1, 1, 10, 100],
    'gamma': [0.1, 0.01, 0.001],
    'kernel': ['linear', 'rbf']}

search = RandomizedSearchCV(svm_model,
    param_dist, n_iter=5, random_state=1)
search.fit(X_train, y_train)
print(search.best_params_)`) + out(`{'kernel': 'rbf', 'gamma': 0.1, 'C': 10}`),
        table(['C', 'gamma', 'kernel', 'accuracy'], [['10', '0,1', 'rbf', '<b>0,975</b>'], ['100', '0,1', 'linear', '0,933'], ['0,1', '0,01', 'rbf', '0,692'], ['10', '0,01', 'linear', '0,958'], ['100', '0,01', 'linear', '0,933']]) + cap('5 combinaisons sur 24.'), 1.5, .7))
    ]},

    /* ================= 5. Évaluation : régression ================= */
    {title: 'Évaluer un modèle', minutes: 5, question: 'Une métrique encode une priorité.', steps: [
      etape('cyc4.png', 'Le cycle de vie, étape « évaluation du modèle » mise en évidence'),
      slide('Hors ligne ou en ligne', () => `<div style="max-width:860px;margin:0 auto">${table(['', 'Hors ligne (offline)', 'En ligne (online)'], [['Où', 'données historiques (train / validation / test)', 'en production, données réelles'], ['Comment', 'métriques : accuracy, précision, rappel, RMSE…', 'expériences : tests A/B'], ['Mesure', 'rapide, contrôlée, mais loin des vrais usages', 'l’impact réel : clics, conversions, revenus']])}</div>`),
      slide('Pas « juste un score »', () => cols(fig('metrique-question.png', 'Le patient a-t-il le paludisme ? FP : on lui annonce le paludisme alors qu’il ne l’a pas. FN : on lui annonce qu’il ne l’a pas alors qu’il l’a. Lequel coûte le plus ?', 36) +
          fig('fp-fn.png', 'Faux positif : une transaction bloquée à tort. Faux négatif : une fraude non détectée', 26),
        block('Une métrique encode une priorité', ul(['Coût d’un FP contre coût d’un FN, robustesse aux outliers…', 'Mauvaise métrique : modèle « excellent » sur papier, inutile en pratique.'])) +
        block('Exemple', '99 % de négatifs : le modèle « toujours négatif » a <b>99 %</b> d’accuracy… et détecte <b>0 %</b> des positifs.', 'warn'), 1, 1)),
      slide('Régression : MSE et RMSE', () => cols(block('MSE', '\\[\\text{MSE}=\\frac1n\\sum_{i=1}^{n}\\big(f(x_i)-y_i\\big)^2\\]Moyenne des carrés des erreurs : les grandes erreurs pèsent lourd.'),
        block('RMSE', '\\[\\text{RMSE}=\\sqrt{\\text{MSE}}\\]Même unité que la cible : plus facile à lire.', 'keep'))),
      slide('Coefficient de détermination R²', () => cols(block('R²', '\\[R^2=1-\\frac{\\sum_i (y_i-\\hat y_i)^2}{\\sum_i (y_i-\\bar y)^2}\\]Erreur du modèle / erreur de « toujours prédire la moyenne ».') +
          big(ul(['\\(R^2=1\\) : parfait.', '\\(R^2=0\\) : pas mieux que la moyenne.', '\\(R^2<0\\) : pire que la moyenne.'])),
        block('Rappel', 'Gradient boosting (chapitre 4), les 4 maisons : erreur quadratique moyenne 14 → 5 → 2. Avec la moyenne comme référence, \\(R^2\\) passe de 0 à 0,64 puis 0,86.', 'keep'), 1.1, .9))
    ]},

    /* ================= 6. Courbe ROC (MLF110 CM 7, partie 3) ================= */
    {title: 'Courbe ROC et AUC', minutes: 24, question: 'Comparer des classifieurs sans choisir de seuil.', steps: [
      slide('Un test parfait', () => cols(curvesSvg({t: 50, m0: 25, m1: 78, s: 8}), big(ul(['Un test donne une <b>valeur de 0 à 100</b>. On le fait passer à des sains et à des malades.', 'Seuil à 50 : au-dessus, « positif » ; en dessous, « négatif ».', 'Ici, les deux courbes ne se touchent pas : <b>aucune erreur</b>.'])), 1.2, .9)),
      slide('La réalité : les courbes se chevauchent', () => cols(curvesSvg({t: 50}) + zoneKey, zoneTable(rates(50, 35, 65, 10)) +
          `<div style="margin-top:14px">${block('Deux taux, un par courbe', '\\[\\text{sensibilité}=\\frac{VP}{VP+FN}\\]\\[\\text{spécificité}=\\frac{VN}{VN+FP}\\]Sensibilité : part de la courbe <b>malades</b> à droite du seuil. Spécificité : part de la courbe <b>sains</b> à gauche.')}</div>`, 1.2, 1)),
      thresholdSlide(),
      quiz('Où placer le seuil ?', () => cols(curvesSvg({t: 50}) + zoneKey, block('Deux erreurs, deux coûts', ul(['<b>FN</b> : un malade renvoyé chez lui.', '<b>FP</b> : un sain inquiété, examens en plus.']) + '<p style="margin:8px 0 0">Le bon seuil dépend de l’erreur la plus grave.</p>', 'keep'), 1.2, 1),
        'Dépistage d’une maladie grave ; le traitement est simple et sans danger. Où placer le seuil ?', [
          {text: 'Plutôt à droite : on veut surtout éviter les fausses alertes', why: 'Ce serait le bon choix si le traitement était lourd ou risqué. Ici, rater un malade coûte bien plus cher.'},
          {text: 'Toujours là où les deux courbes se croisent', why: 'Le croisement équilibre les deux erreurs, mais elles n’ont pas le même coût ici.'},
          {text: 'Plutôt à gauche : on accepte des fausses alertes pour ne rater aucun malade', right: true, why: 'Oui : rater un malade est grave, traiter un sain l’est peu. On monte la sensibilité, la spécificité baisse.'}]),
      flipSlide(),
      rocSlide(),
      separationSlide(),
      quiz('Associer chaque test à sa courbe ROC', matchFig, 'Le test C a des courbes qui se chevauchent en partie. Quelle est sa courbe ROC ?', [
          {text: 'Courbe 1', why: 'La courbe 1 colle au coin supérieur gauche : c’est le test A, aux courbes bien séparées.'},
          {text: 'Courbe 2', right: true, why: 'Oui : chevauchement partiel, courbe ROC au-dessus de la diagonale mais loin du coin (AUC ≈ 0,8).'},
          {text: 'Courbe 3', why: 'La courbe 3 est la diagonale : c’est le test B, aux courbes superposées (AUC = 0,5).'}]),
      slide('Lire une courbe ROC', () => cols(rocSvg(7), big(ul(['Chaque seuil de décision donne une paire (FPR, TPR) ; en faisant varier le seuil, on trace la courbe.',
          'Un bon classifieur se rapproche du <b>coin supérieur gauche</b>.', 'La <b>diagonale</b> (45°) représente un classifieur aléatoire : au-dessus, le modèle est utile ; proche d’elle, il est médiocre.'])), .9, 1.1)),
      slide('Pourquoi « ROC » ?', () => cols(radarSvg(), big(`<p style="margin:0 0 8px">Seconde Guerre mondiale : un <b>opérateur radar</b> (<i>receiver operator</i>) voit des échos sur l’écran. Avion ennemi ou simple bruit ?</p>` +
          ul(['Avion signalé : vrai positif.', 'Bruit signalé comme avion : <b>fausse alerte</b> (faux positif).', 'Chaque opérateur a son taux de vrais positifs et son taux de fausses alertes : sa <b>caractéristique</b>.']) +
          `<p style="margin:8px 0 0">D’où <b>R</b>eceiver <b>O</b>perating <b>C</b>haracteristic. La médecine l’a reprise ensuite pour juger des tests.</p>`), .8, 1.2)),
      quiz('Interpréter l’AUC', () => cols(block('Interprétation', 'L’AUC (aire sous la courbe ROC) est la <b>probabilité qu’un positif ait un score plus élevé qu’un négatif</b>.') +
          block('Repères', ul(['AUC \\(=0{,}5\\) : aléatoire', 'AUC \\(=1\\) : parfait', 'AUC \\(\\approx0{,}7\\)–\\(0{,}8\\) : souvent « acceptable » (dépend du domaine)']), 'keep'),
        block('Sur nos 12 messages', `6 spams × 6 normaux = <b>36 paires</b>. Le spam a le score le plus haut dans <b>${AUC_PAIRS}</b> paires :\\[\\text{AUC}=\\frac{${AUC_PAIRS}}{36}\\approx${fr(AUC_PAIRS / 36, 2)}\\]`, 'keep'), 1.1, 1),
        'Un modèle a une AUC de 0,5. Que peut-on en dire ?', [
          {text: 'Il classe les positifs et les négatifs comme au hasard', right: true, why: 'Oui : un positif pris au hasard a une chance sur deux d’avoir un score plus haut qu’un négatif. C’est la diagonale.'},
          {text: 'Il se trompe une fois sur deux, donc on peut l’améliorer en changeant le seuil', why: 'L’AUC ne dépend pas du seuil : aucun seuil ne rendra ce classement meilleur.'},
          {text: 'Son accuracy vaut 50 %', why: 'L’AUC mesure le classement des scores, pas l’accuracy à un seuil donné.'}]),
      rareSlide(),
      slide('Mêmes idées, plusieurs noms', () => `<div style="max-width:820px;margin:0 auto">${table(['Médecine', 'Machine learning', 'Formule', 'Se lit sur'], [
          ['Sensibilité', 'rappel (recall), TPR', '\\(\\dfrac{VP}{VP+FN}\\)', 'courbe des malades'],
          ['Spécificité', 'TNR', '\\(\\dfrac{VN}{VN+FP}\\)', 'courbe des sains'],
          ['1 − spécificité', 'FPR (axe x de la ROC)', '\\(\\dfrac{FP}{FP+VN}\\)', 'courbe des sains'],
          ['Valeur prédictive positive', 'précision', '\\(\\dfrac{VP}{VP+FP}\\)', '<b>les deux</b> courbes']])}` +
        `<p style="text-align:center;margin:14px 0 0;font-size:clamp(15px,3.8vw,18px)">La précision mélange les deux courbes : c’est elle qui souffre quand une classe est rare. Suite : les métriques <b>par classe</b>.</p></div>`)
    ]},

    /* ================= 7. Métriques avancées (MLF110 CM 7, partie 4) ================= */
    {title: 'Métriques avancées de classification', minutes: 22, question: 'Plus de deux classes, des classes rares : que mesurer ?', steps: [
      slide('Problèmes multi-classes', () => `<div style="max-width:720px;margin:0 auto">` + big(ul(['La matrice de confusion est maintenant \\(K\\times K\\) (\\(K\\) classes).', 'On calcule precision, recall, F1 <b>par classe</b>, puis on agrège.'])) +
        `<div style="margin-top:14px">${block('Trois stratégies d’agrégation', ul(['<b>Macro</b> : moyenne non pondérée, même poids pour chaque classe.', '<b>Weighted</b> : moyenne pondérée par le support de chaque classe.', '<b>Micro</b> : agrège les TP, FP, FN de toutes les classes avant de calculer.']))}</div></div>`),
      slide('Exemple : jeu de données déséquilibré (45 exemples)', () => dotsSvg({view: 'true', labels: false, max: 460}) +
        `<p style="text-align:center;margin:12px 0 0;font-size:clamp(15px,3.8vw,18px)">Classes <b>A</b> et <b>D</b> dominantes (15 chacune), <b>B</b> très rare (5). Ce déséquilibre va impacter les métriques différemment.</p>`,
        'Un cercle = un exemple, rangé sous sa vraie classe.'),
      slide('Prédictions du modèle', () => dotsSvg({view: 'pred'}) +
        `<p style="text-align:center;margin:10px 0 0;font-size:clamp(15px,3.8vw,18px)">Couleur = classe <b>prédite</b> ; <b style="color:#15803d">✓</b> juste, <b style="color:#d62828">✗</b> faux.</p>`,
        'Sous « vrai B » : quatre cercles gris, le modèle a dit « A ».'),
      slide('Accuracy globale : trompeuse', () => cols(dotsSvg({view: 'tp', counts: TP, labels: false}),
        block('Accuracy', `\\[\\text{Accuracy}=\\frac{\\text{cercles ✓}}{\\text{tous les cercles}}\\]\\[=\\frac{${TP.join('+')}}{45}=\\frac{37}{45}\\approx${fr(37 / 45, 2)}\\]Cela semble bon…`) +
        block('Mais', 'La classe B (rare) est presque entièrement ratée : <b>1 seul</b> B reconnu sur 5.', 'warn'), 1.3, 1)),
      {title: 'Précision et rappel par classe', free: true, prompt: 'Choisissez une classe. Le rappel regarde sa <b>colonne</b> ; la précision regarde sa <b>couleur</b>.', render(ctx) {
        ctx.visual.innerHTML = `<div class="cm6-body"><div style="display:flex;flex-wrap:wrap;gap:18px;justify-content:center;align-items:flex-start">
          <div style="flex:1 1 360px;max-width:500px"><div data-r></div><div data-rt style="text-align:center;font-size:clamp(15px,3.8vw,18px)"></div></div>
          <div style="flex:1 1 360px;max-width:500px"><div data-p></div><div data-pt style="text-align:center;font-size:clamp(15px,3.8vw,18px)"></div></div></div>
          <div data-ctl style="max-width:420px;margin:8px auto 0"></div><p data-msg style="text-align:center;margin:8px 0 0;font-size:clamp(15px,3.8vw,18px)"></p></div>`;
        const q = k => ctx.visual.querySelector(k);
        const draw = k => {
          const c = CLS[k];
          q('[data-r]').innerHTML = dotsSvg({view: 'pred', rec: k, labels: false});
          q('[data-p]').innerHTML = dotsSvg({view: 'pred', prec: k, labels: false});
          q('[data-rt]').innerHTML = `<b>Rappel</b> ${c} = ${TP[k]}/${SUP[k]} ≈ <b>${pc(REC[k])}</b><br><span style="color:${GREY};font-size:.85em">✓ de la colonne / taille de la colonne</span>`;
          q('[data-pt]').innerHTML = `<b>Précision</b> ${c} = ${TP[k]}/${PRED[k]} ≈ <b>${pc(PREC[k])}</b><br><span style="color:${GREY};font-size:.85em">✓ / tous les cercles de couleur « ${c} »</span>`;
          q('[data-msg]').innerHTML = k === 1 ? `<b style="color:${ORANGE}">Classe B : rappel 20 %, précision 33 %</b>, très faibles malgré une accuracy globale de 82 %.` : '';
        };
        ctx.slider({label: 'Classe', values: [0, 1, 2, 3], value: 0, format: v => CLS[v], onInput: draw, into: q('[data-ctl]')});
        draw(0); centerLight(ctx.visual);
      }},
      slide('Macro-average', () => cols(dotsSvg({view: 'pred', labels: false, cards: {r: REC.map(pc), p: PREC.map(pc)}}),
        block('Formule', '\\[\\text{Macro}=\\frac1K\\sum_{k=1}^{K}\\text{métrique}_k\\]') +
        block('Résultat', `\\[\\text{Macro R}=\\frac{${REC.map(v => fr2(v).replace(',', '{,}')).join('+')}}{4}\\approx${fr2(MACRO.r)}\\]\\[\\text{Macro P}=\\frac{${PREC.map(v => fr2(v).replace(',', '{,}')).join('+')}}{4}\\approx${fr2(MACRO.p)}\\]`, 'keep'), 1.1, 1) +
        `<p style="margin:8px 0 0;text-align:center">Chaque <b>colonne</b> compte autant : une erreur sur B (5 exemples) pèse autant qu’une erreur sur A (15). Macro <b>révèle les classes rares</b>.</p>`),
      {title: 'Micro-average pas à pas', free: true, prompt: 'Micro : on additionne d’abord les cercles de toutes les classes, puis on calcule. Avancez pas à pas.', render(ctx) {
        const STEPS = ['tous', 'vrais positifs', 'faux négatifs', 'faux positifs', 'résultat'];
        const FPBY = CLS.map((c, k) => `<span style="color:${DOT_INK[c]}">${FP[k]}</span>`).join(' + ');
        ctx.visual.innerHTML = `<div class="cm6-body"><div style="display:flex;flex-wrap:wrap;gap:18px;justify-content:center;align-items:center"><div style="flex:1 1 420px;max-width:560px"><div data-fig></div><div data-ctl style="margin-top:6px"></div></div>
          <div data-read style="flex:0 1 330px;font-size:clamp(15px,3.8vw,18px);line-height:1.6"></div></div></div>`;
        const q = k => ctx.visual.querySelector(k);
        const draw = i => {
          const v = ['pred', 'tp', 'fn', 'fp', 'pred'][i];
          q('[data-fig]').innerHTML = dotsSvg({view: v, counts: i === 1 ? TP : i === 2 ? FN : null});
          q('[data-read]').innerHTML = [
            'Toutes les prédictions, rangées par vraie classe.',
            `<b>Vrais positifs</b> (✓) : \\(${TP.join('+')}=${sum(TP)}\\)`,
            `<b>Faux négatifs</b> : les ✗ de chaque <b>colonne</b> (vraie classe ratée) : \\(${FN.join('+')}=${sum(FN)}\\)`,
            `<b>Faux positifs</b> : les ✗ comptés par <b>couleur</b> (classe prédite à tort) : ${FPBY} = <b>${sum(FP)}</b><br><span style="color:${GREY};font-size:.9em">gris (A) 5, rose (B) 2, vert (C) 1, bleu (D) 0</span>`,
            `\\[\\text{Micro P}=\\frac{37}{37+8}\\approx${fr2(MICRO)}\\qquad\\text{Micro R}=\\frac{37}{37+8}\\approx${fr2(MICRO)}\\]Chaque ✗ est à la fois un FN (de sa colonne) et un FP (de sa couleur) : micro P = micro R = <b>accuracy</b> (37/45).`][i];
          if (window.SID34Math) window.SID34Math.render(q('[data-read]'));
        };
        ctx.slider({label: 'Étape', values: [0, 1, 2, 3, 4], value: 0, format: v => STEPS[v], onInput: draw, into: q('[data-ctl]')});
        draw(0); centerLight(ctx.visual);
      }},
      quiz('Macro vs Micro vs Weighted', () => cols(block('Formules', '\\[F1_{\\text{macro}}=\\frac1K\\sum_{k=1}^{K}F1_k\\]\\[F1_{\\text{weighted}}=\\frac1N\\sum_{k=1}^{K}n_k\\,F1_k\\]\\[F1_{\\text{micro}}=\\frac{2\\,\\overline{TP}}{2\\,\\overline{TP}+\\overline{FP}+\\overline{FN}},\\quad\\overline{TP}=\\sum_k TP_k\\]') +
          block('Quand utiliser quoi ?', ul(['<b>Macro</b> : toutes les classes sont importantes, même les rares.', '<b>Weighted</b> : classes fréquentes plus importantes.', '<b>Micro</b> : sensible aux classes dominantes (souvent ≈ accuracy).']), 'keep'),
        table(['F1', 'Valeur'], [['Macro', fr2(MACRO.f)], ['Weighted', fr2(WEIGHTED_F1)], ['Micro', fr2(MICRO)]]), 1.4, .6),
        'Vous détectez une maladie <b>rare</b> parmi 4 diagnostics. Quelle moyenne regarder en priorité ?', [
          {text: 'Micro : elle vaut l’accuracy, c’est la plus simple', why: 'Justement : micro est dominée par les classes fréquentes et cache la classe rare.'},
          {text: 'Weighted : elle tient compte de la taille des classes', why: 'Weighted donne peu de poids à une classe de 5 exemples : la maladie rare pèse presque rien.'},
          {text: 'Macro : chaque classe compte autant', right: true, why: 'Oui : ici F1 macro (' + fr2(MACRO.f) + ') est nettement plus bas que micro (' + fr2(MICRO) + ') parce que la classe rare B est mal reconnue.'}]),
      slide('Macro / Micro / Weighted : code', () => `<div style="max-width:720px;margin:0 auto">${code(`from sklearn.metrics import f1_score, classification_report

# Vue complète par classe + agrégats
print(classification_report(y_true, y_pred))

# Ou individuellement
f1_macro    = f1_score(y_true, y_pred, average='macro')
f1_weighted = f1_score(y_true, y_pred, average='weighted')
f1_micro    = f1_score(y_true, y_pred, average='micro')

print(f"Macro:    {f1_macro:.2f}")    # même poids par classe
print(f"Weighted: {f1_weighted:.2f}") # pondéré par le support
print(f"Micro:    {f1_micro:.2f}")    # agrège TP/FP/FN`)}<p style="text-align:center;color:${GREY};margin:10px 0 0">Sur l’exemple : macro ${fr2(MACRO.f)}, weighted ${fr2(WEIGHTED_F1)}, micro ${fr2(MICRO)}.</p></div>`),
      slide('Problèmes multi-labels', () => `<div style="max-width:800px;margin:0 auto">` + big(ul(['Chaque exemple peut appartenir à <b>plusieurs classes simultanément</b>.', 'Ex. : étiqueter une image avec {chien, herbe, extérieur}.'])) +
        `<div style="margin-top:12px">${block('Métriques spécifiques', ul(['<b>Hamming Loss</b> : \\(\\displaystyle\\frac{1}{N\\cdot L}\\sum_{i,j}\\mathbf 1[\\hat y_{ij}\\ne y_{ij}]\\) (\\(N\\) exemples, \\(L\\) labels).<br>Ex. : 4 labels, 1 erreur ⇒ Hamming \\(=0{,}25\\)',
          '<b>Jaccard</b> : \\(\\displaystyle J_i=\\frac{|Y_i\\cap\\hat Y_i|}{|Y_i\\cup\\hat Y_i|}\\) (\\(Y_i\\) : <b>ensemble</b> des vrais labels).<br>Ex. : {chien, herbe} et {chien, ciel} ⇒ \\(J=1/3\\)',
          '<b>Subset Accuracy</b> : correspondance exacte sur tous les labels.<br>Ex. : vrai {chien, herbe}, prédit {chien} ⇒ score \\(=0\\)']))}</div></div>`),
      slide('Multi-labels : code', () => `<div style="max-width:720px;margin:0 auto">${code(`from sklearn.metrics import hamming_loss, jaccard_score, f1_score

# Hamming loss : fraction de labels mal prédits
hl = hamming_loss(y_true, y_pred)        # ex : 0.25 = 1/4

# Jaccard (IoU) par échantillon
jac = jaccard_score(y_true, y_pred, average='samples')

# F1 par label (macro sur les labels)
f1 = f1_score(y_true, y_pred, average='macro')

print(f"Hamming: {hl:.2f} | Jaccard: {jac:.2f}")
print(f"F1-macro: {f1:.2f}")`)}</div>`),
    ]},

    /* ================= 8. Synthèse ================= */
    {title: 'Synthèse', minutes: 2, question: 'Ce qu’il faut retenir de la séance.', steps: [
      slide('Résumé', () => `<div style="max-width:820px;margin:0 auto">` + block('Le cycle', ul(['Un modèle n’est <b>jamais terminé</b> : données, utilisateurs et objectifs changent.', '<b>Données</b> : fuite, déséquilibre ; sélection filtre, wrapper ou intégrée (Lasso).', '<b>Variables</b> : encoder, discrétiser, mettre à l’échelle. <b>Hyperparamètres</b> : Grid ou Random Search.'])) +
        block('Évaluer', ul(['<b>Régression</b> : MSE, RMSE, \\(R^2\\).', '<b>ROC / AUC</b> : comparer des classifieurs sur tous les seuils.', '<b>Multi-classes</b> : macro (classes rares), weighted (classes fréquentes), micro (≈ accuracy).', '<b>Données déséquilibrées</b> : ne pas se fier à l’accuracy seule ; regarder chaque classe, F1 macro.']), 'keep') +
        block('Attention', 'Toujours clarifier : la tâche, la métrique d’évaluation, et les contraintes (interprétabilité, coût).', 'warn') + `</div>`)
    ]}
  ];

  document.addEventListener('DOMContentLoaded', () => {
    const root = document.getElementById('lab');
    root.dataset.fitDeep = 'side';
    L.run(root, {code: 'SID34 · CM 05', title: 'Cycle ML & métriques d’évaluation', home: './#cours', fit: true, noSummary: true, cover: true, compactChapters: true, chapters,
      onFinish: () => (location.href = './#cours')});
  });
})();
