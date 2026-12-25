import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideTranslateService } from '@ngx-translate/core';

import { PrefsStorage } from 'src/app/shared/services/prefs-storage.service';
import { FakePrefsStorage } from 'src/app/shared/testing/fake-prefs-storage';

import { SettingsFormComponent } from './settings-form.component';

describe('SettingsFormComponent', () => {
  let component: SettingsFormComponent;
  let fixture: ComponentFixture<SettingsFormComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [SettingsFormComponent],
      providers: [
        provideTranslateService(),
        { provide: PrefsStorage, useValue: new FakePrefsStorage() },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SettingsFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('offers exactly the v2 locales: English and French', () => {
    const options = fixture.debugElement.queryAll(
      By.css('[formControlName="locale"] [data-testid^="locale-"]'),
    );

    expect(
      options.map((option) =>
        (option.nativeElement as HTMLElement).getAttribute('data-testid'),
      ),
    ).toEqual(['locale-en', 'locale-fr']);
  });

  it('switches the appearance from its segmented choice', () => {
    const choice = (value: string): HTMLButtonElement =>
      fixture.debugElement.query(By.css(`[data-testid="appearance-${value}"]`))
        .nativeElement as HTMLButtonElement;

    choice('dark').click();
    fixture.detectChanges();

    expect(String(component['form'].controls.appearance.value)).toBe('dark');
    expect(choice('dark').getAttribute('aria-checked')).toBe('true');
    expect(choice('light').getAttribute('aria-checked')).toBe('false');
  });
});
