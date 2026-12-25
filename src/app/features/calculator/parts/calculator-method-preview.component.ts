import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  inject,
  input,
  output,
} from '@angular/core';

import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ArrowRightIcon, LucideAngularModule } from 'lucide-angular';

import { ingredientGramsFormat } from 'src/app/features/method/ingredient-grams';
import type {
  IMethodPreview,
  IMethodPreviewStep,
} from 'src/app/features/method/interfaces/method-preview.interface';
import { LocaleManagerService } from 'src/app/features/settings/services/locale-manager.service';
import { NumberPipe } from 'src/app/shared/pipes/number.pipe';
import { RelativeDayPipe } from 'src/app/shared/pipes/relative-day.pipe';
import { TimePipe } from 'src/app/shared/pipes/time.pipe';

/**
 * The « aperçu de la Méthode » card: the two first dated interventions, each
 * an appointment — day and hour — narrated with its real quantities, and the
 * door to the full method.
 */
@Component({
  selector: 'app-calculator-method-preview',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideAngularModule, RelativeDayPipe, TimePipe, TranslatePipe],
  template: `
    <h3>{{ 'calculator.shared.method.title' | translate }}</h3>
    @for (step of preview().steps; track step.bodyKey) {
      <div class="step">
        <span class="when">
          <span class="day">{{ step.at | relativeDay }}</span>
          <span class="hour num">{{ step.at | time }}</span>
        </span>
        <span class="what num" [innerHTML]="body(step)"></span>
      </div>
    }
    <button class="more" type="button" (click)="openFull.emit()">
      {{
        'calculator.shared.method.fullMethod'
          | translate: { count: preview().totalSteps }
      }}
      <i-lucide [img]="ArrowRightIcon" [size]="16" aria-hidden="true" />
    </button>
  `,
  styles: `
    // Unscoped (see the encapsulation note below), so every rule is nested
    // under the host tag: nothing here may leak to another screen.
    app-calculator-method-preview {
      display: block;
      overflow: hidden;
      background: var(--surface);
      border: 1px solid var(--hairline);
      border-radius: var(--radius-m);
      box-shadow: var(--shadow);

      h3 {
        margin: 0;
        padding: 16px 18px 4px;
        font-family: var(--font-voice);
        font-style: italic;
        font-weight: 600;
        font-size: 1.05rem;
        color: var(--ink);
      }

      .step {
        position: relative;
        display: flex;
        gap: 14px;
        padding: 14px 18px;

        + .step::before {
          content: '';
          position: absolute;
          top: 0;
          right: 18px;
          left: 18px;
          height: 1px;
          background: var(--hairline);
        }
      }

      // The appointment: the day in the accent eyebrow voice, the hour under
      // it, big enough to be read at a glance.
      .when {
        display: flex;
        flex: none;
        flex-direction: column;
        gap: 2px;
        width: 4.6rem;
      }

      .day {
        font-size: 0.66rem;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--accent);
      }

      .hour {
        font-family: var(--font-voice);
        font-size: 1.25rem;
        font-weight: 600;
        line-height: 1.1;
        color: var(--ink);
      }

      .what {
        min-width: 0;
        font-size: 0.9rem;
        line-height: 1.5;
        color: var(--ink-2);

        b {
          font-weight: 650;
          color: var(--ink);
        }
      }

      .more {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        width: 100%;
        min-height: var(--tap);
        padding: 13px;
        border: none;
        background: var(--surface-sunken);
        color: var(--ink);
        font: inherit;
        font-size: 0.86rem;
        font-weight: 600;
        cursor: pointer;
        transition: color 0.15s ease;

        &:active {
          color: var(--accent);
        }
      }
    }
  `,
  // The narrated sentence is injected as HTML: its bolded quantities are not
  // elements of this template, and only unscoped styles can reach them.
  encapsulation: ViewEncapsulation.None,
})
export class CalculatorMethodPreviewComponent {
  readonly preview = input.required<IMethodPreview>();
  readonly openFull = output<void>();

  protected readonly ArrowRightIcon = ArrowRightIcon;

  private readonly translate = inject(TranslateService);
  private readonly localeManager = inject(LocaleManagerService);
  private readonly numberPipe = inject(NumberPipe);

  /**
   * The narrated sentence of one step: its ingredient quantities are
   * bolded, localised and joined by the locale's conjunction rules
   * (« , … et » / ", … and").
   */
  protected body(step: IMethodPreviewStep): string {
    const items = step.ingredients.map(
      (ingredient) =>
        `<b>${this.translate.instant(
          'calculator.method.ingredients.' + ingredient.key,
          {
            grams: this.numberPipe.transform(
              ingredient.grams,
              ingredientGramsFormat(ingredient.key),
            ),
          },
        )}</b>`,
    );
    const ingredients = new Intl.ListFormat(this.localeManager.getLocale(), {
      type: 'conjunction',
    }).format(items);

    return this.translate.instant(step.bodyKey, {
      ...step.bodyParams,
      ingredients,
    });
  }
}
