import { ChangeDetectionStrategy, Component } from '@angular/core';
import { feMatrix } from '../core/color';

/** Definiciones de filtros SVG para simular protanopia, deuteranopia y tritanopia. */
@Component({
  selector: 'app-cvd-filters',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `
    <svg width="0" height="0" style="position:absolute">
      <defs>
        <filter id="cvd-protanopia" color-interpolation-filters="linearRGB">
          <feColorMatrix type="matrix" [attr.values]="protan" />
        </filter>
        <filter id="cvd-deuteranopia" color-interpolation-filters="linearRGB">
          <feColorMatrix type="matrix" [attr.values]="deutan" />
        </filter>
        <filter id="cvd-tritanopia" color-interpolation-filters="linearRGB">
          <feColorMatrix type="matrix" [attr.values]="tritan" />
        </filter>
      </defs>
    </svg>
  `,
})
export class CvdFilters {
  protected protan = feMatrix('protanopia');
  protected deutan = feMatrix('deuteranopia');
  protected tritan = feMatrix('tritanopia');
}
