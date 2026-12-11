import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Advice, AdviceKind } from '../core/color-advice';
import { COLOR_ROLES } from '../core/models';
import { NightNote } from '../core/theme.service';
import { Icon } from './icon';

const SECTIONS: { kind: AdviceKind; title: string }[] = [
  { kind: 'harmony', title: 'Armonía del color' },
  { kind: 'vision', title: 'Daltonismo' },
  { kind: 'contrast', title: 'Contraste' },
];

/** Lista de advertencias de una paleta y, en modo oscuro, los ajustes automáticos aplicados. */
@Component({
  selector: 'app-palette-advice',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (advice().length) {
      <p class="summary">
        @if (dangerCount()) { <span class="pill pill--danger">{{ dangerCount() }} {{ dangerCount() === 1 ? 'problema' : 'problemas' }}</span> }
        @if (warnCount()) { <span class="pill">{{ warnCount() }} {{ warnCount() === 1 ? 'aviso' : 'avisos' }}</span> }
      </p>
    } @else {
      <p class="ok"><app-icon name="check" [stroke]="2.4" /> Sin problemas.</p>
    }

    @for (s of sections(); track s.kind) {
      <section class="group">
        <h3 class="g-title">{{ s.title }}</h3>
        <ul class="items">
          @for (a of s.items; track a.id) {
            <li class="item" [class.is-danger]="a.level === 'danger'">
              <span class="lvl" aria-hidden="true"><app-icon name="alert" [stroke]="2.2" /></span>
              <div class="body">
                <strong>{{ a.title }}</strong>
                <p>{{ a.detail }}</p>
                <div class="sw-row">
                  <span class="sw-set" [attr.aria-label]="'Colores: ' + a.swatches.join(', ')">
                    @for (c of a.swatches; track $index) { <i [style.background]="c" [title]="c"></i> }
                  </span>
                  @if (a.simulated) {
                    <app-icon name="arrow" class="to" />
                    <span class="sw-set" [title]="a.simulated.label">
                      @for (c of a.simulated.swatches; track $index) { <i [style.background]="c" [title]="c"></i> }
                    </span>
                    <small class="sim-label">{{ a.simulated.label }}</small>
                  }
                </div>
              </div>
            </li>
          }
        </ul>
      </section>
    }

    @if (notes().length) {
      <section class="group">
        <h3 class="g-title">Ajustes del modo oscuro</h3>
        <ul class="items">
          @for (n of notes(); track n.role) {
            <li class="item item--note">
              <span class="lvl" aria-hidden="true"><app-icon name="moon" /></span>
              <div class="body">
                <strong>{{ roleLabel[n.role] }} <span class="why">· {{ n.reason }}</span></strong>
                <div class="sw-row">
                  <span class="sw-set"><i [style.background]="n.from" [title]="n.from"></i></span>
                  <code>{{ n.from }}</code>
                  <app-icon name="arrow" class="to" />
                  <span class="sw-set"><i [style.background]="n.to" [title]="n.to"></i></span>
                  <code>{{ n.to }}</code>
                </div>
              </div>
            </li>
          }
        </ul>
      </section>
    }
  `,
  styles: `
    :host { display: grid; gap: 16px; }
    .summary { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 13px; }
    .muted { color: var(--muted); }
    .pill {
      display: inline-flex; align-items: center; height: 22px; padding: 0 8px;
      font-family: var(--font-mono); font-size: 11px; letter-spacing: .04em;
      border: 1px solid var(--line-strong); color: var(--text);
    }
    .pill--danger { background: var(--accent); border-color: var(--accent); color: var(--on-accent); }
    .ok { display: flex; gap: 8px; align-items: center; font-size: 14px; }
    .ok app-icon { width: 16px; height: 16px; color: var(--accent); }

    .group { display: grid; gap: 8px; }
    .g-title { font-family: var(--font-display); font-size: 15px; font-weight: 600; display: grid; gap: 2px; }
    .g-title small { font-family: var(--font-body); font-size: 12px; font-weight: 400; color: var(--muted); }
    .items { display: grid; gap: 6px; }
    .item {
      display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 10px;
      padding: 10px 12px; border: 1px solid var(--line); border-left: 3px solid var(--line-strong); background: var(--bg);
    }
    .item.is-danger { border-left-color: var(--accent); }
    .lvl { display: grid; place-items: center; width: 22px; height: 22px; color: var(--muted); }
    .is-danger .lvl { color: var(--accent); }
    .lvl app-icon { width: 16px; height: 16px; }
    .body { display: grid; gap: 4px; min-width: 0; }
    .body strong { font-size: 14px; font-weight: 600; }
    .body p { font-size: 12.5px; line-height: 1.5; color: var(--muted); }
    .sw-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 2px; }
    .sw-set { display: flex; }
    .sw-set i { width: 26px; height: 20px; border: 1px solid var(--line-strong); margin-left: -1px; }
    .to { width: 13px; height: 13px; color: var(--muted); }
    .why { font-weight: 400; color: var(--muted); font-size: 12.5px; }
    .sim-label { font-size: 11.5px; color: var(--muted); }
    code { font-family: var(--font-mono); font-size: 11px; color: var(--muted); text-transform: uppercase; }
  `,
})
export class PaletteAdvice {
  readonly advice = input<Advice[]>([]);
  readonly notes = input<NightNote[]>([]);

  protected roleLabel = Object.fromEntries(COLOR_ROLES.map(r => [r.key, r.label])) as Record<string, string>;
  protected dangerCount = computed(() => this.advice().filter(a => a.level === 'danger').length);
  protected warnCount = computed(() => this.advice().length - this.dangerCount());
  protected sections = computed(() =>
    SECTIONS.map(s => ({ ...s, items: this.advice().filter(a => a.kind === s.kind) })).filter(s => s.items.length),
  );
}
