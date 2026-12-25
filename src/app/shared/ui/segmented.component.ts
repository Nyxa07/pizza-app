import {
  ChangeDetectionStrategy,
  Component,
  forwardRef,
  input,
  model,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { TranslatePipe } from '@ngx-translate/core';

/** One answer of a segmented choice; `label` is a translation key. */
export interface SegmentedOption<T> {
  readonly value: T;
  readonly label: string;
  readonly testId?: string;
}

/**
 * A choice among two or three answers, all of them in sight: one tap sets it,
 * where a select costs two and hides what it offers. Works bound (`[value]` /
 * `(valueChange)`) or as a form control (`formControlName`).
 */
@Component({
  selector: 'app-segmented',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SegmentedComponent),
      multi: true,
    },
  ],
  template: `
    <div class="seg" role="radiogroup" [attr.aria-label]="ariaLabel()">
      @for (option of options(); track option.value) {
        <button
          type="button"
          role="radio"
          [class.on]="option.value === value()"
          [attr.aria-checked]="option.value === value()"
          [attr.data-testid]="option.testId ?? null"
          [disabled]="isDisabled()"
          (click)="select(option.value)"
        >
          {{ option.label | translate }}
        </button>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
    }

    .seg {
      display: flex;
      flex-wrap: wrap;
      gap: 2px;
      padding: 3px;
      border-radius: calc(var(--radius-s) + 3px);
      background: var(--surface-sunken);
    }

    button {
      // The answers share the line evenly while each of them holds in its
      // share. None gets less than its longest word: when the line cannot
      // give that — an enlarged system font — the last ones drop under the
      // others rather than break a word or leave the card (#104).
      flex: 1 1 0;
      min-width: min-content;
      min-height: calc(var(--tap) - 6px);
      padding: 6px 4px;
      border: 0;
      border-radius: var(--radius-s);
      background: none;
      color: var(--ink-2);
      font: inherit;
      font-size: 0.86rem;
      font-weight: 550;
      line-height: 1.2;
      // A long answer folds onto two balanced lines rather than push its
      // neighbours out of the card.
      text-wrap: balance;
      cursor: pointer;
      transition:
        background-color 0.2s ease,
        box-shadow 0.2s ease,
        color 0.2s ease;

      &.on {
        background: var(--surface);
        color: var(--ink);
        font-weight: 650;
        box-shadow: var(--shadow-control);
      }

      &:disabled {
        opacity: 0.5;
        cursor: default;
      }
    }
  `,
})
export class SegmentedComponent<T> implements ControlValueAccessor {
  readonly options = input.required<readonly SegmentedOption<T>[]>();
  readonly value = model<T | null>(null);
  /** Names the group for a screen reader when no visible label does. */
  readonly ariaLabel = input<string | null>(null);

  protected readonly isDisabled = signal(false);

  private onChange: (value: T) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(value: T | null): void {
    this.value.set(value);
  }

  registerOnChange(fn: (value: T) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }

  protected select(value: T): void {
    this.onTouched();
    if (value === this.value()) {
      return;
    }
    this.value.set(value);
    this.onChange(value);
  }
}
