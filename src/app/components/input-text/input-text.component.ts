import { Component, ElementRef, computed, effect, forwardRef, input, model, output, signal, viewChild } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { ComponentSize, PaletteColor, TableColumnAlignment } from '../../interfaces/util.interface';
import { LabelComponent } from '../label/label.component';
import { NgTemplateOutlet } from '@angular/common';

let nextInputTextId = 0;

@Component({
  selector: 'app-input-text',
  standalone: true,
  imports: [LabelComponent,NgTemplateOutlet],
  templateUrl: './input-text.component.html',
  styleUrl: './input-text.component.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => InputTextComponent), multi: true }],
})
export class InputTextComponent implements ControlValueAccessor {
  readonly label = input('');
  readonly sublabel = input('');
  readonly title = input('');
  readonly nombre = input('');
  readonly helpText = input('');
  readonly error = input('');
  readonly placeholder = input('');
  readonly name = input('');
  readonly id = input(`input-text-${nextInputTextId++}`);
  readonly type = input('text');
  readonly allowNegative = input(true);
  readonly autocomplete = input('off');
  readonly required = input(false);
  readonly requerido = input(false);
  readonly readonly = input(false);
  readonly invalid = input(false);
  readonly touched = input<boolean | null>(null);
  readonly dirty = input<boolean | null>(null);
  readonly cssClass = input('');
  readonly align = input<TableColumnAlignment>('start');
  readonly size = input<ComponentSize>('md');
  readonly color = input<PaletteColor>('primary');

  readonly textColor = input<PaletteColor | ''>('');
  readonly value = model<string | number | null | undefined>(undefined);
  readonly maxlength = input<number | null>(null);
  readonly minlength = input<number | null>(null);
  readonly ariaLabel = input('');

  readonly showLabel = input(true);

  readonly showFloatingLabel = input(false);

  readonly responsiveFloatingLabel = input(false);
  readonly disabled = input(false, { transform: (value: boolean | string) => value === '' || value === true || value === 'true' });

  readonly change = output<Event>();
  readonly inputEvent = output<Event>({ alias: 'input' });
  readonly focus = output<FocusEvent>();
  readonly blur = output<FocusEvent>();
  readonly keydown = output<KeyboardEvent>();
  readonly keyup = output<KeyboardEvent>();
  readonly enter = output<KeyboardEvent>();
  readonly touch = output<void>();
  readonly min = input<string | number | null | undefined>(null);
  readonly max = input<string | number | null | undefined>(null);
  readonly labelIcon = input('');
  readonly prefixIcon = input('');
  readonly suffix = input('');
  readonly step = input<string | number | null>(null);
  readonly persistentColor = input(false);


  readonly inputValue = signal('');
  readonly isDisabled = signal(false);
  private readonly input_control = viewChild<ElementRef<HTMLInputElement>>('input_control');
  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  constructor() {
    effect(() => {
      const value = this.value();
      if (value !== undefined) {
        this.inputValue.set(this.toText(value));
      }
    });
    effect(() => this.isDisabled.set(this.disabled()));
  }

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
  readonly alignmentClass = computed(() => `text-${this.align()}`);

  writeValue(value: string | number | null | undefined): void { this.value.set(value); }
  registerOnChange(fn: (value: string) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(disabled: boolean): void { this.isDisabled.set(disabled); }

  on_label_click(evento: MouseEvent): void {
    evento.preventDefault();
    if (!this.isDisabled()) this.input_control()?.nativeElement.focus();
  }

  handleInput(event: Event): void {
    const input = event.target as HTMLInputElement;
      let value = input.value;

      if (this.type() === 'number' &&!this.allowNegative() &&Number(value) < 0) {
        value = '';
        input.value = '';
      }
    this.inputValue.set(value);
    this.value.set(value);
    this.onChange(value);
    this.inputEvent.emit(event);
  }

  handleChange(event: Event): void { this.change.emit(event); }
  handleFocus(event: FocusEvent): void { this.focus.emit(event); }
  handleBlur(event: FocusEvent): void { this.onTouched(); this.touch.emit(); this.blur.emit(event); }
  handleKeydown(event: KeyboardEvent): void {
    if (!this.allowNegative() && (event.key === '-' || event.key === 'Subtract')) {
      event.preventDefault();
      return;
    }
    this.keydown.emit(event);
    if (event.key === 'Enter') this.enter.emit(event);
  }
  handleKeyup(event: KeyboardEvent): void { this.keyup.emit(event); }

  private toText(value: string | number | null | undefined): string { return value == null ? '' : String(value); }
}
