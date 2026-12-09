(function () {
  'use strict';
  /* Chapitre 4 · Expériences de l'agrégation (reprises de MLF110 CM 6, aux couleurs du site).
     Chaque objet expose create(block, settings) → élément ; settings.static (PDF) donne un état fixe.
     Toutes les données sont déterministes (graines fixes). */
  const MAUVE = '#8a4f8c', GREEN = '#2e6b4f', INK = '#1d2433', GREY = '#6e7380';
    const el = (cls, html) => { const s = document.createElement('section'); s.className = 'block ens-block ' + cls; s.innerHTML = html; return s; };
  const fr = (v, d) => Number(v).toLocaleString('fr-FR', {minimumFractionDigits: d, maximumFractionDigits: d});
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const math = node => window.SID34Math?.render?.(node);
  function rng(seed) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  const css = `
.ens-block .ens-row{display:flex;flex-wrap:wrap;gap:8px}
.ens-ball{display:inline-grid;place-items:center;width:40px;height:40px;border-radius:50%;font-weight:700;font-size:15px;transition:all .25s}
.ens-ball.full{background:${MAUVE};color:#fff;border:2px solid ${MAUVE}}
.ens-ball.empty{background:#f4f4f5;color:transparent;border:2px dashed #d1d5db}
.ens-ball.out{background:#fff;color:${GREY};border:2px dashed ${GREEN};opacity:.6}
.ens-label{margin:0 0 8px;font-weight:700}
.ens-arrow{text-align:center;color:${GREY};margin:6px 0;font-size:14px}
.ens-info{min-height:2.6em;margin:12px 0 6px}
.ens-controls{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.ens-hist{color:${GREY};font-size:14px}
.ens-forest{display:flex;flex-wrap:wrap;gap:22px;align-items:center;justify-content:center}
.ens-forest canvas{width:min(100%,340px);aspect-ratio:1;border-radius:10px;box-shadow:0 1px 4px rgba(0,0,0,.15)}
.ens-forest-side{flex:0 1 300px;line-height:1.6}
.ens-big{font-size:36px;font-weight:800;color:${INK}}
.ens-muted{color:${GREY};font-size:14px}
.ens-say{min-height:3.4em;margin:10px 0 8px}`;
  function style() { if (document.getElementById('ens-css')) return; const s = document.createElement('style'); s.id = 'ens-css'; s.textContent = css; document.head.appendChild(s); }

  /* ---------- Le bootstrap en action : 10 observations, 6 tirages avec remise. ---------- */
  const N = 10, SAMPLES = [23, 37, 58, 11, 41, 64].map(seed => { const r = rng(seed); return Array.from({length: N}, () => 1 + Math.floor(r() * N)); });
  const ball = (i, cls) => `<span class="ens-ball ${cls}" data-b="${i}">${i}</span>`;
  const BootStory = {create(block, settings) {
    style();
    const v = el('ens-boot', `<p class="ens-label">Données \\(\\mathcal D\\) (\\(n=10\\))</p><div class="ens-row" data-d>${Array.from({length: N}, (_, i) => ball(i + 1, 'full')).join('')}</div>
      <p class="ens-arrow">↓ 10 tirages au hasard, avec remise</p>
      <p class="ens-label">Échantillon bootstrap <span data-k>\\(\\mathcal D_1\\)</span></p><div class="ens-row" data-s>${Array.from({length: N}, () => ball('', 'empty')).join('')}</div>
      <p class="ens-info" data-info>Chaque tirage est <strong>avec remise</strong> : une observation peut sortir plusieurs fois… ou jamais.</p>
      <div class="ens-controls"><button type="button" class="as-button as-primary" data-go>Tirer \\(\\mathcal D_1\\)</button><span class="ens-hist" data-hist></span></div>`);
    const q = s => v.querySelector(s), D = [...q('[data-d]').children], S = q('[data-s]'), go = q('[data-go]'), hist = [];
    let k = 0, busy = false;
    const label = n => `\\(\\mathcal D_{${n}}\\)`;
    function finish(sample) {
      const out = D.filter((_, i) => !sample.includes(i + 1)), reps = [...new Set(sample)].filter(x => sample.filter(y => y === x).length > 1);
      out.forEach(b => (b.className = 'ens-ball out'));
      q('[data-info]').innerHTML = `Sorties plusieurs fois : <strong>${reps.join(', ') || 'aucune'}</strong> · jamais tirées : <strong>${out.map(b => b.dataset.b).join(', ')}</strong> (${out.length * 10} %)`;
      hist.push(`${label(k + 1)} : ${out.length} absentes`);
      q('[data-hist]').innerHTML = hist.join(' · ') + (hist.length >= 3 ? ' : chaque modèle voit des données différentes.' : '');
      k++; go.innerHTML = k < SAMPLES.length ? 'Tirer ' + label(k + 1) : 'Recommencer'; busy = false; go.disabled = false; math(v);
    }
    function draw(sample, instant) {
      q('[data-k]').innerHTML = label(k + 1);
      D.forEach(b => (b.className = 'ens-ball full'));
      S.innerHTML = Array.from({length: N}, () => ball('', 'empty')).join(''); math(v);
      let j = 0;
      const tick = () => {
        if (!instant && !v.isConnected) return;
        if (j >= N) return finish(sample);
        const x = sample[j], src = D[x - 1], slot = S.children[j];
        if (!instant) { src.style.transform = 'scale(1.25)'; setTimeout(() => (src.style.transform = ''), 220); }
        slot.textContent = x; slot.className = 'ens-ball full'; j++;
        if (instant) tick(); else setTimeout(tick, reduced() ? 0 : 380);
      };
      tick();
    }
    go.addEventListener('click', () => {
      if (busy) return;
      if (k >= SAMPLES.length) { k = 0; hist.length = 0; q('[data-hist]').innerHTML = ''; }
      busy = true; go.disabled = true; draw(SAMPLES[k], false);
    });
    if (settings && settings.static) { draw(SAMPLES[0], true); go.remove(); }
    return v;
  }};

  /* ---------- Un arbre ou une forêt : 80 points (disque, 12 % d'étiquettes bruitées), 100 arbres complets,
     bootstrap + une variable tirée au hasard à chaque nœud. ---------- */
  function forestData(n, seed) { const r = rng(seed); return Array.from({length: n}, () => { const x = r(), y = r(); let c = (x - .5) ** 2 + (y - .5) ** 2 < .09 ? 1 : 0; if (r() < .12) c = 1 - c; return [x, y, c]; }); }
  const gini = a => { if (!a.length) return 0; const p = a.reduce((s, d) => s + d[2], 0) / a.length; return 2 * p * (1 - p); };
  function grow(D, r) {
    const p = D.reduce((s, d) => s + d[2], 0) / D.length;
    if (p === 0 || p === 1 || D.length < 2) return {leaf: p >= .5 ? 1 : 0};
    const f = r() < .5 ? 0 : 1, vals = [...new Set(D.map(d => d[f]))].sort((a, b) => a - b); let best = null;
    for (let i = 0; i < vals.length - 1; i++) { const t = (vals[i] + vals[i + 1]) / 2, L = D.filter(d => d[f] <= t), Rr = D.filter(d => d[f] > t), g = L.length * gini(L) + Rr.length * gini(Rr); if (!best || g < best.g) best = {g, t, L, R: Rr}; }
    return best ? {f, t: best.t, l: grow(best.L, r), r: grow(best.R, r)} : {leaf: p >= .5 ? 1 : 0};
  }
  const predict = (n, x) => (n.leaf !== undefined ? n.leaf : predict(x[n.f] <= n.t ? n.l : n.r, x));
  let FOREST = null;
  function buildForest() {
    if (FOREST) return FOREST;
    const train = forestData(80, 7), test = forestData(1000, 99), r = rng(3), G = 64;
    const trees = Array.from({length: 100}, () => grow(Array.from({length: 80}, () => train[Math.floor(r() * 80)]), r));
    const cells = Array.from({length: G * G}, (_, k) => [(k % G + .5) / G, (Math.floor(k / G) + .5) / G]);
    return (FOREST = {train, test, trees, G, grid: trees.map(t => cells.map(c => predict(t, c))), tp: trees.map(t => test.map(d => predict(t, d)))});
  }
  const B_VALUES = [1, 2, 3, 5, 10, 25, 50, 100];
  const ForestStory = {create(block, settings) {
    style();
    const F = buildForest(), SZ = 420, start = settings && settings.static ? 7 : 0;
    const v = el('ens-forest-block', `<p>Même données, mêmes arbres complets. Faites varier le nombre d’arbres qui votent.</p><div class="ens-forest">
      <canvas width="${SZ}" height="${SZ}" role="img" aria-label="Frontière de décision du vote des arbres, avec les 80 points d’apprentissage"></canvas>
      <div class="ens-forest-side"><p><span style="color:${MAUVE}">■</span> classe 1 (dans le disque) · <span style="color:${GREEN}">■</span> classe 0</p>
      <p class="ens-muted">Couleur pâle = vote serré entre les arbres. 12 % des étiquettes sont bruitées : aucune méthode ne descend sous 12 % d’erreur.</p>
      <label class="ens-muted" style="display:block">Nombre d’arbres B : <strong data-bv>${B_VALUES[start]}</strong><input type="range" min="0" max="${B_VALUES.length - 1}" step="1" value="${start}" data-b style="width:100%"></label>
      <div data-read></div></div></div>`);
    const cv = v.querySelector('canvas'), g = cv.getContext('2d'), read = v.querySelector('[data-read]'), cell = SZ / F.G;
    const mix = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t)), C1 = [138, 79, 140], C0 = [46, 107, 79], W = [255, 255, 255];
    function draw(B) {
      for (let k = 0; k < F.G * F.G; k++) {
        let s = 0; for (let i = 0; i < B; i++) s += F.grid[i][k];
        const p = s / B, c = p >= .5 ? mix(W, C1, .15 + .5 * (2 * p - 1)) : mix(W, C0, .15 + .5 * (1 - 2 * p));
        g.fillStyle = `rgb(${c})`; g.fillRect((k % F.G) * cell, SZ - (Math.floor(k / F.G) + 1) * cell, cell + .5, cell + .5);
      }
      F.train.forEach(([x, y, c]) => { g.beginPath(); g.arc(x * SZ, SZ - y * SZ, 5.5, 0, 7); g.fillStyle = c ? MAUVE : GREEN; g.fill(); g.lineWidth = 1.6; g.strokeStyle = '#fff'; g.stroke(); });
      let wrong = 0; F.test.forEach((d, j) => { let s = 0; for (let i = 0; i < B; i++) s += F.tp[i][j]; const h = 2 * s > B ? 1 : 2 * s === B ? F.tp[0][j] : 0; if (h !== d[2]) wrong++; });
      read.innerHTML = `<div class="ens-muted">Erreur sur 1000 nouveaux points</div><div class="ens-big">${fr(wrong / 10, 1)} %</div>` +
        `<div class="ens-muted">${B === 1 ? 'Un seul arbre : il suit chaque point bruité, la frontière est morcelée.' : B < 10 ? 'Les erreurs des arbres commencent à se compenser.' : 'La frontière se lisse et se stabilise : la variance a baissé.'}</div>`;
    }
    const input = v.querySelector('[data-b]'), bv = v.querySelector('[data-bv]');
    input.addEventListener('input', () => { const B = B_VALUES[+input.value]; bv.textContent = B; draw(B); });
    draw(B_VALUES[start]);
    return v;
  }};

  /* ---------- Le golfeur du gradient boosting : chaque coup joue la moitié (ν = 0,5) de ce qui reste.
     Erreurs affichées = celles de l'exemple des 4 maisons (MSE 14 → 5 → 2). ---------- */
  const GolfStory = {create(block, settings) {
    style();
    const TEE = 70, HOLE = 500, GROUND = 200, POS = [TEE, 330, 415, 457];
    const TEXT = [
      'Le golfeur est au départ. Objectif : le trou, c’est-à-dire les vraies valeurs \\(y\\).',
      '<strong>1er coup</strong> : on prédit la moyenne \\(F_0=\\bar y\\). Il reste du chemin.',
      'La flèche pointillée, c’est <strong>ce qui reste</strong> : le <strong>résidu</strong> \\(r_i=y_i-F_0\\).',
      '<strong>2e coup</strong> : un petit arbre apprend ce reste ; on n’en joue que <strong>la moitié</strong> (\\(\\nu=0{,}5\\)).',
      '<strong>3e coup</strong> : nouvel arbre sur le nouveau reste. On se rapproche, coup après coup.'];
    const ERR = ['—', '14', '14', '5', '2'];
    const golfer = `<g data-golfer style="transition:transform .6s ease-in-out"><g stroke="${INK}" stroke-width="3" stroke-linecap="round" fill="none"><circle cx="${TEE - 22}" cy="${GROUND - 62}" r="8" fill="${INK}"/><line x1="${TEE - 22}" y1="${GROUND - 54}" x2="${TEE - 22}" y2="${GROUND - 24}"/>
      <line x1="${TEE - 22}" y1="${GROUND - 24}" x2="${TEE - 32}" y2="${GROUND}"/><line x1="${TEE - 22}" y1="${GROUND - 24}" x2="${TEE - 12}" y2="${GROUND}"/>
      <line x1="${TEE - 22}" y1="${GROUND - 46}" x2="${TEE - 6}" y2="${GROUND - 30}"/><line x1="${TEE - 6}" y1="${GROUND - 30}" x2="${TEE - 2}" y2="${GROUND - 4}" stroke="${GREY}" stroke-width="2.5"/></g></g>`;
    const v = el('ens-golf', `<p>Un golfeur ne vise pas le trou d’un seul coup : chaque coup corrige ce qui reste.</p><svg viewBox="0 0 560 250" style="width:100%;max-width:620px;display:block;margin:0 auto" role="img" aria-label="Un golfeur s’approche du trou en plusieurs coups ; chaque coup corrige la moitié de la distance restante">
      <rect x="0" y="${GROUND}" width="560" height="50" rx="8" fill="#e3efe8"/><ellipse cx="${HOLE}" cy="${GROUND + 2}" rx="34" ry="7" fill="#c3dccd"/>
      <ellipse cx="${HOLE}" cy="${GROUND + 1}" rx="8" ry="3" fill="${INK}"/><line x1="${HOLE}" y1="${GROUND}" x2="${HOLE}" y2="${GROUND - 80}" stroke="${INK}" stroke-width="2.5"/><path d="M${HOLE} ${GROUND - 80} l30 10 l-30 10z" fill="${MAUVE}"/>
      <text x="${HOLE}" y="${GROUND + 30}" text-anchor="middle" font-size="14" fill="${INK}" font-weight="700">trou = y</text>
      ${golfer}<g data-trail></g><g data-gap></g><circle data-ball cx="${TEE}" cy="${GROUND - 5}" r="6.5" fill="#fff" stroke="${INK}" stroke-width="2"/>
      <g transform="translate(18,22)"><rect width="150" height="46" rx="10" fill="#fff" stroke="#e5e7eb"/><text x="12" y="19" font-size="12" fill="${GREY}">Erreur (MSE)</text><text data-err x="12" y="39" font-size="20" font-weight="800" fill="${INK}">—</text></g></svg>
      <p class="ens-say" data-say></p>
      <div class="ens-controls"><button type="button" class="as-button as-primary" data-next>Coup suivant</button><button type="button" class="as-button" data-again>Rejouer</button></div>`);
    const q = x => v.querySelector(x), man = q('[data-golfer]'), ballEl = q('[data-ball]'), trail = q('[data-trail]'), gap = q('[data-gap]'), say = q('[data-say]'), err = q('[data-err]'), next = q('[data-next]');
    const NS = 'http://www.w3.org/2000/svg';
    let step = 0, busy = false, at = TEE;
    const show = () => { say.innerHTML = TEXT[step]; err.textContent = ERR[step]; next.disabled = step >= TEXT.length - 1; math(say); };
    const drawGap = () => { gap.innerHTML = `<line x1="${at + 8}" y1="${GROUND - 18}" x2="${HOLE - 10}" y2="${GROUND - 18}" stroke="${GREEN}" stroke-width="2.5" stroke-dasharray="6 5"/><path d="M${HOLE - 10} ${GROUND - 23} l9 5 l-9 5z" fill="${GREEN}"/><text x="${(at + HOLE) / 2}" y="${GROUND - 26}" text-anchor="middle" font-size="13" font-weight="700" fill="${GREEN}">reste</text>`; };
    function shoot(to, done, instant) {
      const from = at, h = Math.max(26, (to - from) * .45), path = document.createElementNS(NS, 'path');
      path.setAttribute('d', `M${from} ${GROUND - 5} Q${(from + to) / 2} ${GROUND - 5 - 2 * h} ${to} ${GROUND - 5}`);
      path.setAttribute('fill', 'none'); path.setAttribute('stroke', MAUVE); path.setAttribute('stroke-width', '2'); path.setAttribute('stroke-dasharray', '3 5'); trail.append(path);
      if (instant) { ballEl.setAttribute('cx', to); at = to; return done(); }
      const T = reduced() ? 1 : 900, t0 = performance.now();
      const frame = now => {
        if (!v.isConnected) return;
        const t = Math.min(1, (now - t0) / T), x = from + (to - from) * t, y = GROUND - 5 - 4 * h * t * (1 - t);
        ballEl.setAttribute('cx', x); ballEl.setAttribute('cy', y);
        if (t < 1) requestAnimationFrame(frame); else { at = to; done(); }
      };
      requestAnimationFrame(frame);
    }
    function advance(instant) {
      if (busy || step >= TEXT.length - 1) return;
      step++; gap.innerHTML = '';
      if (step === 2) { drawGap(); show(); return; }
      busy = true; say.innerHTML = '&nbsp;';
      const walk = at - TEE, wait = walk && !reduced() && !instant ? 650 : 0;
      man.style.transform = `translateX(${walk}px)`;
      const go = () => shoot(POS[step === 1 ? 1 : step - 1], () => { busy = false; show(); }, instant);
      if (wait) setTimeout(() => v.isConnected && go(), wait); else go();
    }
    next.addEventListener('click', () => advance(false));
    q('[data-again]').addEventListener('click', () => { if (busy) return; step = 0; at = TEE; man.style.transform = ''; trail.innerHTML = ''; gap.innerHTML = ''; ballEl.setAttribute('cx', TEE); ballEl.setAttribute('cy', GROUND - 5); show(); });
    show();
    if (settings && settings.static) { for (let i = 0; i < 4; i++) advance(true); q('.ens-controls').remove(); }
    return v;
  }};

  // Interface attendue par app.js : une étape (mode présentation) et un nettoyage à la sortie de la page.
  BootStory.stages = [{title: 'Le bootstrap en action'}]; ForestStory.stages = [{title: 'Un arbre ou une forêt ?'}]; GolfStory.stages = [{title: 'Gradient boosting : l’idée'}];
  for (const st of [BootStory, ForestStory, GolfStory]) st.cleanup = () => {};
  Object.assign(window, {EnsBootStory: BootStory, EnsForestStory: ForestStory, EnsGolfStory: GolfStory});
})();
