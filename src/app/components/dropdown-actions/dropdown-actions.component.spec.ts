import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OverlayContainer } from '@angular/cdk/overlay';
import { DropdownAction, DropdownActionsComponent } from './dropdown-actions.component';

describe('DropdownActionsComponent', () => {
  let fixture: ComponentFixture<DropdownActionsComponent>;
  let overlay_container: HTMLElement;
  const actions: DropdownAction[] = [
    { id: 'view', label: 'Ver', icon: 'fa-solid fa-eye', color: 'info' },
    { id: 'hidden', label: 'Oculta', visible: false },
    { id: 'disabled', label: 'Deshabilitada', disabled: true, separator: true },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [DropdownActionsComponent] }).compileComponents();
    fixture = TestBed.createComponent(DropdownActionsComponent);
    fixture.componentRef.setInput('actions', actions);
    fixture.detectChanges();
    overlay_container = TestBed.inject(OverlayContainer).getContainerElement();
  });

  afterEach(() => {
    fixture.destroy();
  });

  function open_menu(): void {
    fixture.nativeElement.querySelector('button').click();
    fixture.detectChanges();
  }

  it('renders visible actions in an external overlay and exposes trigger ARIA', () => {
    open_menu();
    expect(overlay_container.querySelectorAll('[role="menuitem"]').length).toBe(2);
    expect(fixture.nativeElement.querySelector('[role="menu"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('button').getAttribute('aria-expanded')).toBe('true');
    expect(overlay_container.querySelectorAll('[role="separator"]').length).toBe(1);
  });

  it('emits the original selected action and closes the menu', () => {
    const selected = vi.fn();
    fixture.componentInstance.action.subscribe(selected);
    open_menu();
    overlay_container.querySelector<HTMLButtonElement>('[role="menuitem"]')!.click();
    fixture.detectChanges();
    expect(selected).toHaveBeenCalledExactlyOnceWith(actions[0]);
    expect(fixture.nativeElement.querySelector('button').getAttribute('aria-expanded')).toBe('false');
  });

  it('does not emit or close for disabled actions', () => {
    const selected = vi.fn();
    fixture.componentInstance.action.subscribe(selected);
    open_menu();
    overlay_container.querySelector<HTMLButtonElement>('button:disabled')!.click();
    expect(selected).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('button').getAttribute('aria-expanded')).toBe('true');
  });

  it('disables the trigger when no actions are visible', () => {
    fixture.componentRef.setInput('actions', [{ id: 'hidden', label: 'Oculta', visible: false }]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button').disabled).toBe(true);
    open_menu();
    expect(overlay_container.querySelector('[role="menu"]')).toBeNull();
  });

  it('closes an existing menu when it is disabled', () => {
    open_menu();
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button').getAttribute('aria-expanded')).toBeNull();
    expect(fixture.nativeElement.querySelector('button').disabled).toBe(true);
  });

  it('keeps only one dropdown open', () => {
    const second_fixture = TestBed.createComponent(DropdownActionsComponent);
    second_fixture.componentRef.setInput('actions', actions);
    second_fixture.detectChanges();
    open_menu();
    second_fixture.nativeElement.querySelector('button').click();
    fixture.detectChanges();
    second_fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button').getAttribute('aria-expanded')).toBe('false');
    expect(second_fixture.nativeElement.querySelector('button').getAttribute('aria-expanded')).toBe('true');
    second_fixture.destroy();
  });

  it('closes on ancestor scrolling, including unregistered scroll containers', () => {
    open_menu();
    fixture.nativeElement.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button').getAttribute('aria-expanded')).toBe('false');
  });

  it('restores trigger focus on Escape', () => {
    open_menu();
    const item = overlay_container.querySelector<HTMLButtonElement>('[role="menuitem"]')!;
    item.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button').getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(fixture.nativeElement.querySelector('button'));
  });
});
