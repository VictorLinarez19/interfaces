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
están en [`src/app/core/demo-users.ts`](src/app/core/demo-users.ts). En la pantalla de ingreso, el
botón **«Usar cuenta demo»** rellena la cuenta correspondiente al tipo de usuario seleccionado.
También puedes crear cuentas nuevas desde **Registro**.

Para empezar de cero, borra los datos del sitio en el navegador (DevTools → Application →
Storage → *Clear site data*).

## Rutas

| Ruta                     | Vista                                   | Acceso            |
| ------------------------ | --------------------------------------- | ----------------- |
| `/`                      | Landing (banner 3D + 7 unidades)        | Público           |
| `/login`                 | Inicio de sesión con tipo de usuario    | Solo sin sesión   |
| `/register`              | Registro con validaciones               | Solo sin sesión   |
| `/student`               | Vista estudiante (sin contenido aún)    | Rol estudiante    |
| `/professor`             | Panel principal del profesor            | Rol profesor      |
| `/professor/colors`      | Configuración de paletas de color       | Rol profesor      |
| `/professor/typography`  | Configuración tipográfica               | Rol profesor      |

Los guards redirigen a cada usuario a su propia vista si intenta entrar a la del otro rol.

## Diseño de la interfaz

- **Desplazamiento:** landing, login, registro y vistas de usuario se desplazan con normalidad.
  Colores y Tipografía ocupan exactamente la pantalla; en pantallas pequeñas se dividen en
  pestañas (Formulario · Vista previa · Guardadas).
- **Barra superior:** botón de **modo nocturno** (paleta activa tal cual) / modo claro (versión
  clara generada de la misma paleta). En la vista del profesor, el botón **Configuración** abre
  Colores y Tipografía. En landing, login y registro la navegación (Inicio · Contenido ·
  Ingresar/Registro) va centrada en una cápsula sombreada que resalta la sección actual; en
  móvil pasa a una segunda fila.
- **Pie de página** (`shared/footer.ts`): nombre de la materia, universidad y enlaces; aparece
  en landing, login, registro y la vista del estudiante.
- **Landing:** banner con CPU 3D desarmable (CSS puro) con leyenda de sus capas, y las 7 unidades
  con su fotografía (`public/units/u1…u7.webp`).
- **Fondo ilustrado:** `public/bg-pattern.png` se usa como máscara, así que toma el color de la
  paleta activa (y del modo nocturno/claro).
- Paleta por defecto: **Space Cadet**. Tipografías integradas: Space Grotesk, Inter (autoalojadas
  con `@fontsource`), Arial y Times New Roman.

## Configuración de colores (`/professor/colors`)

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

## Configuración tipográfica (`/professor/typography`)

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
| `odc.users`, `odc.session`              | Usuarios y sesión simulada      |
| `odc.palettes`, `odc.palette.active`    | Paletas y paleta activa         |
| `odc.typography`, `odc.typography.active` | Configuraciones tipográficas  |
| `odc.night`                             | Modo nocturno activado o no     |
| `odc.theme.vars`, `odc.type.vars`       | Variables para el arranque      |

Las fuentes `.ttf` subidas viven en IndexedDB (base `odc-fonts`, almacén `fonts`).

## Arquitectura

Angular 22 con componentes *standalone*, signals, Router con carga diferida y modo *zoneless*.

```
src/app/
├─ core/      servicios (auth, tema, tipografía, fuentes), color/WCAG/CVD, modelos, datos
├─ shared/    barra superior, icono, logo, modal, confirmación de borrado, toasts, CPU 3D, filtros SVG
└─ pages/     landing, auth (login/registro), student, professor (inicio, colores, tipografía)
```

Las vistas HTML originales (`home.html`, `configuracion-paleta.html`,
`configuracion-tipografia.html`, `tema.js`) se conservan en la carpeta superior como referencia.
