import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnDestroy, computed, effect, inject, signal, untracked } from '@angular/core';
import { Alternativa, ConfirmarBorrado } from '../../../componentes/confirmar-borrado';
import { ConsejosPaleta } from '../../../componentes/consejos-paleta';
import { Icono } from '../../../componentes/icono';
import { Modal } from '../../../componentes/modal';
import { VistaPrevia } from '../../../componentes/vista-previa';
import { ColoresPaleta, Paleta, ROLES_COLOR, RolColor } from '../../../datos/modelos';
import { AvisosService } from '../../../servicios/avisos.service';
import { TemaService } from '../../../servicios/tema.service';
import { MODOS_VISION, ModoVision, normalizarHex } from '../../../utilidades/color';
import {
  Consejo, PaletaSugerida, Sugerencia, analizarPaleta, sugerirColor, sugerirPaleta,
} from '../../../utilidades/consejos-color';

/** En celular se ve una sola zona a la vez: el formulario o la vista previa. */
type Zona = 'formulario' | 'vista';

/** Paleta que se está revisando en la ventana de advertencias, y qué acción espera confirmación. */
interface Revision {
  nombre: string;
  colores: ColoresPaleta;
  accion: 'ver' | 'guardar' | 'aplicar';
  paleta?: Paleta;
  /** Al aplicar una paleta guardada solo se revisa el daltonismo. */
  soloVision?: boolean;
}

/** Al aplicar una paleta guardada solo interesan los problemas de daltonismo. */
const deDaltonismo = (c: ColoresPaleta) => analizarPaleta(c).filter(x => x.tema === 'vision');

/**
 * PÁGINA COLORES (profesor)
 * · Izquierda: formulario para crear o editar una paleta de 5 colores.
 * · Derecha: vista previa del inicio con esos colores (y simulación de daltonismo).
 * · Botón de abajo: abre el panel lateral con las paletas guardadas.
 */
@Component({
  selector: 'app-colores',
  imports: [VistaPrevia, Icono, Modal, ConfirmarBorrado, DatePipe, ConsejosPaleta],
  host: { '(document:keydown.escape)': 'panelGuardadas.set(false)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './colores.html',
  styleUrls: ['../configuracion.css', './colores.css'],
})
export class Colores implements OnDestroy {
  protected tema = inject(TemaService);
  private avisos = inject(AvisosService);

  protected roles = ROLES_COLOR;
  protected modosVision = MODOS_VISION;

  /* ------------------------------------------------------------ estado del formulario */

  /** Id de la paleta que se está editando (null = paleta nueva). */
  protected idEditando = signal<string | null>(null);
  protected nombre = signal('');
  /** Colores que se están eligiendo (aún sin guardar). */
  protected borrador = signal<ColoresPaleta>({ ...this.tema.activa().colores });
  /** Lo que está escrito en cada casilla #hex (puede estar a medio escribir). */
  protected textoHex = signal<Record<RolColor, string>>({ ...this.tema.activa().colores });
  protected errorNombre = signal<string | null>(null);
  protected aplicarAlGuardar = signal(false);
  protected enviado = signal(false);

  protected zona = signal<Zona>('formulario');
  protected panelGuardadas = signal(false);
  protected visionVistaPrevia = signal<ModoVision>('normal');
  protected comparacionAbierta = signal(false);
  /** Paleta que se quiere borrar (abre la confirmación). */
  protected aBorrar = signal<Paleta | null>(null);
  protected revision = signal<Revision | null>(null);

  /* ------------------------------------------------------------ valores calculados
     "computed" se recalcula solo cuando cambia alguna señal que usa. */

  protected editando = computed(() => this.tema.paletas().find(p => p.id === this.idEditando()) ?? null);

  /** Casillas #hex mal escritas, con su mensaje de error. */
  protected erroresHex = computed(() => {
    const errores: Partial<Record<RolColor, string>> = {};
    for (const r of ROLES_COLOR) {
      if (!normalizarHex(this.textoHex()[r.clave])) errores[r.clave] = 'Usa el formato #RRGGBB (ej. #0B0D10).';
    }
    return errores;
  });
  protected hayErroresHex = computed(() => Object.keys(this.erroresHex()).length > 0);

  /** Advertencias de armonía, daltonismo y contraste del borrador (en vivo). */
  protected consejos = computed<Consejo[]>(() => (this.hayErroresHex() ? [] : analizarPaleta(this.borrador())));
  protected hayGraves = computed(() => this.consejos().some(c => c.nivel === 'grave'));
  /** Colores que tienen alguna advertencia (se marcan con un triángulo). */
  protected rolesConAviso = computed(() => new Set(this.consejos().flatMap(c => c.roles)));

  protected avisosDelRol(rol: RolColor): string {
    return this.consejos().filter(c => c.roles.includes(rol)).map(c => c.titulo).join(' · ');
  }

  /** Contenido de la ventana de advertencias. */
  protected consejosRevision = computed(() => {
    const r = this.revision();
    if (!r) return [];
    return r.soloVision ? deDaltonismo(r.colores) : analizarPaleta(r.colores);
  });
  /** Para cada problema de daltonismo, el color más parecido que sí se distingue. */
  protected sugerenciasRevision = computed(() => {
    const r = this.revision();
    const mapa: Record<string, Sugerencia | null> = {};
    if (r) for (const c of this.consejosRevision()) if (c.tema === 'vision') mapa[c.id] = sugerirColor(r.colores, c);
    return mapa;
  });

  /**
   * Paleta completa sugerida para la ventana de advertencias: parecida a la del usuario
   * y sin ninguna advertencia. Se calcula un instante después de abrir la ventana
   * (tarda unas décimas de segundo) para que la ventana aparezca sin esperar.
   */
  protected paletaSugerida = signal<PaletaSugerida | null | 'buscando'>(null);
  protected sugerida = computed(() => {
    const p = this.paletaSugerida();
    return p && p !== 'buscando' ? p : null;
  });
  protected nombreRol = Object.fromEntries(ROLES_COLOR.map(r => [r.clave, r.etiqueta])) as Record<RolColor, string>;

  protected enPrueba = computed(() => this.tema.prueba() !== null);

  /** ¿Hay cambios sin guardar? */
  protected hayCambios = computed(() => {
    const base = this.editando()?.colores ?? this.tema.activa().colores;
    const b = this.borrador();
    return ROLES_COLOR.some(r => b[r.clave] !== base[r.clave]) || (!!this.editando() && this.nombre().trim() !== this.editando()!.nombre);
  });

  /** Ya está guardada y no se ha tocado nada desde entonces: no hay nada que guardar. */
  protected sinCambiosPorGuardar = computed(() => !!this.editando() && !this.hayCambios());

  /** Paletas que se pueden aplicar en lugar de la que se va a borrar. */
  protected alternativas = computed<Alternativa[]>(() => {
    const borrar = this.aBorrar();
    if (!borrar) return [];
    return this.tema.paletas()
      .filter(p => p.id !== borrar.id)
      .map(p => ({ id: p.id, nombre: p.nombre, muestras: this.muestras(p.colores) }));
  });

  constructor() {
    effect(onCleanup => {
      const r = this.revision();
      if (!r || r.soloVision || !this.consejosRevision().length) {
        this.paletaSugerida.set(null);
        return;
      }
      this.paletaSugerida.set('buscando');
      const temporizador = setTimeout(() => this.paletaSugerida.set(sugerirPaleta(r.colores)), 60);
      onCleanup(() => clearTimeout(temporizador));
    });

    // Mientras "Previsualizar" está activo, la página entera sigue al borrador en tiempo real.
    effect(() => {
      const b = this.borrador();
      if (untracked(() => this.tema.prueba()) !== null) this.tema.prueba.set({ ...b });
    });
  }

  /** Al salir de la página se quita la prueba (vuelven los colores guardados). */
  ngOnDestroy(): void {
    this.tema.prueba.set(null);
  }

  /* ------------------------------------------------------------ editar colores */

  /** Color elegido con el selector visual. */
  protected elegirColor(rol: RolColor, valor: string): void {
    const hex = normalizarHex(valor);
    if (!hex) return;
    this.borrador.update(b => ({ ...b, [rol]: hex }));
    this.textoHex.update(t => ({ ...t, [rol]: hex }));
  }

  /** Color escrito a mano en la casilla #hex. */
  protected escribirHex(rol: RolColor, valor: string): void {
    const texto = valor.trim();
    const conNumeral = texto && !texto.startsWith('#') ? '#' + texto : texto;
    this.textoHex.update(t => ({ ...t, [rol]: conNumeral }));
    const hex = normalizarHex(conNumeral);
    if (hex && conNumeral.length === 7) this.borrador.update(b => ({ ...b, [rol]: hex }));
  }

  /** Al salir de la casilla, se ordena el texto (por ejemplo "#ABC" → "#aabbcc"). */
  protected salirDeHex(rol: RolColor): void {
    const hex = normalizarHex(this.textoHex()[rol]);
    if (hex) {
      this.textoHex.update(t => ({ ...t, [rol]: hex }));
      this.borrador.update(b => ({ ...b, [rol]: hex }));
    }
  }

  /* ------------------------------------------------------------ previsualizar en toda la página */

  protected alternarPrueba(): void {
    if (this.enPrueba()) {
      this.tema.prueba.set(null);
      this.avisos.info('Previsualización desactivada', `Se restauró «${this.tema.activa().nombre}».`);
      return;
    }
    if (this.hayErroresHex()) {
      this.avisos.error('Hay colores con formato inválido', 'Corrígelos antes de previsualizar.');
      return;
    }
    this.tema.prueba.set({ ...this.borrador() });
    this.avisos.info('Previsualizando en toda la interfaz', 'Aún no se ha guardado. Pulsa de nuevo para restaurar.');
  }

  /* ------------------------------------------------------------ ventana de advertencias */

  protected verConsejos(): void {
    this.revision.set({ nombre: this.nombre().trim() || 'Paleta sin nombre', colores: { ...this.borrador() }, accion: 'ver' });
  }

  /**
   * «Usar» una sugerencia: el color pasa al formulario y la lista se vuelve a revisar.
   * Si venía de aplicar una paleta guardada, esa paleta se abre en el formulario
   * (o una copia, si es la predeterminada) y al guardarla se aplica.
   */
  protected usarSugerencia(s: Sugerencia): void {
    const r = this.revision();
    if (!r) return;
    if (r.accion === 'aplicar' && r.paleta) {
      const p = r.paleta;
      if (p.bloqueada) {
        let nombre = `${p.nombre} accesible`;
        for (let i = 2; this.tema.nombreUsado(nombre); i++) nombre = `${p.nombre} accesible ${i}`;
        this.idEditando.set(null);
        this.cargarFormulario(nombre, p.colores);
      } else {
        this.editar(p);
      }
      this.aplicarAlGuardar.set(true);
      this.panelGuardadas.set(false);
    }
    this.elegirColor(s.rol, s.despues);
    this.revision.set({ ...r, nombre: this.nombre().trim() || r.nombre, colores: { ...this.borrador() },
      accion: r.accion === 'ver' ? 'ver' : 'guardar', paleta: undefined });
  }

  /** «Usar paleta sugerida»: los cinco colores pasan al formulario y la lista se vuelve a revisar. */
  protected usarPaletaSugerida(p: PaletaSugerida): void {
    const r = this.revision();
    this.borrador.set({ ...p.colores });
    this.textoHex.set({ ...p.colores });
    if (r) this.revision.set({ ...r, colores: { ...p.colores } });
  }


  /** "Guardar / Aplicar de todos modos": continúa con la acción que estaba esperando. */
  protected continuar(): void {
    const r = this.revision();
    this.revision.set(null);
    if (r?.accion === 'guardar') this.guardar(true);
    if (r?.accion === 'aplicar' && r.paleta) this.aplicar(r.paleta, true);
  }

  /* ------------------------------------------------------------ guardar y editar */

  private cargarFormulario(nombre: string, colores: ColoresPaleta): void {
    this.nombre.set(nombre);
    this.borrador.set({ ...colores });
    this.textoHex.set({ ...colores });
    this.errorNombre.set(null);
    this.enviado.set(false);
  }

  protected nuevaPaleta(): void {
    this.idEditando.set(null);
    this.cargarFormulario('', this.tema.activa().colores);
  }

  protected editar(p: Paleta): void {
    if (p.bloqueada) return;
    this.tema.prueba.set(null);
    this.idEditando.set(p.id);
    this.cargarFormulario(p.nombre, p.colores);
    this.zona.set('formulario');
    this.panelGuardadas.set(false);
  }

  /** Abre la confirmación de «Deshacer cambios». */
  protected confirmandoDeshacer = signal(false);

  protected deshacerCambios(): void {
    this.confirmandoDeshacer.set(false);
    const base = this.editando()?.colores ?? this.tema.activa().colores;
    this.borrador.set({ ...base });
    this.textoHex.set({ ...base });
  }

  protected alEscribirNombre(valor: string): void {
    this.nombre.set(valor);
    if (this.enviado()) this.validarNombre();
  }

  private validarNombre(): boolean {
    const n = this.nombre().trim();
    let error: string | null = null;
    if (!n) error = 'Escribe un nombre para la paleta.';
    else if (n.length < 3) error = 'El nombre debe tener al menos 3 caracteres.';
    else if (n.length > 40) error = 'Máximo 40 caracteres.';
    else if (this.tema.nombreUsado(n, this.idEditando())) error = 'Ya existe una paleta con ese nombre.';
    this.errorNombre.set(error);
    return !error;
  }

  /** Guarda la paleta. Si tiene advertencias, primero las muestra (salvo que `forzar` sea true). */
  protected guardar(forzar = false): void {
    if (this.sinCambiosPorGuardar()) return;
    this.enviado.set(true);
    const nombreValido = this.validarNombre();
    if (!nombreValido || this.hayErroresHex()) {
      this.zona.set('formulario');
      this.avisos.error('Revisa el formulario', nombreValido ? 'Hay colores con formato inválido.' : this.errorNombre()!);
      return;
    }
    if (!forzar && this.consejos().length) {
      this.revision.set({ nombre: this.nombre().trim(), colores: { ...this.borrador() }, accion: 'guardar' });
      return;
    }

    const editando = this.editando();
    const estabaEnPrueba = this.enPrueba();
    let id: string;
    if (editando) {
      this.tema.actualizar(editando.id, this.nombre(), this.borrador());
      id = editando.id;
      this.avisos.exito('Paleta actualizada', `«${this.nombre().trim()}» se guardó correctamente.`);
    } else {
      id = this.tema.crear(this.nombre(), this.borrador()).id;
      this.avisos.exito('Paleta guardada', `«${this.nombre().trim()}» se añadió al registro.`);
    }
    if (estabaEnPrueba) this.tema.prueba.set(null);
    if (this.aplicarAlGuardar()) this.tema.aplicar(id);
    this.idEditando.set(id);
    this.enviado.set(false);
  }

  /* ------------------------------------------------------------ paletas guardadas */

  /** Aplica una paleta guardada: pasa a ser la de toda la página y el formulario se reinicia con ella. */
  protected aplicar(p: Paleta, forzar = false): void {
    if (!forzar && deDaltonismo(p.colores).length) {
      this.revision.set({ nombre: p.nombre, colores: { ...p.colores }, accion: 'aplicar', paleta: p, soloVision: true });
      return;
    }
    this.tema.aplicar(p.id);
    this.idEditando.set(null);
    this.cargarFormulario('', p.colores);
    this.avisos.exito('Paleta aplicada', `«${p.nombre}» es ahora el tema de toda la interfaz.`);
  }

  protected duplicar(p: Paleta): void {
    const copia = this.tema.duplicar(p.id);
    if (copia) {
      this.avisos.exito('Paleta duplicada', `Se creó «${copia.nombre}». Edítala para personalizarla.`);
      this.editar(copia);
    }
  }

  protected pedirBorrar(p: Paleta): void {
    if (!p.bloqueada) this.aBorrar.set(p);
  }

  protected confirmarBorrado(idReemplazo: string | null): void {
    const paleta = this.aBorrar();
    if (!paleta) return;
    const eraActiva = paleta.id === this.tema.idActiva();
    const borrada = this.tema.borrar(paleta.id, idReemplazo ?? undefined);
    this.aBorrar.set(null);
    if (!borrada) {
      this.avisos.error('No se pudo eliminar', 'Selecciona una paleta alternativa válida.');
      return;
    }
    if (this.idEditando() === paleta.id) this.nuevaPaleta();
    this.avisos.exito(
      'Paleta eliminada',
      eraActiva ? `Se aplicó «${this.tema.activa().nombre}» en su lugar.` : `«${paleta.nombre}» se eliminó del registro.`,
    );
  }

  /** Los cinco colores en orden, para dibujar las muestras. */
  protected muestras(c: ColoresPaleta): string[] {
    return [c.fondo, c.superficie, c.texto, c.acento, c.secundario];
  }
}
