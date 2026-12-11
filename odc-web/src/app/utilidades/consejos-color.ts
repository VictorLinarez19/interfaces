/* =====================================================================
   CONSEJOS DE COLOR
   Revisa una paleta y devuelve advertencias sobre tres temas:
   1. Armonía: colores que "pelean" entre sí (teoría del color).
   2. Daltonismo: colores que una persona daltónica no podría distinguir.
   3. Contraste: textos que se leerían mal (norma WCAG).
   Solo informa; el profesor decide si guarda la paleta igualmente.
   ===================================================================== */
import { ColoresPaleta, ROLES_COLOR, RolColor } from '../datos/modelos';
import { revisarContraste } from '../servicios/tema.service';
import {
  Lab, MODOS_VISION, ModoVision, contraste, diferenciaColor, diferenciaTono, formatoContraste, hexAHsl, hexALab,
  hslAHex, nombreColor, simularDaltonismo,
} from './color';

export type TemaConsejo = 'armonia' | 'vision' | 'contraste';
/** 'grave' = conviene corregirlo; 'aviso' = solo una sugerencia. */
export type NivelConsejo = 'grave' | 'aviso';

export interface Consejo {
  id: string;
  tema: TemaConsejo;
  nivel: NivelConsejo;
  titulo: string;
  detalle: string;
  roles: RolColor[];
  /** Colores involucrados, tal como se ven normalmente. */
  muestras: string[];
  /** Solo en daltonismo: cómo los vería esa persona. */
  simulado?: { modo: ModoVision; etiqueta: string; muestras: string[] };
  /** Solo en daltonismo: el par de colores revisado y su contraste mínimo (para buscar una sugerencia). */
  par?: { a: RolColor; b: RolColor; minimo: number };
}

/** Color alternativo, parecido al elegido, que sí se distingue con daltonismo. */
export interface Sugerencia { rol: RolColor; antes: string; despues: string }

const NOMBRE_MODO = Object.fromEntries(MODOS_VISION.map(m => [m.id, m.etiqueta.toLowerCase()])) as Record<ModoVision, string>;
const NOMBRE_CORTO: Record<RolColor, string> = {
  fondo: 'fondo', superficie: 'superficie', texto: 'texto', acento: 'acento', secundario: 'texto secundario',
};
/** Los colores que ocupan mucho espacio: un problema en ellos pesa más. */
const GRANDES: RolColor[] = ['fondo', 'superficie'];

/** ['fondo', 'acento'] → "fondo y acento" */
const enumerar = (roles: RolColor[]) => {
  const nombres = roles.map(r => NOMBRE_CORTO[r]);
  return nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}` : nombres[0] ?? '';
};
const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Cuánto "color" tiene (0 = gris). */
const croma = (l: Lab) => Math.hypot(l[1], l[2]);

/** Distancia entre dos tonos en el círculo cromático (0° a 180°). */
const distanciaTono = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

/** Color "intenso": bastante saturado y ni muy oscuro ni muy claro. */
const esIntenso = (hex: string) => {
  const [, s, l] = hexAHsl(hex);
  return s >= 0.5 && l >= 0.25 && l <= 0.78;
};

/* ------------------------------------------------------------ 1. armonía */
function revisarArmonia(c: ColoresPaleta): Consejo[] {
  const consejos: Consejo[] = [];
  const roles = ROLES_COLOR.map(r => r.clave);

  // Compara cada par de colores intensos.
  for (let i = 0; i < roles.length; i++) {
    for (let j = i + 1; j < roles.length; j++) {
      const [a, b] = [roles[i], roles[j]];
      if (!esIntenso(c[a]) || !esIntenso(c[b])) continue;
      const distancia = Math.round(distanciaTono(hexAHsl(c[a])[0], hexAHsl(c[b])[0]));
      const grande = GRANDES.includes(a) || GRANDES.includes(b);

      // Ni parecidos (≤ 30°), ni triádicos (~120°), ni complementarios (~180°): compiten.
      if (distancia > 32 && distancia < 100) {
        consejos.push({
          id: `choque-${a}-${b}`, tema: 'armonia', nivel: grande ? 'grave' : 'aviso',
          titulo: `${mayuscula(nombreColor(c[a]))} y ${nombreColor(c[b])} no combinan`,
          detalle: `${mayuscula(enumerar([a, b]))}: compiten entre sí. Baja la saturación de uno.`,
          roles: [a, b], muestras: [c[a], c[b]],
        });
      } else if (distancia >= 150 && contraste(c[a], c[b]) < 1.6) {
        // Complementarios intensos e igual de claros: el borde entre ellos "vibra".
        consejos.push({
          id: `vibra-${a}-${b}`, tema: 'armonia', nivel: 'grave',
          titulo: `${mayuscula(nombreColor(c[a]))} y ${nombreColor(c[b])} vibran`,
          detalle: `${mayuscula(enumerar([a, b]))}: igual de claros, cansan la vista. Oscurece uno.`,
          roles: [a, b], muestras: [c[a], c[b]],
        });
      }
    }
  }

  // Regla 60-30-10: el fondo debe ser neutro; lo intenso se deja para el acento.
  const [, sf, lf] = hexAHsl(c.fondo);
  if (sf >= 0.55 && lf >= 0.2 && lf <= 0.8) {
    consejos.push({
      id: 'fondo-saturado', tema: 'armonia', nivel: 'aviso',
      titulo: `Fondo ${nombreColor(c.fondo)} demasiado saturado`,
      detalle: 'Cansa la vista. Usa un tono más oscuro o apagado.',
      roles: ['fondo'], muestras: [c.fondo],
    });
  }

  // Más de dos colores intensos de tonos distintos.
  const intensos = roles.filter(r => esIntenso(c[r]));
  const tonos = intensos.map(r => hexAHsl(c[r])[0]);
  const distintos = tonos.filter((t, i) => tonos.slice(0, i).every(otro => distanciaTono(t, otro) > 30));
  if (distintos.length > 2) {
    consejos.push({
      id: 'muchos-intensos', tema: 'armonia', nivel: 'aviso',
      titulo: 'Demasiados colores intensos',
      detalle: `${distintos.length} tonos saturados. Usa uno o dos; el resto, neutros.`,
      roles: intensos, muestras: intensos.map(r => c[r]),
    });
  }
  return consejos;
}

/* ------------------------------------------------------------ 2. daltonismo */

/** Pares de colores que el usuario necesita poder distinguir, con su contraste mínimo. */
const PARES_IMPORTANTES: { a: RolColor; b: RolColor; minimo: number }[] = [
  { a: 'texto', b: 'fondo', minimo: 4.5 }, { a: 'texto', b: 'superficie', minimo: 4.5 },
  { a: 'secundario', b: 'fondo', minimo: 4.5 }, { a: 'secundario', b: 'superficie', minimo: 4.5 },
  { a: 'acento', b: 'fondo', minimo: 3 }, { a: 'acento', b: 'superficie', minimo: 3 },
  { a: 'acento', b: 'secundario', minimo: 3 }, { a: 'superficie', b: 'fondo', minimo: 3 },
];

/** Revisa un par de colores. Devuelve el problema que tiene con daltonismo, o null si se distinguen bien. */
function revisarPar(c: ColoresPaleta, a: RolColor, b: RolColor, minimo: number): Consejo | null {
  const [labA, labB] = [hexALab(c[a]), hexALab(c[b])];
  const diferenciaNormal = diferenciaColor(labA, labB);
  const tonoNormal = diferenciaTono(labA, labB);
  // Si ya se distinguen sobre todo por claridad, el daltonismo casi no les afecta.
  if (tonoNormal < 30) return null;

  // Busca el tipo de daltonismo con el que más se confunden.
  let peor: { modo: ModoVision; diferencia: number; tono: number; simA: string; simB: string } | null = null;
  for (const modo of ['protanopia', 'deuteranopia', 'tritanopia'] as ModoVision[]) {
    const [simA, simB] = [simularDaltonismo(c[a], modo), simularDaltonismo(c[b], modo)];
    const [A, B] = [hexALab(simA), hexALab(simB)];
    const diferencia = diferenciaColor(A, B);
    if (!peor || diferencia < peor.diferencia) peor = { modo, diferencia, tono: diferenciaTono(A, B), simA, simB };
  }
  if (!peor) return null;

  const base = {
    tema: 'vision' as const, roles: [a, b], muestras: [c[a], c[b]], par: { a, b, minimo },
    simulado: { modo: peor.modo, etiqueta: 'Así lo ven', muestras: [peor.simA, peor.simB] },
  };

  if (diferenciaNormal >= 30 && peor.diferencia < 20) {
    return {
      ...base, id: `vision-${a}-${b}`, nivel: 'grave',
      titulo: `Con ${NOMBRE_MODO[peor.modo]} no se distinguen`,
      detalle: `${mayuscula(enumerar([a, b]))} se ven iguales. Cambia la claridad de uno.`,
    };
  }
  if (peor.tono < tonoNormal * 0.5 && croma(labA) >= 20 && croma(labB) >= 20) {
    const suficiente = contraste(c[a], c[b]) >= minimo;
    return {
      ...base, id: `vision-tono-${a}-${b}`, nivel: suficiente ? 'aviso' : 'grave',
      titulo: suficiente ? `Con ${NOMBRE_MODO[peor.modo]} pierden el tono` : `Con ${NOMBRE_MODO[peor.modo]} casi no se distinguen`,
      detalle: `${mayuscula(enumerar([a, b]))} se ven del mismo tono` + (suficiente ? '.' : '. Aclara u oscurece uno.'),
    };
  }
  return null;
}

function revisarDaltonismo(c: ColoresPaleta): Consejo[] {
  return PARES_IMPORTANTES.map(({ a, b, minimo }) => revisarPar(c, a, b, minimo)).filter((x): x is Consejo => !!x);
}

/**
 * Busca el color más parecido al que eligió el usuario que sí cumple con el daltonismo:
 * prueba variaciones de claridad, saturación y tono (de menor a mayor cambio) de uno de
 * los dos colores del par, y se queda con la primera que no deja problemas nuevos.
 * Se prefiere cambiar el acento o los textos antes que el fondo o la superficie.
 */
export function sugerirColor(c: ColoresPaleta, consejo: Consejo): Sugerencia | null {
  if (!consejo.par) return null;
  const { a, b, minimo } = consejo.par;
  const antes = new Set(revisarDaltonismo(c).map(x => x.id));
  const fallosContraste = revisarLegibilidad(c).length;

  const candidatos: { rol: RolColor; hex: string; costo: number }[] = [];
  for (const rol of [a, b]) {
    const [h, s, l] = hexAHsl(c[rol]);
    const original = hexALab(c[rol]);
    const peso = GRANDES.includes(rol) ? 1.6 : 1; // tocar el fondo o la superficie "cuesta" más
    for (const dh of [0, -10, 10, -20, 20, -30, 30, -45, 45]) {
      for (const fs of [1, 0.8, 0.6, 0.4, 0.2]) {
        for (let nl = 0.04; nl <= 0.96; nl += 0.02) {
          const hex = hslAHex([(h + dh + 360) % 360, s * fs, nl]);
          if (hex === c[rol]) continue;
          candidatos.push({ rol, hex, costo: diferenciaColor(original, hexALab(hex)) * peso });
        }
      }
    }
  }
  candidatos.sort((x, y) => x.costo - y.costo);

  for (const { rol, hex } of candidatos) {
    const nueva = { ...c, [rol]: hex };
    if (revisarPar(nueva, a, b, minimo)) continue;                                // el par sigue fallando
    if (revisarDaltonismo(nueva).some(x => !antes.has(x.id))) continue;            // crearía otro problema
    if (revisarLegibilidad(nueva).length > fallosContraste) continue;               // empeoraría el contraste
    return { rol, antes: c[rol], despues: hex };
  }
  return null;
}

/* ------------------------------------------------------------ 3. contraste */
function revisarLegibilidad(c: ColoresPaleta): Consejo[] {
  return revisarContraste(c).filter(r => !r.cumple).map(r => ({
    id: `wcag-${r.id}`, tema: 'contraste' as const, nivel: 'grave' as const,
    titulo: `Poco contraste: ${r.descripcion.toLowerCase()}`,
    detalle: `${formatoContraste(r.relacion)} (mínimo ${r.tipo === 'texto' ? '4.5' : '3'}:1).`,
    roles: r.roles, muestras: [r.frente, r.fondo],
  }));
}

/** Todas las advertencias de una paleta, primero las graves. */
export function analizarPaleta(c: ColoresPaleta): Consejo[] {
  // Si el mismo problema aparece varias veces (colores repetidos), se muestra una sola vez.
  // Los de daltonismo no se juntan: cada par tiene su propia sugerencia de color.
  const unidos = new Map<string, Consejo>();
  for (const consejo of [...revisarArmonia(c), ...revisarDaltonismo(c), ...revisarLegibilidad(c)]) {
    const clave = consejo.tema === 'vision' ? consejo.id : consejo.titulo;
    const previo = unidos.get(clave);
    if (!previo) {
      unidos.set(clave, { ...consejo, roles: [...consejo.roles], muestras: [...consejo.muestras] });
      continue;
    }
    for (const rol of consejo.roles) {
      if (!previo.roles.includes(rol)) { previo.roles.push(rol); previo.muestras.push(c[rol]); }
    }
    if (consejo.nivel === 'grave') previo.nivel = 'grave';
    previo.detalle = previo.detalle.replace(/^[^:]+:/, `${mayuscula(enumerar(previo.roles))}:`);
  }
  return [...unidos.values()].sort((x, y) => (x.nivel === y.nivel ? 0 : x.nivel === 'grave' ? -1 : 1));
}

/* ------------------------------------------------------------ paleta sugerida */

export interface PaletaSugerida {
  colores: ColoresPaleta;
  /** Colores que cambiaron respecto a los del usuario. */
  cambios: RolColor[];
  /** Advertencias que quedan (0 = cumple con todo). */
  restantes: number;
}

/** Puntos de castigo de una paleta: cuantas más advertencias (y más graves), peor. */
function castigo(c: ColoresPaleta): number {
  const advertencias = [...revisarArmonia(c), ...revisarDaltonismo(c), ...revisarLegibilidad(c)]
    .reduce((total, x) => total + (x.nivel === 'grave' ? 1000 : 400), 0);
  // La superficie tiene que seguir notándose sobre el fondo (si no, se pierden paneles y tarjetas).
  const superficieVisible = diferenciaColor(hexALab(c.fondo), hexALab(c.superficie)) >= 5 ? 0 : 1000;
  return advertencias + superficieVisible;
}

/**
 * Propone una paleta parecida a la del usuario que cumple con todo (armonía, daltonismo y contraste).
 * Va color por color probando variaciones de claridad, saturación y tono, y se queda con la que
 * quita más advertencias cambiando lo mínimo (la distancia ΔE a cada color original es el «costo»).
 * Repite hasta que ya no mejora. Devuelve null si la paleta ya no tiene advertencias.
 */
export function sugerirPaleta(original: ColoresPaleta): PaletaSugerida | null {
  if (castigo(original) === 0) return null;
  const roles = ROLES_COLOR.map(r => r.clave);
  const labOriginal = Object.fromEntries(roles.map(r => [r, hexALab(original[r])])) as Record<RolColor, Lab>;

  // Variaciones de cada color, de la más parecida a la menos parecida.
  const variaciones = {} as Record<RolColor, { hex: string; costo: number }[]>;
  for (const rol of roles) {
    const [h, s] = hexAHsl(original[rol]);
    const peso = GRANDES.includes(rol) ? 1.3 : 1;
    const vistos = new Set<string>();
    const lista = [{ hex: original[rol], costo: 0 }];
    for (const dh of [0, -10, 10, -20, 20, -35, 35, -60, 60]) {
      for (const fs of [1, 0.75, 0.5, 0.25]) {
        for (let l = 0.04; l <= 0.97; l += 0.03) {
          const hex = hslAHex([(h + dh + 360) % 360, s * fs, l]);
          if (vistos.has(hex) || hex === original[rol]) continue;
          vistos.add(hex);
          lista.push({ hex, costo: diferenciaColor(labOriginal[rol], hexALab(hex)) * peso });
        }
      }
    }
    variaciones[rol] = lista.sort((a, b) => a.costo - b.costo);
  }

  const actual = { ...original };
  const costos = Object.fromEntries(roles.map(r => [r, 0])) as Record<RolColor, number>;
  let puntaje = castigo(actual);

  for (let vuelta = 0; vuelta < 6; vuelta++) {
    let mejoro = false;
    for (const rol of roles) {
      const otros = roles.reduce((t, r) => (r === rol ? t : t + costos[r]), 0);
      let mejor = { hex: actual[rol], costo: costos[rol], puntaje };
      for (const v of variaciones[rol]) {
        // Ordenadas por costo: a partir de aquí ninguna puede ganar aunque no tenga advertencias.
        if (otros + v.costo >= mejor.puntaje) break;
        const p = castigo({ ...actual, [rol]: v.hex }) + otros + v.costo;
        if (p < mejor.puntaje - 1e-6) mejor = { hex: v.hex, costo: v.costo, puntaje: p };
      }
      if (mejor.hex !== actual[rol]) {
        actual[rol] = mejor.hex;
        costos[rol] = mejor.costo;
        puntaje = mejor.puntaje;
        mejoro = true;
      }
    }
    if (!mejoro) break;
  }

  const cambios = roles.filter(r => actual[r] !== original[r]);
  if (!cambios.length) return null;
  return { colores: actual, cambios, restantes: analizarPaleta(actual).length };
}
