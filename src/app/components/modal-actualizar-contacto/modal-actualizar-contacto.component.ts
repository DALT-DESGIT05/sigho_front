import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AlertDialogComponent } from '../alert-dialog/alert-dialog.component';
import { ButtonComponent } from '../button/button.component';
import { InputTextComponent } from '../input-text/input-text.component';
import { ModalComponent } from '../modal/modal.component';
import { PacienteService } from '../../services/pacientes/paciente.service';
import { ActualizarContactoPacienteRequest } from '../../interfaces/pacientes/paciente.interface';
import { firstValueFrom } from 'rxjs';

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

  readonly actualizar_backend = input(false);
  private readonly pacienteService = inject(PacienteService);
  private celular_actual: string | null = null;
  private correo_actual: string | null = null;

  private readonly modal = viewChild.required(ModalComponent);
  private readonly alerta = viewChild.required(AlertDialogComponent);
  private readonly destroy_ref = inject(DestroyRef);
  private persona_id?: number;

  abrir(tipo: TipoContacto,persona_id: number,valor_actual: string | null,celular_actual: string | null = null,correo_actual: string | null = null ): void {

    if (this.confirmando() || this.modal().modalRef) {
      return;
    }

    this.persona_id = persona_id;
    this.celular_actual = celular_actual;
    this.correo_actual = correo_actual;

    this.tipo.set(tipo);
    this.validacion_solicitada.set(false);

    const control = this.formulario.controls.valor;
    control.setValidators(tipo === 'celular' ? [Validators.required, Validators.pattern(/^9[0-9]{8}$/)]: [Validators.required, Validators.email]);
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
    this.celular_actual = null;
    this.correo_actual = null;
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

    if (control.invalid) {
      control.markAsTouched();return;
    }

    const persona_id = this.persona_id;
    const tipo = this.tipo();
    let valor = control.value;
    this.confirmando.set(true);

    try {

      // ACTUALIZACIÓN REAL MEDIANTE EL BACKEND
      if (this.actualizar_backend()) {

        const request: ActualizarContactoPacienteRequest = {
          persona_id,
          celular: tipo === 'celular' ? valor: this.celular_actual,
          correo_electronico: tipo === 'correo'? valor : this.correo_actual
        };

        const { data } = await firstValueFrom(
          this.pacienteService.update_contacto(request, true)
        );

        if (!data || data.persona_id !== persona_id) {
          throw new Error('Respuesta de actualización no válida.');
        }

        this.celular_actual = data.celular;
        this.correo_actual = data.correo_electronico;

        valor = (tipo === 'celular'? data.celular: data.correo_electronico) ?? '';
      }

      // NOTIFICAR AL COMPONENTE PADRE
      this.actualizado.emit({ persona_id, tipo,valor });

      const mensaje = tipo === 'celular' ? 'El número de celular se actualizó correctamente.' : 'El correo electrónico se actualizó correctamente.';
      this.modal().close();

      await this.alerta().open({
        tipo: 'success',
        imagen: 'icono_de_aceptacion',
        titulo: 'Actualización exitosa',
        mensaje
      });

    } catch (error) {

      console.error('Error al actualizar contacto:', error);

      await this.alerta().open({
        tipo: 'error',
        titulo: 'Error de actualización',
        mensaje: 'No se pudo actualizar la información de contacto.'
      });

    } finally {
      this.confirmando.set(false);
    }
  }
}
