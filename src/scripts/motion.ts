/**
 * Movimiento del sitio (se carga en todas las páginas, ~2 KB + Lenis solo en desktop).
 * Todo anima transform/opacity mediante variables CSS y respeta "reducir movimiento".
 * Compatible con la CSP: no inyecta scripts ni estilos inline (solo CSSOM).
 */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const root = document.documentElement;

/* 1. Respaldo de las entradas al hacer scroll (navegadores sin animation-timeline) */
if (!reduce && !CSS.supports('animation-timeline: view()')) {
  root.classList.add('reveal-io');
  const io = new IntersectionObserver(
    entries => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px' },
  );
  document.querySelectorAll('[data-reveal]').forEach(el => io.observe(el));
}

/* 2. Scroll suave (Lenis) solo con mouse/trackpad y sin "reducir movimiento" */
if (!reduce && finePointer) {
  import('lenis').then(({ default: Lenis }) => {
    const lenis = new Lenis({ lerp: 0.1, autoRaf: true, anchors: { offset: -96 } });
    // Al abrir el menú móvil o un diálogo se puede pausar con data-lenis-prevent.
    (window as unknown as { __lenis?: unknown }).__lenis = lenis;
  });
}

/* 3. Header: fondo al scrollear, se esconde al bajar y vuelve al subir */
const header = document.querySelector<HTMLElement>('[data-header]');
if (header) {
  let lastY = scrollY;
  let ticking = false;
  const update = () => {
    const y = scrollY;
    header.dataset['scrolled'] = String(y > 24);
    const menuOpen = header.querySelector('[aria-expanded="true"]');
    const down = y > lastY && y > 160;
    header.dataset['hidden'] = String(!menuOpen && down && !reduce);
    lastY = y;
    ticking = false;
  };
  addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
  header.addEventListener('focusin', () => (header.dataset['hidden'] = 'false'));
  requestAnimationFrame(update);
}

/* 4. Contadores: animan solo la cifra visible; el valor real está en el DOM para lectores */
const counters = document.querySelectorAll<HTMLElement>('[data-count]');
if (counters.length) {
  const io = new IntersectionObserver(
    entries => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        const el = e.target as HTMLElement;
        const fin = Number(el.dataset['count']);
        if (reduce || !Number.isFinite(fin)) continue;
        const t0 = performance.now();
        const dur = 1200;
        const step = (now: number) => {
          const p = Math.min(1, (now - t0) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = String(Math.round(fin * eased));
          if (p < 1) requestAnimationFrame(step);
        };
        el.textContent = '0';
        requestAnimationFrame(step);
      }
    },
    { threshold: 0.6 },
  );
  counters.forEach(c => io.observe(c));
}

/* 5. Interacciones con puntero fino: inclinación + luz en las piezas del portfolio,
      botones magnéticos y parallax del hero con el mouse */
if (!reduce && finePointer) {
  document.querySelectorAll<HTMLElement>('[data-tilt]').forEach(el => {
    let raf = 0;
    el.addEventListener('pointermove', ev => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = (ev.clientX - r.left) / r.width;
        const y = (ev.clientY - r.top) / r.height;
        el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
        el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
        el.style.setProperty('--ry', `${((x - 0.5) * 6).toFixed(2)}deg`);
        el.style.setProperty('--rx', `${((0.5 - y) * 6).toFixed(2)}deg`);
      });
    });
    el.addEventListener('pointerleave', () => {
      cancelAnimationFrame(raf);
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
    });
  });

  document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach(el => {
    el.addEventListener('pointermove', ev => {
      const r = el.getBoundingClientRect();
      const dx = (ev.clientX - (r.left + r.width / 2)) / (r.width / 2);
      const dy = (ev.clientY - (r.top + r.height / 2)) / (r.height / 2);
      el.style.translate = `${(dx * 6).toFixed(1)}px ${(dy * 6).toFixed(1)}px`;
    });
    el.addEventListener('pointerleave', () => (el.style.translate = '0 0'));
  });

  const scene = document.querySelector<HTMLElement>('[data-mouse-scene]');
  if (scene) {
    const layers = scene.querySelectorAll<HTMLElement>('[data-depth]');
    let raf = 0;
    scene.addEventListener('pointermove', ev => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = scene.getBoundingClientRect();
        const x = (ev.clientX - r.left) / r.width - 0.5;
        const y = (ev.clientY - r.top) / r.height - 0.5;
        layers.forEach(l => {
          const d = Number(l.dataset['depth'] ?? 8);
          l.style.translate = `${(x * d).toFixed(1)}px ${(y * d).toFixed(1)}px`;
        });
      });
    });
    scene.addEventListener('pointerleave', () => layers.forEach(l => (l.style.translate = '0 0')));
  }
}

/* 6. Preview en video al pasar el mouse: se descarga recién en el primer hover.
      Nada en celulares, con "reducir movimiento" ni con ahorro de datos. */
const saveData = (navigator as unknown as { connection?: { saveData?: boolean } }).connection?.saveData;
if (!reduce && !saveData) {
  // Videos de los casos: se reproducen solos solo cuando están en pantalla.
  const vio = new IntersectionObserver(entries => {
    for (const e of entries) {
      const v = e.target as HTMLVideoElement;
      if (e.isIntersecting) v.play().catch(() => {});
      else v.pause();
    }
  });
  // Se cargan después del evento load para no competir con la imagen principal.
  const iniciar = () =>
    document.querySelectorAll<HTMLVideoElement>('video[data-autoplay]').forEach(v => {
      v.src = v.dataset['src'] ?? '';
      v.addEventListener('playing', () => (v.dataset['playing'] = 'true'), { once: true });
      vio.observe(v);
    });
  if (document.readyState === 'complete') setTimeout(iniciar, 600);
  else addEventListener('load', () => setTimeout(iniciar, 600), { once: true });
}
if (!reduce && finePointer && !saveData) {
  document.querySelectorAll<HTMLElement>('[data-preview]').forEach(card => {
    const video = card.querySelector<HTMLVideoElement>('video[data-src]');
    if (!video) return;
    card.addEventListener('pointerenter', () => {
      if (!video.src) video.src = video.dataset['src'] ?? '';
      video.currentTime = 0;
      video.play().catch(() => {});
    });
    video.addEventListener('playing', () => (card.dataset['playing'] = 'true'));
    card.addEventListener('pointerleave', () => {
      video.pause();
      card.dataset['playing'] = 'false';
    });
  });
}

/* 7. Botón para pausar las animaciones que se repiten solas (WCAG 2.2.2) */
const setPausa = (pausado: boolean) => {
  root.classList.toggle('motion-paused', pausado);
  document.querySelectorAll('[data-pausa]').forEach(b => b.setAttribute('aria-pressed', String(pausado)));
  try {
    sessionStorage.setItem('kila-pausa', pausado ? '1' : '');
  } catch {
    /* sin almacenamiento: la pausa vale solo para esta página */
  }
};
try {
  if (sessionStorage.getItem('kila-pausa') === '1') setPausa(true);
} catch {
  /* nada */
}
document.querySelectorAll<HTMLButtonElement>('[data-pausa]').forEach(btn => {
  btn.addEventListener('click', () => setPausa(!root.classList.contains('motion-paused')));
});

/* 8. Intro de marca: se saltea con clic, Enter, Escape o el primer Tab */
if (root.classList.contains('is-intro')) {
  const skip = () => root.classList.add('is-intro-skip');
  document.querySelector('[data-intro]')?.addEventListener('click', skip, { once: true });
  const onKey = (e: KeyboardEvent) => {
    if (['Enter', 'Escape', ' ', 'Tab'].includes(e.key)) {
      if ((e.key === ' ' || e.key === 'Enter') && document.activeElement === document.body) e.preventDefault();
      skip();
      removeEventListener('keydown', onKey);
    }
  };
  addEventListener('keydown', onKey);
}

/* 9. Cursor: un anillo que sigue al mouse y crece sobre lo clickeable (solo puntero fino) */
if (!reduce && finePointer) {
  const ring = document.createElement('div');
  ring.className = 'cursor-ring';
  ring.setAttribute('aria-hidden', 'true');
  document.body.append(ring);
  root.classList.add('has-cursor');
  let x = -100;
  let y = -100;
  let cx = x;
  let cy = y;
  let raf = 0;
  const loop = () => {
    cx += (x - cx) * 0.2;
    cy += (y - cy) * 0.2;
    ring.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
    raf = Math.abs(x - cx) + Math.abs(y - cy) > 0.3 ? requestAnimationFrame(loop) : 0;
  };
  addEventListener(
    'pointermove',
    e => {
      x = e.clientX;
      y = e.clientY;
      if (!raf) raf = requestAnimationFrame(loop);
    },
    { passive: true },
  );
  document.addEventListener('pointerover', e => {
    const t = e.target as Element | null;
    ring.dataset['hover'] = String(!!t?.closest('a, button, [data-tilt], summary, label, select'));
  });
  document.documentElement.addEventListener('pointerleave', () => (ring.style.opacity = '0'));
  document.documentElement.addEventListener('pointerenter', () => (ring.style.opacity = '1'));
}
