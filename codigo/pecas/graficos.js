export const escala = m => {
  const p = [1, 2, 5, 10, 20, 25, 50, 100, 200].find(p => m / p <= 5) || 500;
  return { p, m: Math.max(p, Math.ceil(m / p) * p) };
};
export const eixoVertical = (E, W, l, y, u, s = '') =>
  `<text x="0" y="10">${u}</text>` +
  Array.from({ length: Math.round(E.m / E.p) + 1 }, (_, i) => i * E.p)
    .map(
      v =>
        `<line class="gl" x1="${l}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text x="${l - 7}" y="${y(v) + 4}" text-anchor="end">${v}${s}</text>`,
    )
    .join('');
export function graficoDeColunas(el, D, K, o) {
  const W = el.clientWidth,
    H = o.H || 230,
    l = o.s ? 42 : 30,
    t = 34,
    b = 24,
    G = o.g,
    tot = d => (G ? Math.max(...d.v) : d.v.reduce((a, c) => a + c, 0)),
    E = o.mx ? { p: 25, m: o.mx } : escala(Math.max(1, ...D.map(tot))),
    mx = E.m,
    st = (W - l) / D.length,
    w = Math.min(G ? 34 : 26, st - 3),
    h = v => (v * (H - t - b)) / mx,
    pr = st >= 30 ? 1 : Math.ceil(30 / st);
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="group" aria-label="${o.a}">${eixoVertical(E, W, l, v => H - b - h(v), o.u, o.s)}${D.map(
    (d, i) => {
      const X = l + st * i + (st - w) / 2;
      let y = H - b,
        g = '';
      if (G) {
        const w2 = (w - 2) / 2;
        d.v.forEach((v, n) => {
          const z = h(v),
            k = Math.min(3, z);
          if (w2 >= 11)
            g += `<text class="fo" x="${X + n * (w2 + 2) + w2 / 2}" y="${H - b - z - 5}" text-anchor="middle">${v}</text>`;
          if (v)
            g += `<path class="${K[n]}" d="M${X + n * (w2 + 2)} ${y}v${-(z - k)}q0 ${-k} ${k} ${-k}h${w2 - 2 * k}q${k} 0 ${k} ${k}v${z - k}z"/>`;
        });
      } else
        d.v.forEach((v, n) => {
          if (!v) return;
          const z = h(v),
            top = n == d.v.length - 1 || d.v.slice(n + 1).every(q => !q),
            k = top ? Math.min(4, z) : 0,
            gp = top ? 0 : Math.min(2, z - 1);
          g += `<path class="${K[n]}" d="M${X} ${y}v${-(z - k - gp)}q0 ${-k} ${k} ${-k}h${w - 2 * k}q${k} 0 ${k} ${k}v${z - k - gp}z"/>`;
          y -= z;
        });
      const tt = G ? '' : o.f ? o.f(d) : tot(d),
        ty = G ? 0 : H - b - h(tot(d)) - 5;
      return `<g data-b="${i}" tabindex="0" role="link" aria-label="${d.a}"><rect x="${l + st * i}" y="0" width="${st}" height="${H}" fill="transparent"/>${g}${!G && st > 20 && (tot(d) || o.s) ? `<text class="fo" x="${l + st * (i + 0.5)}" y="${ty}" text-anchor="middle">${tt}</text>` : ''}${(D.length - 1 - i) % pr == 0 ? `<text x="${l + st * (i + 0.5)}" y="${H - 7}" text-anchor="middle">${d.l}</text>` : ''}</g>`;
    },
  ).join('')}</svg><div class="tp" hidden></div>`;
  ligarDica(el, D, W, st, H, l);
}
export function ligarDica(el, D, W, st, H, l = 0) {
  const tp = el.querySelector('.tp');
  let at = -1;
  const sh = i => {
      at = i;
      if (i < 0) {
        tp.hidden = true;
        return;
      }
      tp.hidden = false;
      tp.style.whiteSpace = 'normal';
      tp.style.maxWidth = Math.min(270, W) + 'px';
      tp.textContent = D[i].a;
      tp.style.left = Math.max(0, Math.min(W - tp.offsetWidth, l + st * (i + 0.5) - tp.offsetWidth / 2)) + 'px';
      tp.style.top = H + 2 + 'px';
    },
    ix = e => {
      const g = e.target.closest('[data-b]');
      return g ? +g.dataset.b : -1;
    };
  el.onpointermove = e => {
    if (e.pointerType != 'touch') sh(ix(e));
  };
  el.onfocusin = e => {
    if (e.target.matches(':focus-visible')) sh(ix(e));
  };
  el.onpointerleave = e => {
    if (e.pointerType != 'touch') sh(-1);
  };
  el.onclick = e => {
    const i = ix(e);
    if (i < 0) return;
    if (e.pointerType == 'touch' && at != i) {
      sh(i);
      return;
    }
    if (D[i].h) location.hash = D[i].h;
  };
  el.onkeydown = e => {
    if (e.key == 'Enter') {
      const i = ix(e);
      if (i >= 0 && D[i].h) location.hash = D[i].h;
    }
  };
}
