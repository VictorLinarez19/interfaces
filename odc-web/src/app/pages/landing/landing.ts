import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { COURSE, UNITS } from '../../core/units.data';
import { CpuStack } from '../../shared/cpu-stack';
import { Footer } from '../../shared/footer';
import { NavIndicator } from '../../shared/nav-indicator';
import { Topbar } from '../../shared/topbar';
import { UnitDeck } from '../../shared/unit-deck';

@Component({
  selector: 'app-landing',
  imports: [RouterLink, Topbar, CpuStack, Footer, NavIndicator, UnitDeck],
  host: { '(window:scroll)': 'onScroll()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './landing.html',
  styleUrl: './landing.css',
})
export class Landing {
  protected auth = inject(AuthService);
  protected units = UNITS;
  protected course = COURSE;
  /** Sección visible, para resaltar la navegación central. */
  protected section = signal<'inicio' | 'contenido'>('inicio');

  protected accessLink(): string {
    const s = this.auth.session();
    return s ? this.auth.homeFor(s.role) : '/login';
  }

  protected toContent(): void {
    const content = document.getElementById('contenido');
    if (!content) return;
    const bar = document.querySelector('app-topbar') as HTMLElement | null;
    this.section.set('contenido');
    this.scrollToY(content.getBoundingClientRect().top + window.scrollY - (bar?.offsetHeight ?? 0));
  }

  protected toTop(): void {
    this.section.set('inicio');
    this.scrollToY(0);
  }

  /** Desplazamiento suave con respaldo: si el navegador no lo anima, salta directamente. */
  private scrollToY(y: number): void {
    const start = window.scrollY;
    if (Math.abs(y - start) < 2) return;
    window.scrollTo({ top: y, behavior: 'smooth' });
    setTimeout(() => {
      if (Math.abs(window.scrollY - start) < 2) window.scrollTo({ top: y, behavior: 'instant' });
    }, 350);
  }

  protected onScroll(): void {
    const content = document.getElementById('contenido');
    if (!content) return;
    const reached = content.getBoundingClientRect().top < window.innerHeight * 0.45;
    this.section.set(reached ? 'contenido' : 'inicio');
  }
}
