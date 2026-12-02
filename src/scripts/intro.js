/* Intro de marca: primera visita de la sesión, sin "reducir movimiento". Externo por la CSP. */
(function (h) {
  try {
    if (!sessionStorage.getItem('kila-intro') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      h.classList.add('is-intro');
      sessionStorage.setItem('kila-intro', '1');
    }
  } catch {
    // sin sessionStorage (modo privado estricto): no hay intro
  }
})(document.documentElement);
