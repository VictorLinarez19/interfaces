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
  nombreColor, simularDaltonismo,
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
}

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

function revisarDaltonismo(c: ColoresPaleta): Consejo[] {
  const consejos: Consejo[] = [];
  for (const { a, b, minimo } of PARES_IMPORTANTES) {
    const [labA, labB] = [hexALab(c[a]), hexALab(c[b])];
    const diferenciaNormal = diferenciaColor(labA, labB);
    const tonoNormal = diferenciaTono(labA, labB);
    // Si ya se distinguen sobre todo por claridad, el daltonismo casi no les afecta.
    if (tonoNormal < 30) continue;

    // Busca el tipo de daltonismo con el que más se confunden.
    let peor: { modo: ModoVision; diferencia: number; tono: number; simA: string; simB: string } | null = null;
    for (const modo of ['protanopia', 'deuteranopia', 'tritanopia'] as ModoVision[]) {
      const [simA, simB] = [simularDaltonismo(c[a], modo), simularDaltonismo(c[b], modo)];
      const [A, B] = [hexALab(simA), hexALab(simB)];
      const diferencia = diferenciaColor(A, B);
      if (!peor || diferencia < peor.diferencia) peor = { modo, diferencia, tono: diferenciaTono(A, B), simA, simB };
    }
    if (!peor) continue;

    const base = {
      tema: 'vision' as const, roles: [a, b], muestras: [c[a], c[b]],
      simulado: { modo: peor.modo, etiqueta: 'Así lo ven', muestras: [peor.simA, peor.simB] },
    };

    if (diferenciaNormal >= 30 && peor.diferencia < 20) {
      consejos.push({
        ...base, id: `vision-${a}-${b}`, nivel: 'grave',
        titulo: `Con ${NOMBRE_MODO[peor.modo]} no se distinguen`,
        detalle: `${mayuscula(enumerar([a, b]))} se ven iguales. Cambia la claridad de uno.`,
      });
    } else if (peor.tono < tonoNormal * 0.5 && croma(labA) >= 20 && croma(labB) >= 20) {
      const suficiente = contraste(c[a], c[b]) >= minimo;
      consejos.push({
        ...base, id: `vision-tono-${a}-${b}`, nivel: suficiente ? 'aviso' : 'grave',
        titulo: suficiente ? `Con ${NOMBRE_MODO[peor.modo]} pierden el tono` : `Con ${NOMBRE_MODO[peor.modo]} casi no se distinguen`,
        detalle: `${mayuscula(enumerar([a, b]))} se ven del mismo tono` + (suficiente ? '.' : '. Aclara u oscurece uno.'),
      });
    }
  }
  return consejos;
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
  const unidos = new Map<string, Consejo>();
  for (const consejo of [...revisarArmonia(c), ...revisarDaltonismo(c), ...revisarLegibilidad(c)]) {
    const previo = unidos.get(consejo.titulo);
    if (!previo) {
      unidos.set(consejo.titulo, { ...consejo, roles: [...consejo.roles], muestras: [...consejo.muestras] });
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
