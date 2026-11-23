import { Horario_grid_item } from './../../../../../interfaces/citas/horario-grid.interface';
import {ChangeDetectionStrategy,Component,computed,input,output, viewChild} from '@angular/core';
import { ModalComponent } from '../../../../../components/modal/modal.component';
import { HorarioGridComponent } from '../../../../../components/horario-grid/horario-grid.component';
import { ButtonComponent } from '../../../../../components/button/button.component';

@Component({
  selector: 'app-modal-horarios-reserva',
  standalone: true,
  imports:[
            ModalComponent,
            HorarioGridComponent,ButtonComponent
          ],
  templateUrl: './modal-horarios-reserva.component.html',
  styleUrl: './modal-horarios-reserva.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ModalHorariosReservaComponent {

  // Información de la programación seleccionada
  readonly fecha = input<string>('');
  readonly turno = input<string>('');
  readonly hora_inicio = input<string>('');
  readonly hora_fin = input<string>('');

  // Horarios recibidos
  readonly horarios = input<readonly Horario_grid_item[]>([]);

  // Estado del proceso
  readonly procesando = input(false);
  readonly hora_cargando = input('');

  // Eventos hacia el componente padre
  readonly horario_seleccionado = output<Horario_grid_item>();
  readonly modal_cerrado = output<void>();

  // Modal reutilizable
  private readonly modal = viewChild(ModalComponent);

  abrir(): void {
    this.modal()?.open();
  }

  cerrar(): void {
    this.modal()?.close();
  }

  seleccionar_horario(horario: Horario_grid_item): void {
    if (!horario.disponible || this.procesando()) {
      return;
    }

    this.horario_seleccionado.emit(horario);
  }

  al_cerrar_modal(): void {
    this.modal_cerrado.emit();
  }
  readonly cantidad_disponibles = computed(
    () => this.horarios().filter(horario => horario.disponible).length
  );
}
