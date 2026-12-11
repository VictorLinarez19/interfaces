import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Alternativa, ConfirmarBorrado } from '../../../componentes/confirmar-borrado';
import { Icono } from '../../../componentes/icono';
import { Modal } from '../../../componentes/modal';
import { FuentesVistaPrevia, VistaPrevia } from '../../../componentes/vista-previa';
import { ConfigTipografia, OpcionFuente, TamanosTexto } from '../../../datos/modelos';
import { AvisosService } from '../../../servicios/avisos.service';
import { LIMITES_TAMANO, MAXIMO_BYTES_FUENTE, TipografiaService, validarTamanos } from '../../../servicios/tipografia.service';

/** En celular se ve una sola zona a la vez: el formulario o la vista previa. */
type Zona = 'formulario' | 'vista';
type CampoTamano = keyof TamanosTexto;

/**
 * PÁGINA TIPOGRAFÍA (profesor)
 * · Izquierda: formulario para elegir la letra de títulos y párrafos, sus tamaños
 *   y subir fuentes propias (.ttf).
 * · Derecha: vista previa del inicio con esa tipografía.
 * · Botón de abajo: abre el panel lateral con las configuraciones guardadas.
 */
@Component({
  selector: 'app-tipografia',
  imports: [Icono, ConfirmarBorrado, DatePipe, VistaPrevia, Modal],
  host: { '(document:keydown.escape)': 'panelGuardadas.set(false)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tipografia.html',
  styleUrls: ['../configuracion.css', './tipografia.css'],
})
export class Tipografia {
  protected tipografia = inject(TipografiaService);
  private avisos = inject(AvisosService);

  protected limites = LIMITES_TAMANO;
  protected camposTamano: CampoTamano[] = ['titulo', 'subtitulo', 'parrafo'];
  protected maximoMb = MAXIMO_BYTES_FUENTE / 1024 / 1024;

  /* ------------------------------------------------------------ estado del formulario */

  /** Id de la configuración que se está editando (null = nueva). */
  protected idEditando = signal<string | null>(null);
  protected nombre = signal('');
  protected fuenteTitulos = signal(this.tipografia.activa().fuenteTitulos);
  protected fuenteParrafos = signal(this.tipografia.activa().fuenteParrafos);
  protected tamanos = signal<TamanosTexto>({ ...this.tipografia.activa().tamanos });
  protected errorNombre = signal<string | null>(null);
  protected aplicarAlGuardar = signal(false);
  protected enviado = signal(false);

  /* Subida de archivos .ttf */
  protected subiendo = signal(false);
  protected errorSubida = signal<string | null>(null);
  /** true mientras se arrastra un archivo encima de la zona de subida. */
  protected arrastrando = signal(false);
  protected ultimaSubida = signal<OpcionFuente | null>(null);

  protected zona = signal<Zona>('formulario');
  protected panelGuardadas = signal(false);
  /** Configuración que se quiere borrar (abre la confirmación). */
  protected aBorrar = signal<ConfigTipografia | null>(null);

  /* ------------------------------------------------------------ valores calculados */

  protected editando = computed(() => this.tipografia.configs().find(c => c.id === this.idEditando()) ?? null);
  protected erroresTamano = computed(() => validarTamanos(this.tamanos()));
  protected hayErroresTamano = computed(() => Object.keys(this.erroresTamano()).length > 0);

  protected incluidas = computed(() => this.tipografia.fuentes().filter(f => f.origen === 'incluida'));
  protected subidas = computed(() => this.tipografia.fuentes().filter(f => f.origen === 'subida'));

  protected nombreFuenteTitulos = computed(() => this.tipografia.fuentePorId(this.fuenteTitulos()).nombre);
  protected nombreFuenteParrafos = computed(() => this.tipografia.fuentePorId(this.fuenteParrafos()).nombre);

  /**
   * Lo que recibe la vista previa. Los tamaños se limitan al rango permitido
   * para que la vista no se rompa mientras el profesor escribe un número.
   */
  protected fuentesVistaPrevia = computed<FuentesVistaPrevia>(() => {
    const t = this.tamanos();
    const seguro = (campo: CampoTamano) => {
      const { min, max } = LIMITES_TAMANO[campo];
      return Number.isFinite(t[campo]) ? Math.min(max, Math.max(min, t[campo])) : min;
    };
    return {
      titulos: this.tipografia.familiaCss(this.fuenteTitulos()),
      parrafos: this.tipografia.familiaCss(this.fuenteParrafos()),
      tamanos: { titulo: seguro('titulo'), subtitulo: seguro('subtitulo'), parrafo: seguro('parrafo') },
    };
  });

  /** ¿Hay cambios sin guardar? */
  protected hayCambios = computed(() => {
    const base = this.editando() ?? this.tipografia.activa();
    const t = this.tamanos();
    return (
      base.fuenteTitulos !== this.fuenteTitulos() || base.fuenteParrafos !== this.fuenteParrafos() ||
      base.tamanos.titulo !== t.titulo || base.tamanos.subtitulo !== t.subtitulo || base.tamanos.parrafo !== t.parrafo ||
      (!!this.editando() && this.nombre().trim() !== this.editando()!.nombre)
    );
  });

  /** Ya está guardada y no se ha tocado nada desde entonces: no hay nada que guardar. */
  protected sinCambiosPorGuardar = computed(() => !!this.editando() && !this.hayCambios());

  /** Configuraciones que se pueden aplicar en lugar de la que se va a borrar. */
  protected alternativas = computed<Alternativa[]>(() => {
    const borrar = this.aBorrar();
    if (!borrar) return [];
    return this.tipografia.configs()
      .filter(c => c.id !== borrar.id)
      .map(c => ({
        id: c.id,
        nombre: c.nombre,
        nota: `${this.tipografia.fuentePorId(c.fuenteTitulos).nombre} · ${c.tamanos.titulo}/${c.tamanos.subtitulo}/${c.tamanos.parrafo}`,
      }));
  });

  /* ------------------------------------------------------------ fuentes .ttf */

  /** Archivo elegido con el botón. */
  protected async alElegirArchivo(campo: HTMLInputElement): Promise<void> {
    const archivo = campo.files?.[0];
    campo.value = '';
    if (archivo) await this.procesarArchivo(archivo);
  }

  /** Archivo soltado encima de la zona de subida. */
  protected async alSoltarArchivo(e: DragEvent): Promise<void> {
    e.preventDefault();
    this.arrastrando.set(false);
    const archivo = e.dataTransfer?.files?.[0];
    if (archivo) await this.procesarArchivo(archivo);
  }

  private async procesarArchivo(archivo: File): Promise<void> {
    this.errorSubida.set(null);
    this.subiendo.set(true);
    try {
      const fuente = await this.tipografia.subir(archivo);
      this.fuenteTitulos.set(fuente.id); // se ve enseguida en la vista previa
      this.ultimaSubida.set(fuente);
      this.avisos.exito('Tipografía cargada', `«${fuente.nombre}» se aplicó a los títulos de la vista previa.`);
      if (!this.tipografia.guardadoDisponible()) {
        this.avisos.info('Guardado local no disponible', 'La fuente solo durará esta sesión.');
      }
    } catch (error) {
      const mensaje = error instanceof Error ? error.message : 'No se pudo leer el archivo.';
      this.errorSubida.set(mensaje);
      this.avisos.error('No se pudo cargar la fuente', mensaje);
    } finally {
      this.subiendo.set(false);
    }
  }

  protected async borrarFuente(f: OpcionFuente): Promise<void> {
    const queLaUsan = this.tipografia.configsQueUsan(f.id);
    if (queLaUsan.length) {
      this.avisos.error('Fuente en uso', `La usa «${queLaUsan[0].nombre}». Cambia esa configuración antes de borrarla.`);
      return;
    }
    if (this.fuenteTitulos() === f.id) this.fuenteTitulos.set('space-grotesk');
    if (this.fuenteParrafos() === f.id) this.fuenteParrafos.set('inter');
    await this.tipografia.borrarFuente(f.id);
    this.avisos.exito('Fuente eliminada', `«${f.nombre}» se quitó del almacenamiento local.`);
  }

  protected fuenteEnUso(id: string): boolean {
    return this.tipografia.configsQueUsan(id).length > 0;
  }

  /* ------------------------------------------------------------ tamaños */

  protected escribirTamano(campo: CampoTamano, texto: string): void {
    const valor = texto === '' ? NaN : Number(texto);
    this.tamanos.update(t => ({ ...t, [campo]: valor }));
  }

  /** Botones − y +: suman o restan 1 px sin salirse del rango. */
  protected cambiarTamano(campo: CampoTamano, cambio: number): void {
    const { min, max } = LIMITES_TAMANO[campo];
    this.tamanos.update(t => {
      const actual = Number.isFinite(t[campo]) ? t[campo] : min;
      return { ...t, [campo]: Math.min(max, Math.max(min, Math.round(actual) + cambio)) };
    });
  }

  /* ------------------------------------------------------------ guardar y editar */

  private cargarFormulario(c: { nombre: string; fuenteTitulos: string; fuenteParrafos: string; tamanos: TamanosTexto }): void {
    this.nombre.set(c.nombre);
    this.fuenteTitulos.set(c.fuenteTitulos);
    this.fuenteParrafos.set(c.fuenteParrafos);
    this.tamanos.set({ ...c.tamanos });
    this.errorNombre.set(null);
    this.enviado.set(false);
    this.errorSubida.set(null);
  }

  protected nuevaConfig(): void {
    this.idEditando.set(null);
    this.cargarFormulario({ ...this.tipografia.activa(), nombre: '' });
  }

  protected editar(c: ConfigTipografia): void {
    if (c.bloqueada) return;
    this.idEditando.set(c.id);
    this.cargarFormulario(c);
    this.zona.set('formulario');
    this.panelGuardadas.set(false);
  }

  /** Abre la confirmación de «Deshacer cambios». */
  protected confirmandoDeshacer = signal(false);

  protected deshacerCambios(): void {
    this.confirmandoDeshacer.set(false);
    const base = this.editando() ?? this.tipografia.activa();
    this.cargarFormulario({ ...base, nombre: this.nombre() });
  }

  protected alEscribirNombre(valor: string): void {
    this.nombre.set(valor);
    if (this.enviado()) this.validarNombre();
  }

  private validarNombre(): boolean {
    const n = this.nombre().trim();
    let error: string | null = null;
    if (!n) error = 'Escribe un nombre para la configuración.';
    else if (n.length < 3) error = 'El nombre debe tener al menos 3 caracteres.';
    else if (n.length > 40) error = 'Máximo 40 caracteres.';
    else if (this.tipografia.nombreUsado(n, this.idEditando())) error = 'Ya existe una configuración con ese nombre.';
    this.errorNombre.set(error);
    return !error;
  }

  protected guardar(): void {
    if (this.sinCambiosPorGuardar()) return;
    this.enviado.set(true);
    const nombreValido = this.validarNombre();
    if (!nombreValido || this.hayErroresTamano()) {
      this.zona.set('formulario');
      this.avisos.error('Revisa el formulario', !nombreValido ? this.errorNombre()! : 'Hay tamaños fuera de rango.');
      return;
    }
    const borrador = { fuenteTitulos: this.fuenteTitulos(), fuenteParrafos: this.fuenteParrafos(), tamanos: this.tamanos() };
    const editando = this.editando();
    let id: string;
    if (editando) {
      this.tipografia.actualizar(editando.id, this.nombre(), borrador);
      id = editando.id;
      this.avisos.exito('Configuración actualizada', `«${this.nombre().trim()}» se guardó correctamente.`);
    } else {
      id = this.tipografia.crear(this.nombre(), borrador).id;
      this.avisos.exito('Configuración guardada', `«${this.nombre().trim()}» se añadió al registro.`);
    }
    if (this.aplicarAlGuardar()) this.tipografia.aplicar(id);
    this.idEditando.set(id);
    this.enviado.set(false);
  }

  /* ------------------------------------------------------------ configuraciones guardadas */

  protected aplicar(c: ConfigTipografia): void {
    this.tipografia.aplicar(c.id);
    this.idEditando.set(null);
    this.cargarFormulario({ ...c, nombre: '' });
    this.avisos.exito('Tipografía aplicada', `«${c.nombre}» se refleja ahora en toda la interfaz.`);
  }

  protected pedirBorrar(c: ConfigTipografia): void {
    if (!c.bloqueada) this.aBorrar.set(c);
  }

  protected confirmarBorrado(idReemplazo: string | null): void {
    const config = this.aBorrar();
    if (!config) return;
    const eraActiva = config.id === this.tipografia.idActiva();
    const borrada = this.tipografia.borrar(config.id, idReemplazo ?? undefined);
    this.aBorrar.set(null);
    if (!borrada) {
      this.avisos.error('No se pudo eliminar', 'Selecciona una configuración alternativa válida.');
      return;
    }
    if (this.idEditando() === config.id) this.nuevaConfig();
    this.avisos.exito(
      'Configuración eliminada',
      eraActiva ? `Se aplicó «${this.tipografia.activa().nombre}» en su lugar.` : `«${config.nombre}» se eliminó del registro.`,
    );
  }

  /** 254000 → "248 KB" */
  protected enKb(bytes?: number): string {
    return bytes ? `${Math.round(bytes / 1024)} KB` : '';
  }
}
