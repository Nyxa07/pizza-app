import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  output,
} from '@angular/core';

import { TranslatePipe } from '@ngx-translate/core';
import { LucideAngularModule, MinusIcon, PlusIcon } from 'lucide-angular';

import { InfoSheetId } from 'src/app/features/sheets/enums/info-sheet-id.enum';
import { InfoSheetButtonComponent } from 'src/app/features/sheets/info-sheet-button/info-sheet-button.component';

/** How long a stepper is held before it starts repeating, then how often. */
const HOLD_DELAY_MS = 420;
const REPEAT_EVERY_MS = 90;

/**
 * One setting of a form, as a row of a `.field-group` card: what is being set
 * on the left — its name, the ⓘ that explains it, an optional derived caption —
 * and the control that sets it on the right. Given a `value`, the control is
 * a − value + stepper, the reading held between its two buttons so it never
 * moves under the thumb; otherwise the row projects its own control (a
 * segmented choice, a toggle). Shared by the three calculator paths and the
 * settings, so a setting reads and behaves the same wherever it is met.
 */
@Component({
  selector: 'app-field-row',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [InfoSheetButtonComponent, LucideAngularModule, TranslatePipe],
  // A row whose reading matters to a screen reader announces itself as one
  // group carrying its current value and unit, rather than as loose text.
  host: {
    '[attr.role]': 'ariaLabel() ? "group" : null',
    '[attr.aria-label]': 'ariaLabel()',
    '[class.stacked]': 'layout() === "stacked"',
  },
  template: `
    <div class="head">
      <div class="label">
        <span>{{ label() }}</span>
        @if (sheetId(); as sheet) {
          <app-info-sheet-button [sheetId]="sheet" />
        }
      </div>
      @if (caption(); as text) {
        <div class="caption num">{{ text }}</div>
      }
    </div>
    <div class="control">
      @if (value() !== null) {
        <div class="ctrl">
          <button
            type="button"
            [disabled]="!canStepDown()"
            (pointerdown)="press(-1)"
            (pointerup)="release()"
            (pointerleave)="abandon()"
            (pointercancel)="abandon()"
            (click)="tap(-1)"
            [attr.aria-label]="
              ('calculator.shared.tiles.decrease' | translate) + ' ' + label()
            "
          >
            <i-lucide [img]="MinusIcon" [size]="18" aria-hidden="true" />
          </button>
          <div class="value num">
            <!-- One reading, one box: the unit can never be laid out apart
                 from the number it qualifies. -->
            <span class="reading"
              >{{ value() }}
              @if (unit(); as u) {
                <small>{{ u }}</small>
              }
            </span>
          </div>
          <button
            type="button"
            [disabled]="!canStepUp()"
            (pointerdown)="press(1)"
            (pointerup)="release()"
            (pointerleave)="abandon()"
            (pointercancel)="abandon()"
            (click)="tap(1)"
            [attr.aria-label]="
              ('calculator.shared.tiles.increase' | translate) + ' ' + label()
            "
          >
            <i-lucide [img]="PlusIcon" [size]="18" aria-hidden="true" />
          </button>
        </div>
      } @else {
        <ng-content />
      }
    </div>
  `,
  styles: `
    :host {
      position: relative;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px 12px;
      min-height: 68px;
      padding: 12px 16px;
    }

    // Rows of one card are told apart by an inset hairline — a rule that stops
    // short of the edges reads as a pause, not as a fence.
    :host(:not(:first-child))::before {
      content: '';
      position: absolute;
      top: 0;
      right: 16px;
      left: 16px;
      height: 1px;
      background: var(--hairline);
    }

    // The name keeps a floor — 7rem, and never less than its longest word:
    // when the font scale of the device leaves it less, the control drops
    // under it rather than squeeze the name into a column of syllables
    // (#104).
    .head {
      flex: 1 1 7rem;
      min-width: min-content;
    }

    .label {
      display: flex;
      align-items: center;
      gap: 2px;
      font-size: 0.95rem;
      font-weight: 550;
      line-height: 1.25;
      color: var(--ink);

      // The ⓘ is taller than the line it sits on; it overlaps rather than
      // push the rows apart.
      app-info-sheet-button {
        margin: -10px 0;
      }
    }

    .caption {
      margin-top: 3px;
      font-size: 0.78rem;
      line-height: 1.3;
      color: var(--ink-2);
    }

    .control {
      display: flex;
      justify-content: flex-end;
      min-width: 0;
      margin-left: auto;
    }

    // A control too wide for the line — a segmented choice — takes one of its
    // own, under the name it answers.
    :host(.stacked) {
      .head,
      .control {
        flex: 1 1 100%;
      }

      .control {
        display: block;
        margin-left: 0;
      }
    }

    // The stepper: one pill, the reading held between its two buttons.
    .ctrl {
      display: flex;
      align-items: center;
      padding: 2px;
      border-radius: var(--radius-full);
      background: var(--surface-sunken);

      button {
        display: grid;
        flex: none;
        place-items: center;
        width: calc(var(--tap) - 4px);
        height: calc(var(--tap) - 4px);
        padding: 0;
        border: 0;
        border-radius: var(--radius-full);
        background: var(--surface);
        color: var(--ink);
        box-shadow: var(--shadow-control);
        cursor: pointer;
        // A held button repeats; it must not start a text selection or a
        // callout under the finger meanwhile.
        user-select: none;
        -webkit-touch-callout: none;
        touch-action: manipulation;
        transition:
          transform 0.12s var(--ease),
          opacity 0.15s ease,
          color 0.15s ease;

        &:active:not(:disabled) {
          transform: scale(0.9);
          color: var(--accent);
        }

        &:disabled {
          opacity: 0.35;
          box-shadow: none;
          cursor: default;
        }
      }
    }

    .value {
      min-width: 4.4rem;
      padding: 0 6px;
      font-size: 1.1rem;
      font-weight: 650;
      letter-spacing: -0.01em;
      text-align: center;
      color: var(--ink);

      small {
        margin-left: 1px;
        font-size: 0.8rem;
        font-weight: 500;
        color: var(--ink-2);
      }
    }

    .reading {
      // A reading never breaks between its number and its unit (#104).
      white-space: nowrap;
    }
  `,
})
export class FieldRowComponent {
  readonly label = input.required<string>();
  readonly value = input<string | null>(null);
  readonly unit = input<string | null>(null);
  /** A derived reading under the name, e.g. the size a weight amounts to. */
  readonly caption = input<string | null>(null);
  /** Spoken name of the row, value and unit included. */
  readonly ariaLabel = input<string | null>(null);
  readonly sheetId = input<InfoSheetId | null>(null);
  /** `stacked` gives a wide projected control a line of its own. */
  readonly layout = input<'inline' | 'stacked'>('inline');
  readonly canStepUp = input(true);
  readonly canStepDown = input(true);

  readonly stepUp = output<void>();
  readonly stepDown = output<void>();

  protected readonly MinusIcon = MinusIcon;
  protected readonly PlusIcon = PlusIcon;

  private holdTimer: ReturnType<typeof setTimeout> | null = null;
  /** Whether the press in progress has already stepped by being held. */
  private hasRepeated = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.release());
  }

  /** A finger lands on a stepper: arm the repeat. */
  protected press(direction: 1 | -1): void {
    this.release();
    this.hasRepeated = false;
    this.holdTimer = setTimeout(() => this.repeat(direction), HOLD_DELAY_MS);
  }

  /** The finger lifts: the repeat stops, the closing click is still due. */
  protected release(): void {
    if (this.holdTimer !== null) {
      clearTimeout(this.holdTimer);
      this.holdTimer = null;
    }
  }

  /** The finger slides off or the gesture is taken away: no click will come. */
  protected abandon(): void {
    this.release();
    this.hasRepeated = false;
  }

  /** The click closing a press: one step, unless holding already stepped. */
  protected tap(direction: 1 | -1): void {
    if (this.hasRepeated) {
      this.hasRepeated = false;
      return;
    }
    this.emit(direction);
  }

  private repeat(direction: 1 | -1): void {
    const canStep = direction === 1 ? this.canStepUp() : this.canStepDown();
    if (!canStep) {
      this.holdTimer = null;
      return;
    }

    this.hasRepeated = true;
    this.emit(direction);
    this.holdTimer = setTimeout(() => this.repeat(direction), REPEAT_EVERY_MS);
  }

  private emit(direction: 1 | -1): void {
    (direction === 1 ? this.stepUp : this.stepDown).emit();
  }
}
