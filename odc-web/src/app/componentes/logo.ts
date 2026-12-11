import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** LOGO: chip + nombre de la materia. Al hacer clic lleva a `enlace` (por defecto, el inicio). */
@Component({
  selector: 'app-logo',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="logo" [routerLink]="enlace()" aria-label="Organización del Computador — inicio">
      <svg class="chip" viewBox="0 0 32 32" aria-hidden="true">
        <rect x="7" y="7" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" />
        <rect x="12" y="12" width="8" height="8" fill="currentColor" />
        <path d="M11 2v5M16 2v5M21 2v5M11 25v5M16 25v5M21 25v5M2 11h5M2 16h5M2 21h5M25 11h5M25 16h5M25 21h5"
          stroke="currentColor" stroke-width="2" />
      </svg>
      <span class="texto">Organización del Computador</span>
    </a>
  `,
  styles: `
    :host { display: block; min-width: 0; }
    .logo { display: flex; align-items: center; gap: 10px; color: var(--text); min-width: 0; }
    .chip { width: 24px; height: 24px; flex: none; color: var(--accent); }
    .texto {
      font-family: var(--font-display); font-weight: 600; font-size: 16px; letter-spacing: -.01em;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    /* En celular el nombre se parte en dos líneas */
    @media (max-width: 560px) {
      .texto { white-space: normal; font-size: 14px; line-height: 1.15; max-width: 15ch; }
    }
  `,
})
export class Logo {
  readonly enlace = input('/');
}
