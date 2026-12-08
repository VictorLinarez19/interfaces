import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ThemeService } from './core/theme.service';
import { TypographyService } from './core/typography.service';
import { CvdFilters } from './shared/cvd-filters';
import { ToastOutlet } from './shared/toast-outlet';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ToastOutlet, CvdFilters],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-cvd-filters />
    <router-outlet />
    <app-toasts />
  `,
})
export class App {
  // Se instancian al arrancar para aplicar la paleta y la tipografía activas en toda la app
  private theme = inject(ThemeService);
  private typography = inject(TypographyService);
}
