/* Intro de marca: solo la primera visita de la sesión y nunca con "reducir movimiento".
   Archivo externo (no inline) para respetar la CSP. La salida de la intro es 100 % CSS:
   si el resto del JavaScript falla, igual se cierra sola. */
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
