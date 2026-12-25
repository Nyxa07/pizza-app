import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { TranslatePipe } from '@ngx-translate/core';
import { LucideAngularModule, SnowflakeIcon, SunIcon } from 'lucide-angular';

/**
 * The fermentation timeline closing a rest card: two proportional segments,
 * the warm ambient rest then the cold retard, each named under the bar in the
 * color it is drawn with.
 */
@Component({
  selector: 'app-calculator-timeline',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideAngularModule, TranslatePipe],
  template: `
    <div class="bar" aria-hidden="true">
      <span class="ambient" [style.flex-grow]="ambientHours()"></span>
      @if (coldHours() > 0) {
        <span class="cold" [style.flex-grow]="coldHours()"></span>
      }
    </div>
    <div class="labels num">
      <span class="ambient">
        <i-lucide [img]="SunIcon" [size]="14" aria-hidden="true" />
        {{
          'calculator.shared.timeline.ambient'
            | translate: { hours: ambientHours() }
        }}
      </span>
      @if (coldHours() > 0) {
        <span class="cold">
          <i-lucide [img]="SnowflakeIcon" [size]="14" aria-hidden="true" />
          {{
            'calculator.shared.timeline.cold'
              | translate: { hours: coldHours() }
          }}
        </span>
      }
    </div>
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      padding: 16px 16px 14px;
    }

    // The same inset hairline that parts two rows of the card above.
    :host::before {
      content: '';
      position: absolute;
      top: 0;
      right: 16px;
      left: 16px;
      height: 1px;
      background: var(--hairline);
    }

    .bar {
      display: flex;
      gap: 3px;
      height: 8px;

      span {
        // A one-hour rest beside a two-day one still shows as a segment.
        min-width: 10px;
        border-radius: var(--radius-full);
        transition: flex-grow 0.35s var(--ease);
      }

      .ambient {
        background: var(--accent);
      }

      .cold {
        background: var(--cold);
      }
    }

    .labels {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 4px 12px;
      padding-top: 9px;
      font-size: 0.78rem;
      font-weight: 550;
      color: var(--ink-2);

      span {
        display: inline-flex;
        align-items: center;
        gap: 5px;
      }

      .ambient i-lucide {
        color: var(--accent);
      }

      .cold i-lucide {
        color: var(--cold);
      }
    }
  `,
})
export class CalculatorTimelineComponent {
  readonly ambientHours = input.required<number>();
  readonly coldHours = input.required<number>();

  protected readonly SunIcon = SunIcon;
  protected readonly SnowflakeIcon = SnowflakeIcon;
}
