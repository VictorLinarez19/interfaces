import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { ROLES_COLOR } from '../datos/modelos';
import { Consejo, Sugerencia, TemaConsejo } from '../utilidades/consejos-color';
import { Icono } from './icono';

/** Las advertencias se agrupan en estas secciones. */
const SECCIONES: { tema: TemaConsejo; titulo: string }[] = [
  { tema: 'armonia', titulo: 'Armonía del color' },
  { tema: 'vision', titulo: 'Daltonismo' },
  { tema: 'contraste', titulo: 'Contraste' },
];

/**
 * LISTA DE CONSEJOS DE UNA PALETA
 * Muestra las advertencias que calcula utilidades/consejos-color.ts.
 * En las de daltonismo propone un color parecido que sí se distingue, con un botón para usarlo.
 */
@Component({
  selector: 'app-consejos-paleta',
  imports: [Icono],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (consejos().length) {
      <p class="resumen">
        @if (graves()) { <span class="etiqueta etiqueta--grave">{{ graves() }} {{ graves() === 1 ? 'problema' : 'problemas' }}</span> }
        @if (avisos()) { <span class="etiqueta">{{ avisos() }} {{ avisos() === 1 ? 'aviso' : 'avisos' }}</span> }
      </p>
    } @else {
      <p class="ok"><app-icono nombre="check" [grosor]="2.4" /> Sin problemas.</p>
    }

    @for (s of secciones(); track s.tema) {
      <section class="grupo">
        <h3 class="grupo-titulo">{{ s.titulo }}</h3>
        <ul class="lista">
          @for (c of s.consejos; track c.id) {
            <li class="item" [class.es-grave]="c.nivel === 'grave'">
              <span class="nivel" aria-hidden="true"><app-icono nombre="alerta" [grosor]="2.2" /></span>
              <div class="cuerpo">
                <strong>{{ c.titulo }}</strong>
                <p>{{ c.detalle }}</p>
                <div class="fila-muestras">
                  <span class="muestras" [attr.aria-label]="'Colores: ' + c.muestras.join(', ')">
                    @for (color of c.muestras; track $index) { <i [style.background]="color" [title]="color"></i> }
                  </span>
                  <!-- En daltonismo: flecha y los mismos colores como los vería esa persona -->
                  @if (c.simulado) {
                    <app-icono nombre="flecha" class="hacia" />
                    <span class="muestras" [title]="c.simulado.etiqueta">
                      @for (color of c.simulado.muestras; track $index) { <i [style.background]="color" [title]="color"></i> }
                    </span>
                    <small class="etiqueta-sim">{{ c.simulado.etiqueta }}</small>
                  }
                </div>
                @if (sugerencias()[c.id]; as s) {
                  <div class="sugerencia">
                    <span class="sug-texto">Sugerencia · {{ nombreRol[s.rol] }}</span>
                    <span class="muestras"><i [style.background]="s.antes" [title]="s.antes"></i></span>
                    <code>{{ s.antes }}</code>
                    <app-icono nombre="flecha" class="hacia" />
                    <span class="muestras"><i [style.background]="s.despues" [title]="s.despues"></i></span>
                    <code>{{ s.despues }}</code>
                    <button type="button" class="btn btn--sm usar" (click)="usar.emit(s)">Usar</button>
                  </div>
                }
              </div>
            </li>
          }
        </ul>
      </section>
    }

  `,
  styles: `
    :host { display: grid; gap: 16px; }
    .resumen { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 13px; }
    .etiqueta {
      display: inline-flex; align-items: center; height: 22px; padding: 0 8px;
      font-family: var(--font-mono); font-size: 11px; letter-spacing: .04em;
      border: 1px solid var(--line-strong); color: var(--text);
    }
    .etiqueta--grave { background: var(--accent); border-color: var(--accent); color: var(--on-accent); }
    .ok { display: flex; gap: 8px; align-items: center; font-size: 14px; }
    .ok app-icono { width: 16px; height: 16px; color: var(--accent); }

    .grupo { display: grid; gap: 8px; }
    .grupo-titulo { font-family: var(--font-display); font-size: 15px; font-weight: 600; display: grid; gap: 2px; }
    .grupo-titulo small { font-family: var(--font-body); font-size: 12px; font-weight: 400; color: var(--muted); }
    .lista { display: grid; gap: 6px; }
    .item {
      display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 10px;
      padding: 10px 12px; border: 1px solid var(--line); border-left: 3px solid var(--line-strong); background: var(--bg);
    }
    .item.es-grave { border-left-color: var(--accent); }
    .nivel { display: grid; place-items: center; width: 22px; height: 22px; color: var(--muted); }
    .es-grave .nivel { color: var(--accent); }
    .nivel app-icono { width: 16px; height: 16px; }
    .cuerpo { display: grid; gap: 4px; min-width: 0; }
    .cuerpo strong { font-size: 14px; font-weight: 600; }
    .cuerpo p { font-size: 12.5px; line-height: 1.5; color: var(--muted); }
    .fila-muestras { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 2px; }
    .muestras { display: flex; }
    .muestras i { width: 26px; height: 20px; border: 1px solid var(--line-strong); margin-left: -1px; }
    .hacia { width: 13px; height: 13px; color: var(--muted); }
    .sugerencia {
      display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
      margin-top: 6px; padding-top: 8px; border-top: 1px dashed var(--line-strong);
    }
    .sug-texto { font-size: 12px; font-weight: 600; color: var(--text); }
    .usar { margin-left: auto; height: 28px; }
    .etiqueta-sim { font-size: 11.5px; color: var(--muted); }
    code { font-family: var(--font-mono); font-size: 11px; color: var(--muted); text-transform: uppercase; }
  `,
})
export class ConsejosPaleta {
  readonly consejos = input<Consejo[]>([]);
  /** Color sugerido para cada consejo de daltonismo (por id). */
  readonly sugerencias = input<Record<string, Sugerencia | null>>({});
  readonly usar = output<Sugerencia>();

  protected nombreRol = Object.fromEntries(ROLES_COLOR.map(r => [r.clave, r.etiqueta])) as Record<string, string>;
  protected graves = computed(() => this.consejos().filter(c => c.nivel === 'grave').length);
  protected avisos = computed(() => this.consejos().length - this.graves());
  /** Solo las secciones que tienen al menos un consejo. */
  protected secciones = computed(() =>
    SECCIONES.map(s => ({ ...s, consejos: this.consejos().filter(c => c.tema === s.tema) })).filter(s => s.consejos.length),
  );
}
