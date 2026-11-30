import { ChangeDetectionStrategy, Component,  computed,input, output, viewChild} from '@angular/core';
import { ModalComponent } from '../../../../../components/modal/modal.component';
import { HorarioGridComponent } from '../../../../../components/horario-grid/horario-grid.component';
import { ButtonComponent } from '../../../../../components/button/button.component';
import { Horario_grid_item } from '../../../../../interfaces/citas/horario-grid.interface';

@Component({
  selector: 'app-modal-horarios-reprogramacion',
  standalone: true,
  imports:[
            ModalComponent,HorarioGridComponent, ButtonComponent
          ],
  templateUrl: './modal-horarios-reprogramacion.component.html',
  styleUrl: './modal-horarios-reprogramacion.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ModalHorariosReprogramacionComponent {

  readonly modal = viewChild<ModalComponent>('modalHorarios');

  // DATOS RECIBIDOS DEL COMPONENTE PADRE
  readonly horarios = input<readonly Horario_grid_item[]>([]);
  readonly disabled = input(false);
  readonly hora_cargando = input('');

  // EVENTO DE SELECCIÓN
  readonly horario_seleccionado = output<Horario_grid_item>();

  // TOTAL DE HORARIOS DISPONIBLES
  readonly totalDisponibles = computed(() =>
    this.horarios().filter(horario => horario.disponible).length
  );

  // ABRIR MODAL
  abrir(): void {
    this.modal()?.open();
  }

  // CERRAR MODAL
  cerrar(): void {
    this.modal()?.close();
  }

  // SELECCIONAR HORARIO
  seleccionar_horario(horario: Horario_grid_item): void {

    if (!horario.disponible || this.disabled()) {
      return;
    }

    this.horario_seleccionado.emit(horario);

  }

}
