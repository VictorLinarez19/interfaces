/* ==================================================================
   tema.js — Paleta de colores y modo oscuro compartidos.

   Lo usan configuracion-paleta.html (vista previa) y home.html.
   Convierte los 5 colores de la paleta (primario, secundario, acento,
   fondo, texto) en variables CSS por rol, para modo claro u oscuro.

   El modo oscuro se genera a partir de la paleta del usuario siguiendo
   la guía de https://paletacolorpro.com/guia-modo-oscuro :
     · Nunca negro puro: fondo base ~#121212 teñido con el primario.
     · Elevación con luminosidad (capas blancas de 5 %, 7 %…), no sombras.
     · Texto principal al 87 % y secundario al 60 % sobre el fondo.
     · Colores de marca desaturados ~18 % y aclarados hasta cumplir
       contraste WCAG AA (4.5:1).
   ================================================================== */
(function (global) {
  const CLAVE_PALETAS = 'paletasGuardadas';
  const COLORES_INICIALES = ['#4f46e5', '#0ea5e9', '#f59e0b', '#ffffff', '#1f2937'];

  // ---------- Conversión de colores ----------
  const limitar = (v, min, max) => Math.min(max, Math.max(min, v));

  function hexARgb(hex) {
    let h = String(hex).replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  const rgbAHex = rgb =>
    '#' + rgb.map(v => Math.round(limitar(v, 0, 255)).toString(16).padStart(2, '0')).join('');

  function rgbAHsl([r, g, b]) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const l = (max + min) / 2;
    if (max === min) return [0, 0, l];
    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h;
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    return [h * 60, s, l];
  }

  function hslARgb([h, s, l]) {
    h = (((h % 360) + 360) % 360) / 360;
    s = limitar(s, 0, 1);
    l = limitar(l, 0, 1);
    if (s === 0) return [l * 255, l * 255, l * 255];
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const canal = t => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    return [canal(h + 1 / 3), canal(h), canal(h - 1 / 3)].map(v => v * 255);
  }

  const hexAHsl = hex => rgbAHsl(hexARgb(hex));
  const hslAHex = hsl => rgbAHex(hslARgb(hsl));

  // Mezcla el color a con b en proporción t (0 = a, 1 = b)
  function mezclar(a, b, t) {
    const A = hexARgb(a), B = hexARgb(b);
    return rgbAHex(A.map((v, i) => v + (B[i] - v) * t));
  }

  // ---------- Contraste WCAG ----------
  function luminancia(hex) {
    const [r, g, b] = hexARgb(hex).map(v => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function contraste(a, b) {
    const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
  }

  // Aclara (direccion = +1) u oscurece (-1) el color, sin cambiar su tono,
  // hasta que tenga el contraste mínimo contra todos los colores dados.
  function ajustarContraste(hex, contra, minimo, direccion) {
    const [h, s] = hexAHsl(hex);
    let l = hexAHsl(hex)[2];
    let color = hex;
    while (contra.some(c => contraste(color, c) < minimo) && l > 0 && l < 1) {
      l = limitar(l + 0.01 * direccion, 0, 1);
      color = hslAHex([h, s, l]);
    }
    return color;
  }

  const mejorTexto = (fondo, opciones) =>
    opciones.reduce((a, b) => (contraste(b, fondo) > contraste(a, fondo) ? b : a));

  // ---------- Variables por rol ----------
  function claro([c1, c2, c3, c4, c5]) {
    return {
      '--bg': c4,
      '--surface': c4,
      '--nav-bg': c1,
      '--nav-text': c4,
      '--logo': c4,
      '--hero-1': c1,
      '--hero-2': c2,
      '--hero-text': c4,
      '--btn-bg': c3,
      '--btn-text': c5,
      '--primario': c1,
      '--icono': c2,
      '--acento': c3,
      '--texto': c5,
      '--texto-2': mezclar(c5, c4, 0.25),
      '--borde': mezclar(c4, c5, 0.15),
      '--footer-bg': c5,
      '--footer-text': c4,
      '--enlace': c3,
      '--sombra': '0 4px 14px rgba(0, 0, 0, .08)'
    };
  }

  function oscuro([c1, c2, c3, c4, c5]) {
    // Fondo base: casi negro (~#121212), con un toque del tono primario
    const [h1, s1] = hexAHsl(c1);
    const bg = hslAHex([h1, Math.min(s1 * 0.25, 0.16), 0.075]);

    // Elevación: cada nivel añade una capa blanca semitransparente
    const sup1 = mezclar(bg, '#ffffff', 0.05);
    const sup2 = mezclar(bg, '#ffffff', 0.07);

    // Texto: blanco con un leve matiz del color de texto elegido, al 87 % y 60 %
    const [h5, s5] = hexAHsl(c5);
    const blanco = hslAHex([h5, Math.min(s5, 0.12), 0.97]);
    const texto = mezclar(bg, blanco, 0.87);
    const texto2 = mezclar(bg, blanco, 0.6);

    // Colores de marca: desaturados y aclarados hasta contraste AA sobre las superficies
    const adaptar = hex => {
      const [h, s, l] = hexAHsl(hex);
      return ajustarContraste(hslAHex([h, s * 0.82, l]), [bg, sup1, sup2], 4.5, +1);
    };
    const primario = adaptar(c1);
    const secundario = adaptar(c2);
    const acento = adaptar(c3);

    // Hero: versiones profundas del primario y secundario, con texto claro legible
    const profundo = hex => {
      const [h, s] = hexAHsl(hex);
      return ajustarContraste(hslAHex([h, s * 0.65, 0.22]), [texto], 4.5, -1);
    };

    return {
      '--bg': bg,
      '--surface': sup1,
      '--nav-bg': sup2,
      '--nav-text': texto,
      '--logo': primario,
      '--hero-1': profundo(c1),
      '--hero-2': profundo(c2),
      '--hero-text': texto,
      '--btn-bg': acento,
      '--btn-text': mejorTexto(acento, [bg, texto]),
      '--primario': primario,
      '--icono': secundario,
      '--acento': acento,
      '--texto': texto,
      '--texto-2': texto2,
      '--borde': mezclar(bg, '#ffffff', 0.12),
      '--footer-bg': mezclar(bg, '#000000', 0.4),
      '--footer-text': texto2,
      '--enlace': acento,
      '--sombra': 'none'
    };
  }

  function aplicar(elemento, variables) {
    Object.entries(variables).forEach(([k, v]) => elemento.style.setProperty(k, v));
  }

  // Paleta marcada como activa en configuracion-paleta.html (o null)
  function paletaActiva() {
    try {
      const paletas = JSON.parse(localStorage.getItem(CLAVE_PALETAS) || '[]');
      const activa = paletas.find(p => p.activa);
      return activa ? { nombre: activa.nombre, colores: activa.colores } : null;
    } catch (e) {
      return null;
    }
  }

  global.Tema = { CLAVE_PALETAS, COLORES_INICIALES, claro, oscuro, aplicar, paletaActiva, contraste };
})(window);
