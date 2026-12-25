import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';

import { TranslatePipe } from '@ngx-translate/core';

import { ingredientGramsFormat } from 'src/app/features/method/ingredient-grams';
import { NumberPipe } from 'src/app/shared/pipes/number.pipe';

import type { IDoughFacts } from '../facts/dough-facts.interface';

/** The four ingredients the banner weighs, in the order a baker pours them. */
const SPLIT_ORDER = ['flour', 'water', 'salt', 'yeast'] as const;

/**
 * The pinned live result banner: the total dough weight in the serif voice,
 * and the grams it splits into across flour, water, salt and yeast — one
 * labelled column each. Shared by every calculator path, so the quantity
 * always reads the same whichever screen the user is on.
 */
@Component({
  selector: 'app-calculator-livebar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NumberPipe, TranslatePipe],
  host: { class: 'livebar num' },
  template: `
    <div class="summary">
      <span class="kicker">{{
        'calculator.shared.livebar.total' | translate
      }}</span>
      <span class="total" aria-live="polite">{{ total() }}&nbsp;g</span>
    </div>
    <dl class="split">
      @for (part of parts(); track part.key) {
        <div>
          <dt>{{ 'common.ingredients.' + part.key | translate }}</dt>
          <dd>{{ part.grams | number: part.format }}&nbsp;g</dd>
        </div>
      }
    </dl>
  `,
  styles: `
    :host {
      position: sticky;
      top: 0;
      z-index: 10;
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: 10px 16px;
      padding: 13px 18px 14px;
      border-radius: var(--radius-l);
      background: linear-gradient(120deg, var(--hero) 30%, var(--hero-warm));
      color: var(--on-hero);
      box-shadow: var(--shadow-float);
    }

    .summary {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .kicker,
    dt {
      color: var(--on-hero-2);
      font-size: 0.64rem;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .total {
      font-family: var(--font-voice);
      font-size: 1.7rem;
      font-weight: 600;
      line-height: 1.05;
      letter-spacing: -0.02em;
      white-space: nowrap;
    }

    // One column per ingredient. When the font scale of the device leaves
    // them too little room beside the total, the four drop under it together
    // — never one at a time, and never cut short (#104).
    .split {
      display: grid;
      grid-auto-columns: auto;
      grid-auto-flow: column;
      gap: 14px;
      margin: 0;
    }

    dt {
      margin-bottom: 3px;
    }

    dd {
      margin: 0;
      font-size: 0.86rem;
      font-weight: 650;
      white-space: nowrap;
    }
  `,
})
export class CalculatorLivebarComponent {
  readonly facts = input.required<IDoughFacts>();

  private readonly numberPipe = inject(NumberPipe);

  /**
   * The total, grouped the way the language groups it. French parts its
   * thousands with a narrow no-break space, which the serif of the banner
   * draws as a hairline gap — « 1275 » to the eye. It is widened to a plain
   * no-break space here, the one place a four-digit figure is set in serif.
   *
   * A method rather than a computed: the format follows the language, which
   * no signal of this component carries.
   */
  protected total(): string {
    return this.numberPipe
      .transform(this.facts().totalWeight, '1.0-0')
      .replace(/\u202f/g, '\u00a0');
  }

  protected readonly parts = computed(() =>
    SPLIT_ORDER.map((key) => ({
      key,
      grams: this.facts().split[key],
      format: ingredientGramsFormat(key),
    })),
  );
}
