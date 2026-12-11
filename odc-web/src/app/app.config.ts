/* =====================================================================
   CONFIGURACIÓN GENERAL
   Activa el enrutador (las rutas de app.rutas.ts) con dos opciones:
   · withComponentInputBinding: los parámetros de la URL (?como=profesor) llegan a la página como entradas.
   · withInMemoryScrolling: al cambiar de página se vuelve arriba, y los enlaces #seccion bajan hasta ella.
   ===================================================================== */
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { rutas } from './app.rutas';

export const configuracion: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      rutas,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' }),
    ),
  ],
};
