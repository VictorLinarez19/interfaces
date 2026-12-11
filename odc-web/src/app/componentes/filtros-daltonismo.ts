import { ChangeDetectionStrategy, Component } from '@angular/core';
import { matrizFiltroSvg } from '../utilidades/color';

/**
 * FILTROS DE DALTONISMO
 * Filtros SVG invisibles. Cualquier elemento puede usarlos con CSS,
 * por ejemplo `filter: url(#daltonismo-protanopia)`, para verse como lo vería
 * una persona con ese tipo de daltonismo. Los usa la vista previa de Colores.
 */
@Component({
  selector: 'app-filtros-daltonismo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `
    <svg width="0" height="0" style="position:absolute">
      <defs>
        <filter id="daltonismo-protanopia" color-interpolation-filters="linearRGB">
          <feColorMatrix type="matrix" [attr.values]="protanopia" />
        </filter>
        <filter id="daltonismo-deuteranopia" color-interpolation-filters="linearRGB">
          <feColorMatrix type="matrix" [attr.values]="deuteranopia" />
        </filter>
        <filter id="daltonismo-tritanopia" color-interpolation-filters="linearRGB">
          <feColorMatrix type="matrix" [attr.values]="tritanopia" />
        </filter>
      </defs>
    </svg>
  `,
})
export class FiltrosDaltonismo {
  protected protanopia = matrizFiltroSvg('protanopia');
  protected deuteranopia = matrizFiltroSvg('deuteranopia');
  protected tritanopia = matrizFiltroSvg('tritanopia');
}
