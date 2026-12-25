import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';

import { TranslatePipe } from '@ngx-translate/core';
import { ArrowRightIcon, LucideAngularModule } from 'lucide-angular';

import { RelativeDayPipe } from 'src/app/shared/pipes/relative-day.pipe';
import { TimePipe } from 'src/app/shared/pipes/time.pipe';

/**
 * The narrative call to action closing a calculator screen: the door to the
 * Method, dated with the moment the dough is ready. Shared by every path.
 */
@Component({
  selector: 'app-calculator-cta',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideAngularModule, RelativeDayPipe, TimePipe, TranslatePipe],
  template: `
    <button class="calculator-cta" type="button" (click)="open.emit()">
      <span class="copy">
        <strong>{{ 'calculator.shared.cta.action' | translate }}</strong>
        <span class="num">{{
          'calculator.shared.cta.ready'
            | translate
              : { day: readyAt() | relativeDay, time: readyAt() | time }
        }}</span>
      </span>
      <span class="arrow" aria-hidden="true">
        <i-lucide [img]="ArrowRightIcon" [size]="20" />
      </span>
    </button>
  `,
  styles: `
    :host {
      display: block;
      margin-top: 16px;
    }

    .calculator-cta {
      display: flex;
      align-items: center;
      gap: 12px;
      width: 100%;
      min-height: 68px;
      padding: 10px 10px 10px 26px;
      border: none;
      border-radius: var(--radius-full);
      background: var(--accent);
      color: var(--on-accent);
      font: inherit;
      text-align: left;
      box-shadow: 0 10px 24px color-mix(in srgb, var(--accent) 32%, transparent);
      cursor: pointer;
      transition:
        transform 0.12s var(--ease),
        filter 0.15s ease;

      &:active {
        transform: scale(0.98);
        filter: brightness(0.94);
      }
    }

    // The action, and under it the appointment it leads to.
    .copy {
      display: flex;
      flex: 1;
      flex-direction: column;
      gap: 2px;
      min-width: 0;

      strong {
        font-size: 1.05rem;
        font-weight: 650;
        line-height: 1.2;
      }

      span {
        font-size: 0.82rem;
        line-height: 1.25;
        opacity: 0.86;
      }
    }

    .arrow {
      display: grid;
      flex: none;
      place-items: center;
      width: 48px;
      height: 48px;
      border-radius: var(--radius-full);
      background: color-mix(in srgb, var(--on-accent) 16%, transparent);
    }
  `,
})
export class CalculatorCtaComponent {
  readonly readyAt = input.required<Date>();

  readonly open = output<void>();

  protected readonly ArrowRightIcon = ArrowRightIcon;
}
