/** Unidades del programa sinóptico de Organización del Computador (UJAP, 2024). */
export interface CourseUnit {
  n: number;
  roman: string;
  title: string;
  short: string;
  summary: string;
  topics: string[];
  /** Fotografía de la unidad (carpeta public/units). */
  img: string;
}

export const UNITS: CourseUnit[] = [
  {
    n: 1, img: 'units/u1.webp', roman: 'I', title: 'Historia de la Computación', short: 'Historia',
    summary: 'De los bulbos y transistores a las microcomputadoras.',
    topics: ['Bulbos', 'Transistores', 'Mainframes', 'Microcomputadoras'],
  },
  {
    n: 2, img: 'units/u2.webp', roman: 'II', title: 'Organización Interna del Computador', short: 'Organización',
    summary: 'Componentes del computador y los buses de datos, direcciones y control.',
    topics: ['Bus de datos', 'Bus de direcciones', 'Bus de control'],
  },
  {
    n: 3, img: 'units/u3.webp', roman: 'III', title: 'Los Procesadores', short: 'Procesadores',
    summary: 'Funcionamiento del procesador, microprogramación y multiprocesamiento.',
    topics: ['Ciclo de instrucción', 'Microprogramación', 'Multiprocesamiento'],
  },
  {
    n: 4, img: 'units/u4.webp', roman: 'IV', title: 'Memoria', short: 'Memoria',
    summary: 'Memoria RAM, almacenamiento secundario y memoria virtual.',
    topics: ['RAM', 'Almacenamiento secundario', 'Memoria virtual'],
  },
  {
    n: 5, img: 'units/u5.webp', roman: 'V', title: 'Dispositivos de Entrada y Salida', short: 'Entrada / Salida',
    summary: 'Periféricos, prioridades de operación e interrupciones (IRQ).',
    topics: ['Periféricos', 'Prioridades', 'IRQ'],
  },
  {
    n: 6, img: 'units/u6.webp', roman: 'VI', title: 'Bases de la Programación de un Computador', short: 'Programación',
    summary: 'Código máquina, ensamblador, lenguajes de alto nivel y arranque del sistema.',
    topics: ['Código máquina', 'Assembler', 'Arranque del SO'],
  },
  {
    n: 7, img: 'units/u7.webp', roman: 'VII', title: 'Fundamentos para el Diseño de Computadora', short: 'Diseño',
    summary: 'Rendimiento y diseño de los componentes de una computadora.',
    topics: ['Rendimiento', 'Diseño de componentes', 'Hardware + software'],
  },
];

export const COURSE = {
  code: 'ODC 06304',
  name: 'Organización del Computador',
  university: 'Universidad José Antonio Páez',
  faculty: 'Facultad de Ingeniería',
  career: 'Ingeniería en Computación',
  description:
    'Analiza la evolución histórica y comprende el funcionamiento interno de las computadoras, así como su impacto ' +
    'en la sociedad y la tecnología, proporcionando una comprensión completa del funcionamiento y diseño de los ' +
    'sistemas computacionales, para enfrentar los desafíos actuales y futuros en el campo de la tecnología de la información.',
  semester: '6º semestre',
  credits: 3,
  hoursWeek: 'T2 · P2',
  hoursTotal: 192,
  prerequisite: '81 U.C.',
  year: 2024,
};
