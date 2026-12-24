/* Ilustraciones de la portada y las secciones (vectoriales: nítidas en cualquier pantalla) */
const DIBUJOS = (() => {
  const T = "#14202e", R = "#c5202c", A = "#1c46a8", C = "#cfd8e0", B = "#fff";
  const s = (d) => `<svg viewBox="0 0 200 200" aria-hidden="true">${d}</svg>`;
  const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
  const lata = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><rect width="54" height="112" y="42" rx="5" fill="#3f8fdc"/><path d="M3 46V8q0-8 8-8h32q8 0 8 8v38z" fill="${B}"/><path d="M38 0h5q8 0 8 8v38H38z" fill="#dfe5ea"/><path d="M38 42h11q5 0 5 5v102q0 5-5 5H38z" fill="#2f77c0"/><path d="M27 58l9 15H18z" fill="${B}"/><rect x="11" y="82" width="32" height="7" rx="2" fill="${B}"/><rect x="11" y="95" width="26" height="4" rx="2" fill="#bcd9f5"/><rect x="11" y="104" width="30" height="4" rx="2" fill="#bcd9f5"/><rect x="11" y="113" width="20" height="4" rx="2" fill="#bcd9f5"/><rect x="6" y="48" width="4" height="98" rx="2" fill="#8dc3f3"/></g>`;
  const caja = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 0h96l10-10H12z" fill="#fff6ea"/><path d="M96 0l10-10v52L96 52z" fill="#b9502a"/><rect width="96" height="52" fill="${B}"/><rect y="24" width="96" height="28" fill="#ee6c35"/><text x="48" y="45" text-anchor="middle" font-family="Hanken Grotesk,Arial,sans-serif" font-weight="800" font-size="21" fill="#fff">Treet</text><rect x="22" y="7" width="52" height="4" fill="${C}"/><rect x="32" y="14" width="32" height="4" fill="${C}"/></g>`;
  return {
    spray: s(lata(92, 20, 1.06) + lata(48, 38, 1)),
    filos: s(caja(34, 62, -8) + caja(62, 126, 5)),
    pomada: s(`<ellipse cx="100" cy="156" rx="68" ry="17" fill="#0c1520"/><path d="M32 96h136v60q-20 17-68 17t-68-17z" fill="${T}"/><path d="M32 112q68 24 136 0v30q-68 24-136 0z" fill="#f0c26a"/><path d="M58 126q42 9 84 0v8q-42 9-84 0z" fill="${T}"/><path d="M28 74v22q20 18 72 18t72-18V74z" fill="#9fb0be"/><ellipse cx="100" cy="74" rx="72" ry="19" fill="${C}"/><ellipse cx="100" cy="73" rx="56" ry="13" fill="${B}"/>`),
    camion: `<svg viewBox="0 0 300 150"><rect x="8" y="14" width="186" height="104" rx="6" fill="#fff"/><path d="M8 74h186v18H8z" fill="${R}"/><path d="M8 92h186v14H8z" fill="${A}"/><path d="M200 42h50q8 0 12 7l24 36v33h-86z" fill="${R}"/><path d="M212 54h34l20 32h-54z" fill="#a9dcf0"/><rect x="2" y="112" width="290" height="10" rx="4" fill="${T}"/><text x="101" y="54" text-anchor="middle" font-family="Rye,serif" font-size="25" fill="${T}">El Paraíso</text>${[56, 236].map(x => `<g class="rueda" style="transform-origin:${x}px 122px"><circle cx="${x}" cy="122" r="23" fill="${T}"/><circle cx="${x}" cy="122" r="11" fill="${C}"/><path d="M${x} 111v22M${x - 11} 122h22" stroke="${T}" stroke-width="3"/></g>`).join("")}</svg>`,
    efectivo: `<svg viewBox="0 0 160 100" aria-hidden="true"><rect x="22" y="8" width="126" height="66" rx="6" fill="#4b9c70"/><rect x="10" y="24" width="126" height="66" rx="6" fill="#79c295"/><rect x="18" y="32" width="110" height="50" rx="3" fill="none" stroke="#fff" stroke-width="3"/><circle cx="73" cy="57" r="16" fill="#fff"/><text x="73" y="65" text-anchor="middle" font-family="Hanken Grotesk,Arial" font-weight="800" font-size="22" fill="#2c7a50">$</text></svg>`,
    transfer: `<svg viewBox="0 0 160 100" aria-hidden="true"><rect x="50" y="2" width="60" height="96" rx="10" fill="${T}"/><rect x="56" y="10" width="48" height="80" rx="4" fill="#a9dcf0"/><path d="M66 40h24l-7-8m7 8l-7 8M94 62H70l7-8m-7 8l7 8" fill="none" stroke="${A}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    palmera() {
      const hojas = [[-168, 150], [-140, 165], [-112, 135], [-72, 135], [-42, 165], [-14, 150], [14, 110], [166, 110]];
      const X = 200, Y = 150;
      return `<svg viewBox="0 0 400 620"><path d="M206 150q-40 210 6 470h46q-46-250-32-470z" fill="#a8672f"/><path d="M220 150q-16 210 28 470h10q-46-250-32-470z" fill="#7a4520"/>${rep(17, i => `<path d="M${196 - Math.sin(i / 17 * 3.1) * 8} ${182 + i * 26}q18 9 ${34} 0" stroke="#6a3a19" stroke-width="4" fill="none"/>`)}<g class="copa">${hojas.map(([a, l], k) => {
        const r = a * Math.PI / 180, ex = X + Math.cos(r) * l * 1.15, ey = Y + Math.sin(r) * l * .8 + 62, cx = X + Math.cos(r) * l * .6, cy = Y + Math.sin(r) * l * 1.05 - 26;
        let d = ""; const n = 20;
        for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t, x = u * u * X + 2 * u * t * cx + t * t * ex, y = u * u * Y + 2 * u * t * cy + t * t * ey, g = 46 * Math.sin(Math.PI * (t * .8 + .14)), w = Math.sign(Math.cos(r)) || 1; d += `M${x.toFixed()} ${y.toFixed()}l${(w * g * .45).toFixed()} ${g.toFixed()}M${x.toFixed()} ${y.toFixed()}l${(w * g * .8).toFixed()} ${(-g * .32).toFixed()}`; }
        const c = ["#3f8f2f", "#5ba837", "#7dbf3f"][k % 3];
        return `<g fill="none" stroke-linecap="round"><path d="${d}" stroke="${c}" stroke-width="7"/><path d="M${X} ${Y}Q${cx} ${cy} ${ex} ${ey}" stroke="#2b6a24" stroke-width="5"/></g>`;
      }).join("")}<circle cx="190" cy="160" r="13" fill="#6a3a19"/><circle cx="214" cy="164" r="13" fill="#7a4520"/></g></svg>`;
    }
  };
})();
