import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, output, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AlertDialogComponent } from '../alert-dialog/alert-dialog.component';
import { ButtonComponent } from '../button/button.component';
import { InputTextComponent } from '../input-text/input-text.component';
import { ModalComponent } from '../modal/modal.component';

export type TipoContacto = 'celular' | 'correo';
export interface ContactoActualizado { persona_id: number; tipo: TipoContacto; valor: string; }

@Component({
  selector: 'app-modal-actualizar-contacto',
  standalone: true,
  imports: [ReactiveFormsModule, ModalComponent, InputTextComponent, ButtonComponent, AlertDialogComponent],
  templateUrl: './modal-actualizar-contacto.component.html',
  styleUrl: './modal-actualizar-contacto.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModalActualizarContactoComponent {
  readonly actualizado = output<ContactoActualizado>();
  readonly formulario = new FormGroup({ valor: new FormControl('', { nonNullable: true }) });
  readonly tipo = signal<TipoContacto>('celular');
  readonly confirmando = signal(false);
  readonly validacion_solicitada = signal(false);
  readonly titulo = computed(() => this.tipo() === 'celular' ? 'Actualizar celular' : 'Actualizar correo electrónico');
  readonly etiqueta = computed(() => this.tipo() === 'celular' ? 'Número de celular' : 'Correo electrónico');
  readonly icono = computed(() => this.tipo() === 'celular' ? 'fa-solid fa-phone' : 'fa-regular fa-envelope');

  private readonly modal = viewChild.required(ModalComponent);
  private readonly alerta = viewChild.required(AlertDialogComponent);
  private readonly destroy_ref = inject(DestroyRef);
  private persona_id?: number;

  abrir(tipo: TipoContacto, persona_id: number, valor_actual: string | null): void {
    if (this.confirmando() || this.modal().modalRef) {
      return;
    }
    this.persona_id = persona_id;
    this.tipo.set(tipo);
    this.validacion_solicitada.set(false);
    const control = this.formulario.controls.valor;
    control.setValidators(tipo === 'celular'
      ? [Validators.required, Validators.pattern(/^9[0-9]{8}$/)]
      : [Validators.required, Validators.email]);
    control.reset(valor_actual ?? '');
    this.modal().open();
  }

  cerrar(): void {
    if (!this.confirmando()) {
      this.modal().close();
    }
  }

  limpiar(): void {
    this.persona_id = undefined;
    this.formulario.reset();
    this.validacion_solicitada.set(false);
  }

  mensaje_error(): string {
    if (!this.validacion_solicitada()) return '';
    const control = this.formulario.controls.valor;
    if (control.hasError('required')) return 'Este campo es obligatorio.';
    if (control.hasError('pattern')) return 'Ingrese un celular de 9 dígitos que comience con 9.';
    if (control.hasError('email')) return 'Ingrese un correo electrónico válido.';
    return '';
  }

  async actualizar(): Promise<void> {

    if (this.persona_id === undefined || this.confirmando()) return;

    this.validacion_solicitada.set(true);
    const control = this.formulario.controls.valor;
    control.setValue(control.value.trim());

    if (control.invalid) {control.markAsTouched();
      return;
    }

    this.actualizado.emit({
      persona_id: this.persona_id,
      tipo: this.tipo(),
      valor: control.value
    });

    const mensaje = this.tipo() === 'celular'
      ? 'El número de celular se actualizó correctamente.'
      : 'El correo electrónico se actualizó correctamente.';

    this.modal().close();

    await this.alerta().open({
      tipo: 'success',
      imagen:'icono_de_aceptacion',
      titulo: 'Actualización exitosa',
      mensaje: mensaje
    });
  }
}
