import {
  ComponentFixture,
  TestBed,
  fakeAsync,
  tick,
  waitForAsync,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideTranslateService } from '@ngx-translate/core';

import { DoughDefaultsService } from 'src/app/features/calculator/services/dough-defaults.service';
import { PrefsStorage } from 'src/app/shared/services/prefs-storage.service';
import { FakePrefsStorage } from 'src/app/shared/testing/fake-prefs-storage';

import { DoughDefaultsFormComponent } from './dough-defaults-form.component';

describe('DoughDefaultsFormComponent', () => {
  let component: DoughDefaultsFormComponent;
  let fixture: ComponentFixture<DoughDefaultsFormComponent>;
  let prefs: FakePrefsStorage;

  /** A user edit from the UI marks the control dirty; patchValue alone does not. */
  const userPicks = (
    field: 'hydrationRatio' | 'saltRatio' | 'pizzaWeight',
    value: number,
  ): void => {
    component['form'].controls[field].markAsDirty();
    component['form'].patchValue({ [field]: value });
  };

  beforeEach(waitForAsync(() => {
    prefs = new FakePrefsStorage();
    TestBed.configureTestingModule({
      imports: [DoughDefaultsFormComponent],
      providers: [
        provideTranslateService(),
        { provide: PrefsStorage, useValue: prefs },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DoughDefaultsFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  const stepper = (
    field: 'hydrationRatio' | 'saltRatio' | 'pizzaWeight',
    direction: 'up' | 'down',
  ): HTMLButtonElement =>
    fixture.debugElement.queryAll(
      By.css(`[data-testid="default-${field}"] .ctrl button`),
    )[direction === 'up' ? 1 : 0].nativeElement as HTMLButtonElement;

  /** Presses a stepper until it disables itself, and says where it stopped. */
  const stepToTheEnd = (direction: 'up' | 'down'): number => {
    for (let press = 0; press < 100; press++) {
      const button = stepper('hydrationRatio', direction);
      if (button.disabled) {
        break;
      }
      button.click();
      fixture.detectChanges();
    }

    return component['form'].controls.hydrationRatio.value;
  };

  it('offers the same hydration range as the calculator (55% to 80%)', () => {
    expect(stepToTheEnd('down')).toBe(0.55);
    expect(stepToTheEnd('up')).toBe(0.8);
  });

  it('stepping a Default updates the user Defaults', fakeAsync(() => {
    const defaults = TestBed.inject(DoughDefaultsService);
    const before = defaults.getDefaults().saltRatio;

    stepper('saltRatio', 'up').click();
    tick(250);

    expect(defaults.getDefaults().saltRatio).toBeGreaterThan(before);
    // A step is a user edit: it alone is persisted as an override.
    expect(Object.keys(prefs.get('calculator:defaults') ?? {})).toEqual([
      'saltRatio',
    ]);
  }));

  it('picking a value updates the user Defaults', fakeAsync(() => {
    const defaults = TestBed.inject(DoughDefaultsService);

    userPicks('hydrationRatio', 0.7);
    tick(250);

    expect(defaults.getDefaults().hydrationRatio).toBe(0.7);
  }));

  it('touching one Default keeps the others following the factory values', fakeAsync(() => {
    userPicks('hydrationRatio', 0.7);
    tick(250);

    // Only the edited field is persisted as an override: the untouched ones
    // must keep tracking FACTORY_DEFAULTS if a future release re-tunes them.
    expect(prefs.get('calculator:defaults')).toEqual({ hydrationRatio: 0.7 });
  }));
});
