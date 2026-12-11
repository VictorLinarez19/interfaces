/* =====================================================================
   DATOS DE LA MATERIA
   Información fija de Organización del Computador (programa UJAP 2024).
   Si hay que cambiar un texto de las unidades, se cambia aquí.
   ===================================================================== */

/** Una unidad del programa. */
export interface Unidad {
  numero: number;
  romano: string;
  titulo: string;
  resumen: string;
  /** Foto de la unidad (carpeta public/imagenes/unidades). */
  imagen: string;
}

export const UNIDADES: Unidad[] = [
  {
    numero: 1, romano: 'I', imagen: 'imagenes/unidades/01-historia-computacion.webp',
    titulo: 'Historia de la Computación',
    resumen: 'De los bulbos y transistores a las microcomputadoras.',
  },
  {
    numero: 2, romano: 'II', imagen: 'imagenes/unidades/02-organizacion-interna.webp',
    titulo: 'Organización Interna del Computador',
    resumen: 'Componentes del computador y los buses de datos, direcciones y control.',
  },
  {
    numero: 3, romano: 'III', imagen: 'imagenes/unidades/03-procesadores.webp',
    titulo: 'Los Procesadores',
    resumen: 'Funcionamiento del procesador, microprogramación y multiprocesamiento.',
  },
  {
    numero: 4, romano: 'IV', imagen: 'imagenes/unidades/04-memoria.webp',
    titulo: 'Memoria',
    resumen: 'Memoria RAM, almacenamiento secundario y memoria virtual.',
  },
  {
    numero: 5, romano: 'V', imagen: 'imagenes/unidades/05-entrada-salida.webp',
    titulo: 'Dispositivos de Entrada y Salida',
    resumen: 'Periféricos, prioridades de operación e interrupciones (IRQ).',
  },
  {
    numero: 6, romano: 'VI', imagen: 'imagenes/unidades/06-programacion.webp',
    titulo: 'Bases de la Programación de un Computador',
    resumen: 'Código máquina, ensamblador, lenguajes de alto nivel y arranque del sistema.',
  },
  {
    numero: 7, romano: 'VII', imagen: 'imagenes/unidades/07-diseno-computadora.webp',
    titulo: 'Fundamentos para el Diseño de Computadora',
    resumen: 'Rendimiento y diseño de los componentes de una computadora.',
  },
];

export const MATERIA = {
  nombre: 'Organización del Computador',
  universidad: 'Universidad José Antonio Páez',
  facultad: 'Facultad de Ingeniería',
  descripcion:
    'Analiza la evolución histórica y comprende el funcionamiento interno de las computadoras, así como su impacto ' +
    'en la sociedad y la tecnología, proporcionando una comprensión completa del funcionamiento y diseño de los ' +
    'sistemas computacionales, para enfrentar los desafíos actuales y futuros en el campo de la tecnología de la información.',
};
