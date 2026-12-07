import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { ImagenPipe } from '../../pipes/imagen.pipe';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, OnDestroy, TemplateRef, ViewContainerRef, computed, effect, forwardRef, inject, input, output, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { ComponentSize, PaletteColor } from '../../interfaces/util.interface';
import { LabelComponent } from '../label/label.component';

export type SelectValue = string | number | null;
export interface SelectOption { value: SelectValue; label: string; detail?: string; count?: number; icon?: string; image?: string; tone?: PaletteColor; disabled?: boolean; }
export interface SelectChangeEvent { value: SelectValue; option: SelectOption | null; }

@Component({ selector: 'app-select', imports: [ImagenPipe, CommonModule, LabelComponent], changeDetection: ChangeDetectionStrategy.OnPush, templateUrl: './select.component.html', styleUrl: './select.component.scss', providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SelectComponent), multi: true }], host: { '(document:click)': 'closeWhenClickingOutside($event.target)' } })
export class SelectComponent implements ControlValueAccessor, OnDestroy {
  private readonly destroyRef = inject(DestroyRef);
  readonly label = input(''); readonly title = input(''); readonly nombre = input(''); readonly helpText = input(''); readonly error = input(''); readonly id = input('');
  readonly required = input(false); readonly requerido = input(false); readonly invalid = input(false); readonly touched = input<boolean | null>(null); readonly dirty = input<boolean | null>(null); readonly ariaLabel = input(''); readonly color = input<PaletteColor>('primary');
   readonly showLabel = input(true);
   readonly showFloatingLabel = input(false);
   readonly responsiveFloatingLabel = input(false);
  readonly options = input<SelectOption[]>([]); readonly apiItems = input<object[]>([]); readonly valueField = input('id'); readonly labelField = input('nombre');
  readonly detailField = input(''); readonly countField = input(''); readonly iconField = input(''); readonly imageField = input(''); readonly toneField = input('');

  readonly detailColor = input<PaletteColor>('secondary');
  readonly placeholder = input('Seleccionar'); readonly showEmptyOption = input(false); readonly emptyOptionLabel = input('-- SELECCIONAR --');
  readonly disabled = input(false); readonly dropup = input(false); readonly selectedValue = input<SelectValue>(null); readonly size = input<ComponentSize>('md');

  readonly searchable = input(false);
  readonly searchPlaceholder = input('Buscar...');
  readonly selectedValueChange = output<SelectValue>(); readonly change = output<SelectChangeEvent>();
  readonly isOpen = signal(false);
  readonly searchTerm = signal('');
  private readonly searchInputRef = viewChild<ElementRef<HTMLInputElement>>('searchInput');
  private readonly innerValue = signal<SelectValue>(null); private readonly disabledByForm = signal(false);
  readonly resolvedOptions = computed<SelectOption[]>(() => {
    if (this.options().length) return this.options();
    return this.apiItems().map(item => ({ value: this.read(item, this.valueField()) as SelectValue, label: String(this.read(item, this.labelField()) ?? ''),
      detail: this.detailField() ? String(this.read(item, this.detailField()) ?? '') : undefined, count: this.countField() ? Number(this.read(item, this.countField())) : undefined,
      icon: this.iconField() ? String(this.read(item, this.iconField()) ?? '') : undefined, image: this.imageField() ? String(this.read(item, this.imageField()) ?? '') : undefined,
      tone: this.toneField() ? this.read(item, this.toneField()) as PaletteColor : undefined, disabled: Boolean(this.read(item, 'disabled')) }));
  });
  readonly displayOptions = computed(() => {
    let options = this.resolvedOptions();
    const query = this.searchTerm().trim();
    if (this.searchable() && query) {
      const normalize = (text: string) =>
        text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      const normQuery = normalize(query);
      options = options.filter(option =>
        normalize(option.label).includes(normQuery) ||
        (option.detail && normalize(option.detail).includes(normQuery))
      );
    }
    if (this.showEmptyOption() && !query) {
      return [
        { value: '', label: this.emptyOptionLabel(), tone: 'secondary' as PaletteColor },
        ...options.filter(option => !this.sameValue(option.value, ''))
      ];
    }
    return options;
  });
  readonly selectedOption = computed(() => this.displayOptions().find(option => this.sameValue(option.value, this.innerValue())) ?? null);
  readonly isDisabled = computed(() => this.disabled() || this.disabledByForm());
  readonly visibleLabel = computed(() => this.label() || this.nombre());
  readonly label_title = computed(() => this.title() || this.visibleLabel());
  readonly hasError = computed(() => {
    if (this.error()) {
      return true;
    }
    if (!this.invalid()) {
      return false;
    }
    if (this.touched() !== null || this.dirty() !== null) {
      return (this.touched() ?? false) || (this.dirty() ?? false);
    }
    return true;
  });
  readonly useFloatingLabel = computed(() => !!this.visibleLabel() && (this.showFloatingLabel() || (this.responsiveFloatingLabel() && this.size() === 'xs')));
  readonly showExternalLabel = computed(() => !!this.visibleLabel() && this.showLabel() && !(this.responsiveFloatingLabel() && this.size() === 'xs'));
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly overlay = inject(Overlay);
  private readonly vcr = inject(ViewContainerRef);
  private readonly triggerRef = viewChild<ElementRef<HTMLButtonElement>>('triggerButton');
  private readonly dropdownTemplate = viewChild<TemplateRef<unknown>>('dropdownTemplate');
  private overlayRef: OverlayRef | null = null;
  private onChange: (value: SelectValue) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  constructor() { effect(() => this.setValue(this.selectedValue(), false)); }
  ngOnDestroy(): void { this.closeOverlay(); }
  toggle(): void {
    if (this.isDisabled()) return;
    if (this.isOpen()) {
      this.closeOverlay();
    } else {
      this.openOverlay();
      if (this.searchable()) {
        setTimeout(() => this.searchInputRef()?.nativeElement.focus(), 0);
      }
    }
  }
  private openOverlay(): void {
    const triggerEl = this.triggerRef()?.nativeElement;
    const template = this.dropdownTemplate();
    if (!triggerEl || !template) return;

    this.closeOverlay();
    const positionStrategy = this.overlay
      .position()
      .flexibleConnectedTo(triggerEl)
      .withPositions([
        { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
        { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 },
      ]);

    this.overlayRef = this.overlay.create({
      positionStrategy,
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
      width: triggerEl.getBoundingClientRect().width,
      hasBackdrop: true,
      backdropClass: 'cdk-overlay-transparent-backdrop',
    });

    this.overlayRef.backdropClick().pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.closeOverlay());
    this.overlayRef.attach(new TemplatePortal(template, this.vcr));
    this.isOpen.set(true);
  }
  private closeOverlay(): void {
    this.overlayRef?.dispose();
    this.overlayRef = null;
    this.isOpen.set(false);
    this.searchTerm.set('');
  }
  on_label_click(evento: MouseEvent): void { evento.preventDefault(); this.toggle(); }
  select(option: SelectOption): void {
    if (option.disabled) return;
    this.setValue(option.value, true);
    this.closeOverlay();
    this.onTouched();
  }
  on_search_input(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchTerm.set(target.value);
  }
  on_search_keydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.closeOverlay();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const firstValid = this.displayOptions().find(o => !o.disabled && o.value !== '');
      if (firstValid) {
        this.select(firstValid);
      }
    }
  }
  clear_search(event: MouseEvent): void {
    event.stopPropagation();
    this.searchTerm.set('');
    setTimeout(() => this.searchInputRef()?.nativeElement.focus(), 0);
  }
  writeValue(value: SelectValue): void { this.setValue(value, false); }
  registerOnChange(fn: (value: SelectValue) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(disabled: boolean): void {
    this.disabledByForm.set(disabled);
    if (disabled) {
      this.isOpen.set(false);
      this.searchTerm.set('');
    }
  }
  closeWhenClickingOutside(target: EventTarget | null): void {
    if (target instanceof Node && !this.elementRef.nativeElement.contains(target)) {
      this.isOpen.set(false);
      this.searchTerm.set('');
    }
  }
  private setValue(value: SelectValue, emit: boolean): void { this.innerValue.set(value); if (emit) { this.onChange(value); this.selectedValueChange.emit(value); this.change.emit({ value, option: this.selectedOption() }); } }
  private read(item: object, path: string): unknown { return path.split('.').reduce<unknown>((value, key) => value && typeof value === 'object' ? (value as Record<string, unknown>)[key] : undefined, item); }
  private sameValue(first: SelectValue, second: SelectValue): boolean { return String(first) === String(second); }
}
