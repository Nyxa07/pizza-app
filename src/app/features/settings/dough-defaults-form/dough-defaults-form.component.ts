import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder } from '@angular/forms';

import { TranslatePipe } from '@ngx-translate/core';
import { debounceTime } from 'rxjs';

import {
  EXPERT_FIELD_OPTIONS,
  stepInList,
} from 'src/app/features/calculator/expert-form/expert-field-options';
import { ICalculatorInput } from 'src/app/features/calculator/interfaces/calculator-input.interface';
import {
  clampWeight,
  weightOptions,
} from 'src/app/features/calculator/pizza-format.model';
import {
  DoughDefaultsService,
  FACTORY_DEFAULTS,
} from 'src/app/features/calculator/services/dough-defaults.service';
import { NumberPipe } from 'src/app/shared/pipes/number.pipe';
import { FieldRowComponent } from 'src/app/shared/ui/field-row.component';

/** The Defaults this form lets the user set, each on a stepper. */
type DefaultField = 'hydrationRatio' | 'saltRatio' | 'pizzaWeight';

/**
 * « Mes pâtes par défaut » — the user-editable seed values every new
 * calculation starts from (issue #68). Temporarily hosted in the current
 * settings screen; moves with the v2 navigation.
 */
@Component({
  selector: 'app-dough-defaults-form',
  templateUrl: './dough-defaults-form.component.html',
  styleUrls: ['./dough-defaults-form.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FieldRowComponent, NumberPipe, TranslatePipe],
})
export class DoughDefaultsFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly doughDefaults = inject(DoughDefaultsService);
  private readonly seed = this.doughDefaults.getDefaults();

  /**
   * The grid each stepper walks — shared with the Expert rows so both forms
   * offer the same values. The ball weight is the one grid bound to a style;
   * this form does not expose the style, so it reads the one its own Defaults
   * carry.
   */
  private readonly grids: Readonly<Record<DefaultField, readonly number[]>> = {
    hydrationRatio: EXPERT_FIELD_OPTIONS.hydrationRatio,
    saltRatio: EXPERT_FIELD_OPTIONS.saltRatio,
    pizzaWeight: weightOptions(this.seed.pizzaType),
  };

  protected readonly form = this.fb.nonNullable.group({
    hydrationRatio: this.seed.hydrationRatio ?? FACTORY_DEFAULTS.hydrationRatio,
    saltRatio: this.seed.saltRatio,
    // A Default saved before the style bounds existed opens on its bound,
    // never on a value the grid below no longer offers.
    pizzaWeight: clampWeight(
      this.seed.pizzaType,
      this.seed.pizzaWeight ?? FACTORY_DEFAULTS.pizzaWeight,
    ),
  });

  constructor() {
    this.form.valueChanges
      .pipe(takeUntilDestroyed(), debounceTime(250))
      .subscribe(() => this.doughDefaults.update(this.dirtyValues()));
  }

  /** One step along the grid of a Default — a user edit, so it marks dirty. */
  protected step(field: DefaultField, direction: 1 | -1): void {
    const control = this.form.controls[field];
    control.markAsDirty();
    control.setValue(stepInList(this.grids[field], control.value, direction));
  }

  /** Whether a step in `direction` would move — false disables the stepper. */
  protected canStep(field: DefaultField, direction: 1 | -1): boolean {
    const grid = this.grids[field];
    const current = this.form.controls[field].value;
    return direction === 1
      ? grid[grid.length - 1] > current
      : grid[0] < current;
  }

  /**
   * Only the fields the user actually changed: an untouched field must keep
   * following FACTORY_DEFAULTS if a future release re-tunes it.
   */
  private dirtyValues(): Partial<ICalculatorInput> {
    const { hydrationRatio, saltRatio, pizzaWeight } = this.form.controls;
    const dirty: Partial<ICalculatorInput> = {};
    if (hydrationRatio.dirty) {
      dirty.hydrationRatio = hydrationRatio.value;
    }
    if (saltRatio.dirty) {
      dirty.saltRatio = saltRatio.value;
    }
    if (pizzaWeight.dirty) {
      dirty.pizzaWeight = pizzaWeight.value;
    }
    return dirty;
  }
}
