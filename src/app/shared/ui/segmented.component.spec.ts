import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { provideTranslateService } from '@ngx-translate/core';

import { SegmentedComponent } from './segmented.component';
import type { SegmentedOption } from './segmented.component';

type Yeast = 'dry' | 'instant' | 'fresh';

const YEASTS: readonly SegmentedOption<Yeast>[] = [
  { value: 'dry', label: 'Sèche active', testId: 'yeast-dry' },
  { value: 'instant', label: 'Instantanée', testId: 'yeast-instant' },
  { value: 'fresh', label: 'Fraîche', testId: 'yeast-fresh' },
];

/** Layout is measured in CSS pixels, with a tolerance for sub-pixel rounding. */
const TOLERANCE_PX = 0.5;

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SegmentedComponent],
  template: `
    <div [style.width.px]="width()">
      <app-segmented
        ariaLabel="Levure"
        [options]="options"
        [value]="value()"
        (valueChange)="picked.push($event)"
      />
    </div>
  `,
})
class BoundHostComponent {
  readonly options = YEASTS;
  readonly value = signal<Yeast | null>('dry');
  readonly width = signal(296);
  readonly picked: (Yeast | null)[] = [];
}

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, SegmentedComponent],
  template: `<app-segmented [options]="options" [formControl]="control" />`,
})
class FormHostComponent {
  readonly options = YEASTS;
  readonly control = new FormControl<Yeast>('instant', { nonNullable: true });
}

describe('SegmentedComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideTranslateService()] });
  });

  const radios = (fixture: ComponentFixture<unknown>): HTMLButtonElement[] =>
    Array.from(
      (
        fixture.nativeElement as HTMLElement
      ).querySelectorAll<HTMLButtonElement>('[role="radio"]'),
    );

  const checked = (fixture: ComponentFixture<unknown>): (string | null)[] =>
    radios(fixture)
      .filter((radio) => radio.getAttribute('aria-checked') === 'true')
      .map((radio) => radio.getAttribute('data-testid'));

  describe('bound to a value', () => {
    let fixture: ComponentFixture<BoundHostComponent>;

    beforeEach(() => {
      fixture = TestBed.createComponent(BoundHostComponent);
      fixture.detectChanges();
    });

    it('shows every answer, the chosen one checked', () => {
      const group = (fixture.nativeElement as HTMLElement).querySelector(
        '[role="radiogroup"]',
      )!;

      expect(group.getAttribute('aria-label')).toBe('Levure');
      expect(radios(fixture).map((radio) => radio.textContent!.trim())).toEqual(
        ['Sèche active', 'Instantanée', 'Fraîche'],
      );
      expect(checked(fixture)).toEqual(['yeast-dry']);
    });

    it('sets the answer in one tap, and says so once', () => {
      const [dry, , fresh] = radios(fixture);

      fresh.click();
      fresh.click();
      fixture.detectChanges();

      expect(fixture.componentInstance.picked).toEqual(['fresh']);
      expect(checked(fixture)).toEqual(['yeast-fresh']);

      dry.click();
      expect(fixture.componentInstance.picked).toEqual(['fresh', 'dry']);
    });

    it('follows the value it is given', () => {
      fixture.componentInstance.value.set('instant');
      fixture.detectChanges();

      expect(checked(fixture)).toEqual(['yeast-instant']);
    });

    it('shares the line evenly while every answer holds in its share', () => {
      const [first, second, third] = radios(fixture).map((radio) =>
        radio.getBoundingClientRect(),
      );

      expect(second.top).toBeCloseTo(first.top, 0);
      expect(third.top).toBeCloseTo(first.top, 0);
      expect(second.width).toBeCloseTo(first.width, 0);
      expect(third.width).toBeCloseTo(first.width, 0);
    });

    it('drops answers under the others rather than leave its box', () => {
      // What an enlarged system font leaves of the line (#104).
      fixture.componentInstance.width.set(150);
      fixture.detectChanges();

      const box = (fixture.nativeElement as HTMLElement)
        .querySelector('app-segmented')!
        .getBoundingClientRect();
      const rects = radios(fixture).map((radio) =>
        radio.getBoundingClientRect(),
      );

      for (const rect of rects) {
        expect(rect.right).toBeLessThanOrEqual(box.right + TOLERANCE_PX);
        expect(rect.left).toBeGreaterThanOrEqual(box.left - TOLERANCE_PX);
      }
      expect(rects[2].top).toBeGreaterThan(rects[0].top);
    });
  });

  describe('as a form control', () => {
    let fixture: ComponentFixture<FormHostComponent>;

    beforeEach(() => {
      fixture = TestBed.createComponent(FormHostComponent);
      fixture.detectChanges();
    });

    it('reads the control and writes the answer back to it', () => {
      expect(checked(fixture)).toEqual(['yeast-instant']);

      radios(fixture)[2].click();
      fixture.detectChanges();

      const { control } = fixture.componentInstance;
      expect(control.value).toBe('fresh');
      expect(control.touched).toBeTrue();
    });

    it('cannot be answered while its control is disabled', () => {
      fixture.componentInstance.control.disable();
      fixture.detectChanges();

      expect(radios(fixture).every((radio) => radio.disabled)).toBeTrue();
    });
  });
});
