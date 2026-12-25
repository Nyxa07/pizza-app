import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  ComponentFixture,
  TestBed,
  fakeAsync,
  tick,
} from '@angular/core/testing';

import { ModalController } from '@ionic/angular/standalone';

import { provideTranslateService } from '@ngx-translate/core';

import { InfoSheetId } from 'src/app/features/sheets/enums/info-sheet-id.enum';

import { FieldRowComponent } from './field-row.component';

/** Layout is measured in CSS pixels, with a tolerance for sub-pixel rounding. */
const TOLERANCE_PX = 0.5;
/** A stepper button stays a comfortable target whatever the font scale. */
const MIN_TAP_PX = 40;
/** A 360px viewport minus the page inset: the card the rows live in. */
const PHONE_CARD_PX = 328;

/**
 * The rows of one `.field-group` card, as the forms compose them: a stepper
 * with a unit and a caption, a bare count, and a wide projected control that
 * takes a line of its own.
 */
@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FieldRowComponent],
  template: `
    <div class="field-group" [style.width.px]="width()">
      <app-field-row
        class="unit-row"
        label="Taille de la pizza"
        value="26"
        unit="cm"
        caption="Pâton de 130 g"
        ariaLabel="Taille de la pizza 26 cm"
        [sheetId]="sheetId"
        [canStepUp]="canStepUp()"
        (stepUp)="steps.set(steps() + 1)"
        (stepDown)="steps.set(steps() - 1)"
      />
      <app-field-row class="plain-row" label="Pâtons" value="5" />
      <app-field-row class="stacked-row" label="Type de pâte" layout="stacked">
        <span class="projected">Directe · Poolish</span>
      </app-field-row>
    </div>
  `,
  styles: `
    .projected {
      display: block;
    }
  `,
})
class FieldGroupHostComponent {
  readonly sheetId = InfoSheetId.HYDRATION;
  readonly width = signal(PHONE_CARD_PX);
  readonly canStepUp = signal(true);
  readonly steps = signal(0);
}

const provideRowDependencies = (): void => {
  TestBed.configureTestingModule({
    providers: [
      provideTranslateService(),
      {
        provide: ModalController,
        useValue: jasmine.createSpyObj<ModalController>('ModalController', [
          'create',
        ]),
      },
    ],
  });
};

const rectIn = (host: HTMLElement, selector: string): DOMRect => {
  const element = host.querySelector(selector);
  if (!element) {
    throw new Error(`Missing "${selector}" in the field group`);
  }

  return element.getBoundingClientRect();
};

describe('FieldRowComponent', () => {
  let fixture: ComponentFixture<FieldGroupHostComponent>;
  let host: HTMLElement;

  beforeEach(() => {
    provideRowDependencies();

    fixture = TestBed.createComponent(FieldGroupHostComponent);
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
  });

  const rect = (selector: string): DOMRect => rectIn(host, selector);

  const buttons = (row: string): HTMLButtonElement[] =>
    Array.from(host.querySelectorAll<HTMLButtonElement>(`${row} .ctrl button`));

  const pointer = (button: HTMLButtonElement, type: string): void => {
    button.dispatchEvent(new Event(type));
  };

  it('sets the stepper beside the name it answers', () => {
    const head = rect('.unit-row .head');
    const ctrl = rect('.unit-row .ctrl');

    expect(ctrl.left).toBeGreaterThanOrEqual(head.right - TOLERANCE_PX);
    expect(ctrl.top).toBeLessThan(head.bottom);
  });

  it('holds the reading between its two buttons', () => {
    const [minus, plus] = buttons('.unit-row').map((b) =>
      b.getBoundingClientRect(),
    );
    const value = rect('.unit-row .value');

    expect(value.left).toBeGreaterThanOrEqual(minus.right - TOLERANCE_PX);
    expect(plus.left).toBeGreaterThanOrEqual(value.right - TOLERANCE_PX);
  });

  it('lines up the steppers of neighbouring rows', () => {
    // A caption or a unit on one row must not shift its stepper out of the
    // column the rows of a card share.
    expect(rect('.unit-row .ctrl').right).toBeCloseTo(
      rect('.plain-row .ctrl').right,
      0,
    );
    expect(rect('.unit-row .ctrl').width).toBeCloseTo(
      rect('.plain-row .ctrl').width,
      0,
    );
  });

  it('gives a stacked control a line of its own, under its name', () => {
    const head = rect('.stacked-row .head');
    const projected = rect('.stacked-row .projected');

    expect(projected.top).toBeGreaterThanOrEqual(head.bottom - TOLERANCE_PX);
    expect(projected.width).toBeGreaterThan(PHONE_CARD_PX * 0.8);
  });

  it('announces itself as one group carrying its value', () => {
    const row = host.querySelector('.unit-row')!;

    expect(row.getAttribute('role')).toBe('group');
    expect(row.getAttribute('aria-label')).toBe('Taille de la pizza 26 cm');
    expect(host.querySelector('.plain-row')!.hasAttribute('role')).toBeFalse();
  });

  it('steps once per tap', () => {
    const [minus, plus] = buttons('.unit-row');

    plus.click();
    plus.click();
    minus.click();

    expect(fixture.componentInstance.steps()).toBe(1);
  });

  it('disables a stepper that has reached its bound', () => {
    fixture.componentInstance.canStepUp.set(false);
    fixture.detectChanges();
    const [minus, plus] = buttons('.unit-row');

    expect(plus.disabled).toBeTrue();
    expect(minus.disabled).toBeFalse();
  });

  it('keeps stepping while a stepper is held, and not once more on release', fakeAsync(() => {
    const [, plus] = buttons('.unit-row');

    pointer(plus, 'pointerdown');
    tick(400);
    expect(fixture.componentInstance.steps())
      .withContext('a short press is not a hold')
      .toBe(0);

    tick(20 + 90 * 3);
    expect(fixture.componentInstance.steps()).toBe(4);

    pointer(plus, 'pointerup');
    plus.click();
    tick(1000);
    expect(fixture.componentInstance.steps())
      .withContext('the click closing the hold adds nothing')
      .toBe(4);

    plus.click();
    expect(fixture.componentInstance.steps()).toBe(5);
  }));

  it('stops repeating when the finger slides off the stepper', fakeAsync(() => {
    const [, plus] = buttons('.unit-row');

    pointer(plus, 'pointerdown');
    tick(420);
    pointer(plus, 'pointerleave');
    tick(1000);
    expect(fixture.componentInstance.steps()).toBe(1);

    // No click closed that press: the next tap counts.
    plus.click();
    expect(fixture.componentInstance.steps()).toBe(2);
  }));

  it('stops repeating at the bound', fakeAsync(() => {
    const [, plus] = buttons('.unit-row');

    pointer(plus, 'pointerdown');
    tick(420);
    fixture.componentInstance.canStepUp.set(false);
    fixture.detectChanges();
    tick(1000);

    expect(fixture.componentInstance.steps()).toBe(1);
  }));
});

/**
 * A row must read the same whatever font scale the device applies (#104). The
 * root font size stands in for that scale: every type size in the row is in
 * `rem` while the steppers keep their pixel footprint, so raising it squeezes
 * the room left for the name exactly as an enlarged system font does.
 */
describe('FieldRowComponent under a device font scale', () => {
  let host: HTMLElement;
  let rootFontSize: string;

  beforeEach(() => {
    rootFontSize = document.documentElement.style.fontSize;
    provideRowDependencies();
  });

  afterEach(() => {
    document.documentElement.style.fontSize = rootFontSize;
  });

  const render = (scalePx: number, cardWidthPx = PHONE_CARD_PX): void => {
    document.documentElement.style.fontSize = `${scalePx}px`;

    const fixture = TestBed.createComponent(FieldGroupHostComponent);
    fixture.componentInstance.width.set(cardWidthPx);
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
  };

  const rect = (selector: string): DOMRect => rectIn(host, selector);

  // A reading that kept its unit on its line is exactly as tall as a reading
  // with no unit to lose; a wrapped one is twice that.
  const readsOnOneLine = (): boolean =>
    Math.abs(
      rect('.unit-row .reading').height - rect('.plain-row .reading').height,
    ) < TOLERANCE_PX;

  for (const [scale, scalePx] of [
    ['100%', 16],
    ['125%', 20],
    ['150%', 24],
  ] as const) {
    it(`keeps the unit on the line of its value at ${scale}`, () => {
      render(scalePx);

      expect(readsOnOneLine()).toBeTrue();
    });

    it(`keeps every row inside the card at ${scale}`, () => {
      render(scalePx);
      const card = rect('.field-group');

      for (const row of ['.unit-row', '.plain-row', '.stacked-row']) {
        const control = rect(`${row} .control`);
        expect(control.right)
          .withContext(row)
          .toBeLessThanOrEqual(card.right + TOLERANCE_PX);
        expect(control.left)
          .withContext(row)
          .toBeGreaterThanOrEqual(card.left - TOLERANCE_PX);
      }
    });

    it(`never lets the stepper sit over the name at ${scale}`, () => {
      render(scalePx);
      const head = rect('.unit-row .head');
      const ctrl = rect('.unit-row .ctrl');

      // Beside the name, or below it — never on top of it.
      expect(
        ctrl.left >= head.right - TOLERANCE_PX ||
          ctrl.top >= head.bottom - TOLERANCE_PX,
      ).toBeTrue();
    });

    it(`keeps the steppers a full target at ${scale}`, () => {
      render(scalePx);
      const button = rect('.unit-row .ctrl button');

      expect(button.width).toBeGreaterThanOrEqual(MIN_TAP_PX - TOLERANCE_PX);
      expect(button.height).toBeGreaterThanOrEqual(MIN_TAP_PX - TOLERANCE_PX);
    });
  }

  it('drops the stepper under the name when the row runs out of room', () => {
    render(24, 240);

    expect(rect('.unit-row .ctrl').top).toBeGreaterThanOrEqual(
      rect('.unit-row .head').bottom - TOLERANCE_PX,
    );
    expect(readsOnOneLine()).withContext('the reading stays whole').toBeTrue();
  });
});
