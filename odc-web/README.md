# Organización del Computador

Plataforma web académica para la asignatura **Organización del Computador (ODC 06304)** de la
Universidad José Antonio Páez — Facultad de Ingeniería. Primera evaluación del proyecto.

> **Demostración académica.** La autenticación es simulada: usuarios, sesiones y configuraciones se
> guardan en el almacenamiento local del navegador (`localStorage` / `IndexedDB`). No hay backend
> ni cifrado real; **no uses contraseñas reales**.

## Requisitos y ejecución

- Node.js 20.19+ (o 22.12+) y npm.

```bash
npm install
npm start          # servidor de desarrollo en http://localhost:4200
npm run build      # compilación de producción en dist/odc-web
```

### Cuentas de demostración

Al iniciar por primera vez se crean una cuenta de **profesor** y una de **estudiante**. Sus datos
están en [`src/app/datos/usuarios-demo.ts`](src/app/datos/usuarios-demo.ts). En la pantalla de ingreso, el
botón **«Usar cuenta demo»** rellena la cuenta correspondiente al tipo de usuario seleccionado.
También puedes crear cuentas nuevas desde **Registro**.

Para empezar de cero, borra los datos del sitio en el navegador (DevTools → Application →
Storage → *Clear site data*).

## Rutas

| Ruta                     | Vista                                   | Acceso            |
| ------------------------ | --------------------------------------- | ----------------- |
| `/`                      | Inicio (banner 3D + carrusel de unidades) | Público         |
| `/ingresar`              | Ingreso con tipo de usuario             | Solo sin sesión   |
| `/registro`              | Registro con validaciones               | Solo sin sesión   |
| `/estudiante`            | Vista estudiante (sin contenido aún)    | Rol estudiante    |
| `/profesor`              | Panel principal del profesor            | Rol profesor      |
| `/profesor/colores`      | Configuración de paletas de color       | Rol profesor      |
| `/profesor/tipografia`   | Configuración tipográfica               | Rol profesor      |

Las guardias (`servicios/guardias.ts`) mandan a cada usuario a su propia vista si intenta entrar a la del otro rol.

## Diseño de la interfaz

- **Desplazamiento:** landing, login, registro y vistas de usuario se desplazan con normalidad.
  Colores y Tipografía ocupan exactamente la pantalla; en pantallas pequeñas se dividen en
  pestañas (Formulario · Vista previa · Guardadas).
- **Barra superior:** botón de **modo nocturno** (paleta activa tal cual) / modo claro (versión
  clara generada de la misma paleta). En la vista del profesor, el botón **Configuración** abre
  Colores y Tipografía. En inicio, ingresar y registro el menú central (Inicio · Contenido ·
  Ingresar/Registro) marca la sección actual con un sombreado inferior que se desliza al cambiar.
- **Pie de página** (`componentes/pie-pagina.ts`): nombre de la materia, universidad y enlaces.
- **Inicio:** banner con procesador 3D desarmable (CSS puro) y un **carrusel a todo el ancho**
  con las 7 unidades (`componentes/carrusel-unidades.ts`): se desliza con el dedo, arrastrando
  con el mouse, con las flechas laterales o con el teclado.
- **Fondo ilustrado:** `public/imagenes/fondo.png` se usa como máscara, así que toma el color de la
  paleta activa (y del modo nocturno/claro).
- Paleta por defecto: **Space Cadet**. Tipografías integradas: Space Grotesk, Inter (autoalojadas
  con `@fontsource`), Arial y Times New Roman.

## Configuración de colores (`/profesor/colores`)

- Formulario con nombre y cinco colores (fondo, superficie, texto, acento y texto secundario),
  cada uno con selector visual y campo hexadecimal.
- **Vista previa:** una réplica a escala de la landing con los colores del formulario (en el modo
  actual, nocturno o claro). «Previsualizar» los aplica temporalmente a toda la plataforma.
- **Daltonismo:** simulación de protanopia, deuteranopia y tritanopia (matrices de Machado et al.,
  2009) en la vista previa; «Comparar» muestra las cuatro versiones lado a lado.
- **Paletas guardadas:** botón al pie del formulario que abre un panel lateral (se cierra con ✕,
  Esc o clic fuera). Aplicar, editar, duplicar, eliminar, fecha y distintivo *Activa*. Eliminar la
  paleta activa exige elegir otra para reemplazarla.

### Cómo capturar la evidencia de daltonismo

1. Ingresa como profesor y abre **Configuración → Colores**.
2. Pulsa **«Comparar»** en la vista previa.
3. Captura el modal (Windows: `Win + Shift + S`; macOS: `Cmd + Shift + 4`).

## Configuración tipográfica (`/profesor/tipografia`)

- Nombre, subida de archivos **.ttf** (máx. 6 MB, validados y cargados con la API `FontFace`,
  guardados en IndexedDB), selector de fuente para títulos y párrafos.
- Tres tamaños numéricos con validación: título 28–96 px, subtítulo 16–56 px, párrafo 12–22 px,
  con jerarquía obligatoria (título > subtítulo > párrafo).
- Vista previa en la misma réplica de la landing y panel lateral de tipografías guardadas
  (aplicar / editar / eliminar). Eliminar la configuración activa exige elegir otra; una fuente
  subida no puede borrarse mientras se use.

## Persistencia global

La paleta y la tipografía activas se aplican como variables CSS en `:root` y se guardan en
`localStorage`. Un script en `index.html` las restaura antes de que arranque Angular, así que no
hay parpadeo de colores al recargar.

| Clave (`localStorage`)                  | Contenido                       |
| --------------------------------------- | ------------------------------- |
| `odc.usuarios`, `odc.sesion`            | Usuarios y sesión simulada      |
| `odc.paletas`, `odc.paleta.activa`      | Paletas y paleta activa         |
| `odc.tipografias`, `odc.tipografia.activa` | Configuraciones tipográficas |
| `odc.nocturno`                          | Modo nocturno activado o no     |
| `odc.tema.variables`, `odc.tipografia.variables` | Variables para el arranque |
| `odc.version`                           | Versión de los datos (si cambia, se borran) |

Las fuentes `.ttf` subidas viven en IndexedDB (base `odc-fuentes`, tabla `fuentes`).

## Guía del código

Todo el código está en español y cada archivo empieza con un comentario que explica para qué
sirve. La idea general es separar **qué se ve** (páginas y componentes) de **qué se guarda y
calcula** (servicios, datos y utilidades).

```
src/
├─ index.html            Página base. Su script aplica los colores guardados antes de cargar.
├─ main.ts               Punto de partida: arranca la aplicación.
├─ styles.css            Estilos generales (botones, campos, colores, menú central...).
└─ app/
   ├─ app.ts             Componente raíz: contiene todas las páginas y los avisos.
   ├─ app.config.ts      Configuración general (activa el enrutador).
   ├─ app.rutas.ts       Qué página se abre en cada dirección (/ingresar, /profesor...).
   │
   ├─ datos/             Información fija y la "forma" de los datos.
   │  ├─ modelos.ts         Tipos: Usuario, Sesion, Paleta, ConfigTipografia...
   │  ├─ materia.ts         Nombre de la materia y las 7 unidades (textos e imágenes).
   │  └─ usuarios-demo.ts   Cuentas de prueba.
   │
   ├─ servicios/         Lógica que comparten varias páginas (no dibujan nada).
   │  ├─ almacenamiento.service.ts  Guardar y leer datos en el navegador (localStorage).
   │  ├─ sesion.service.ts          Registro, ingreso y salida.
   │  ├─ guardias.ts                Quién puede entrar a cada página.
   │  ├─ tema.service.ts            Paletas de colores, modo día/noche.
   │  ├─ tipografia.service.ts      Configuraciones de letra y fuentes subidas.
   │  ├─ fuentes-db.service.ts      Guarda los archivos .ttf (IndexedDB).
   │  └─ avisos.service.ts          Mensajes emergentes ("Paleta guardada").
   │
   ├─ utilidades/        Funciones matemáticas puras.
   │  ├─ color.ts           Conversión de colores, contraste WCAG, simulación de daltonismo.
   │  └─ consejos-color.ts  Revisa una paleta y da advertencias.
   │
   ├─ componentes/       Piezas visuales que se reutilizan.
   │  ├─ barra-superior.ts      Barra de arriba (logo, menú central, modo nocturno).
   │  ├─ indicador-menu.ts      Sombreado que se desliza bajo la sección actual.
   │  ├─ pie-pagina.ts          Pie de página.
   │  ├─ carrusel-unidades.ts   Carrusel de las 7 unidades.
   │  ├─ procesador-3d.ts       Procesador 3D del banner.
   │  ├─ vista-previa.ts        Inicio en miniatura (para Colores y Tipografía).
   │  ├─ modal.ts, confirmar-borrado.ts, consejos-paleta.ts   Ventanas emergentes.
   │  ├─ avisos.ts, animacion-check.ts                         Mensajes y su animación.
   │  └─ icono.ts, logo.ts, filtros-daltonismo.ts
   │
   └─ paginas/           Una carpeta por pantalla.
      ├─ inicio/            Página principal.
      ├─ acceso/            Ingresar y Registro (comparten marco-acceso.ts).
      ├─ estudiante/        Vista del estudiante.
      └─ profesor/          marco-profesor.ts (barra con menú), panel, colores/ y tipografia/.
```

### Conceptos de Angular que aparecen

| Concepto | Qué es, en pocas palabras | Dónde verlo |
| -------- | ------------------------- | ----------- |
| **Componente** | Una pieza de pantalla: su HTML (`template`), su CSS (`styles`) y su código (la clase). | Cualquier archivo de `componentes/` o `paginas/` |
| **Servicio** | Una clase que guarda datos o lógica y que comparten varias pantallas. Se pide con `inject(...)`. | `servicios/` |
| **Señal** (`signal`) | Una variable "viva": cuando cambia, la pantalla se actualiza sola. Se lee con `nombre()` y se cambia con `.set(...)`. | `sesion.service.ts` → `sesion` |
| **`computed`** | Un valor que se calcula a partir de señales y se recalcula solo. | `colores.ts` → `hayCambios` |
| **`effect`** | Código que se vuelve a ejecutar cada vez que cambian las señales que lee. | `tema.service.ts` (pinta la página) |
| **`input` / `output`** | Datos que un componente recibe de su padre / avisos que le manda. | `modal.ts` → `abierto`, `cerrado` |
| **Plantilla** | `{{ valor }}` muestra un dato, `[propiedad]="..."` lo asigna, `(evento)="..."` reacciona a un clic, `@if` y `@for` muestran u ocultan y repiten. | Cualquier `.html` |
| **Rutas y guardias** | Qué página se abre en cada URL y quién puede entrar. | `app.rutas.ts`, `servicios/guardias.ts` |

> Los nombres de las **clases CSS** (`.btn`, `.pane`, `.field`...) se dejaron en inglés porque son
> nombres de diseño muy comunes; los comentarios de los estilos sí están en español.

### Imágenes (`public/`)

```
public/
├─ favicon.svg / favicon.ico     Ícono de la pestaña (el .ico es para navegadores antiguos).
└─ imagenes/
   ├─ fondo.png                  Dibujo de fondo (se tiñe con el color de la paleta activa).
   └─ unidades/01-…07-….webp     Foto de cada unidad del carrusel.
```

## Arquitectura

Angular 22 con componentes *standalone*, signals, Router con carga diferida y modo *zoneless*.
