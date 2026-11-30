import { Component, signal, viewChild } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { CardGeneralComponent } from '../../../../components/card-general/card-general.component';
import { SelectComponent, SelectOption } from '../../../../components/select/select.component';
import { InputDateComponent } from '../../../../components/input-date/input-date.component';
import { ButtonComponent } from '../../../../components/button/button.component';
import { TableComponent } from '../../../../components/table/table.component';
import { BadgeComponent } from '../../../../components/badge/badge.component';
import { ModalAsignacionConsultorioComponent } from '../../components/asignacion-consultorio-page/modal-asignacion-consultorio/modal-asignacion-consultorio.component';
import { AlertDialogComponent } from '../../../../components/alert-dialog/alert-dialog.component';


@Component({
  selector: 'app-asignacion-consultorio-page',
  standalone: true,
  imports:[
            ReactiveFormsModule, CardGeneralComponent, SelectComponent,InputDateComponent,ButtonComponent, TableComponent,ModalAsignacionConsultorioComponent,AlertDialogComponent

          ],
  templateUrl: './asignacion-consultorio-page.component.html',
  styleUrl: './asignacion-consultorio-page.component.scss'
})
export class AsignacionConsultorioPageComponent {

  private readonly fb = new FormBuilder();
  readonly consultaRealizada = signal(false);
  readonly modalAsignacionConsultorio =viewChild<ModalAsignacionConsultorioComponent>('modalAsignacionConsultorio');
  readonly alertaConfirmacion = viewChild<AlertDialogComponent>('alertaConfirmacion');

  // DATOS FICTICIOS
  readonly actividadesMedicas = signal<SelectOption[]>([
    { value: 1, label: 'CONSULTA MÉDICA' },
    { value: 2, label: 'PROCEDIMIENTOS' },
    { value: 3, label: 'INTERCONSULTA' }
  ]);

  readonly consultorios = signal<SelectOption[]>([
    { value: 1, label: 'MEDICINA GENERAL' },
    { value: 2, label: 'CARDIOLOGÍA' },
    { value: 3, label: 'TRAUMATOLOGÍA' },
    { value: 4, label: 'NEUROLOGÍA' }
  ]);

  // FORMULARIO DE CONSULTA
  readonly consultaForm = this.fb.group({
    actividad_medica: [null as number | null, Validators.required],
    consultorio: [null as number | null, Validators.required],
    fecha_inicio: ['', Validators.required]
  });

  readonly columnasProgramacion = [
    {
      key: 'fecha',
      label: 'FECHA',
      align: 'center' as const
    },
    {
      key: 'turno',
      label: 'TURNO',
      align: 'left' as const,
      // icon: (value: unknown) => {
      //   switch (String(value).trim().toUpperCase()) {
      //     case 'MAÑANA':
      //       return 'fa-solid fa-sun';

      //     case 'TARDE':
      //       return 'fa-solid fa-moon';

      //     case 'NOCHE':
      //       return 'fa-solid fa-moon';

      //     default:
      //       return '';
      //   }
      // }
    },
    {
      key: 'medico',
      label: 'MÉDICO',
      align: 'left' as const,
      icon: 'fa-solid fa-user-doctor'
    },
    {
      key: 'actividad_medica',
      label: 'ACTIVIDAD MÉDICA',
      align: 'center' as const
    },
    {
      key: 'hora_inicio',
      label: 'HORA INICIO',
      align: 'center' as const,
      icon: 'fa-regular fa-clock'
    },
    {
      key: 'hora_termino',
      label: 'HORA TÉRMINO',
      align: 'center' as const,
      icon: 'fa-regular fa-clock'
    },
    {
      key: 'cupos',
      label: 'CUPOS',
      align: 'center' as const,
      badge: { clases: 'primary', size: 'sm' as const }
    },
    {
      key: 'reservados',
      label: 'RESERVADOS',
      align: 'center' as const,
      badge: { clases: 'warning', size: 'sm' as const }
    },
    {
      key: 'disponibles',
      label: 'DISPONIBLES',
      align: 'center' as const,
      badge: { clases: 'success', size: 'sm' as const }
    },
    {
      key: 'numero_consultorio',
      label: 'N.º CONSULTORIO',
      align: 'center' as const,
      badge: { clases: 'info', size: 'sm' as const }
    }
  ];

  readonly programaciones = signal<any[]>([]);

  // DATOS FICTICIOS TEMPORALES
  private readonly programacionesMock = signal([
    {
      id: 1,
      fecha: this.obtenerFechaActual(),
      turno: 'MAÑANA',
      medico: 'Dr. PÉREZ GARCÍA JUAN',
      codigo_consultorio: 3,
      codigo_actividad_medica: 1,
      actividad_medica: 'CONSULTA MÉDICA',
      hora_inicio: '08:00',
      hora_termino: '12:00',
      cupos: 12,
      reservados: 4,
      disponibles: 8,
      numero_consultorio: 1
    },
    {
      id: 2,
      fecha: this.obtenerFechaActual(),
      turno: 'MAÑANA',
      medico: 'Dra. RAMÍREZ LÓPEZ MARÍA',
      codigo_consultorio: 3,
      codigo_actividad_medica: 1,
      actividad_medica: 'CONSULTA MÉDICA',
      hora_inicio: '08:40',
      hora_termino: '12:00',
      cupos: 9,
      reservados: 9,
      disponibles: 0,
      numero_consultorio: 2
    },
    {
      id: 3,
      fecha: this.obtenerFechaActual(),
      turno: 'TARDE',
      medico: 'Dr. FLORES TORRES LUIS',
      codigo_consultorio: 3,
      codigo_actividad_medica: 1,
      actividad_medica: 'CONSULTA MÉDICA',
      hora_inicio: '14:00',
      hora_termino: '18:00',
      cupos: 12,
      reservados: 6,
      disponibles: 6,
      numero_consultorio: null
    }
  ]);

  consultarProgramacion(): void {

    if (this.consultaForm.invalid) {
      this.consultaForm.markAllAsTouched();
      return;
    }

    const filtros = this.consultaForm.getRawValue();

    // SIMULACIÓN TEMPORAL
    const resultados = this.programacionesMock().filter(item =>
      String(item.codigo_consultorio) === String(filtros.consultorio) &&
      String(item.codigo_actividad_medica) === String(filtros.actividad_medica) &&
      item.fecha === filtros.fecha_inicio
    );

    this.programaciones.set(resultados);
    this.consultaRealizada.set(true);
  }

  private obtenerFechaActual(): string {
    const fecha = new Date();
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');

    return `${anio}-${mes}-${dia}`;
  }

  readonly accionesProgramacion = [
    {
      id: 'asignar_consultorio',
      icon: 'fa-solid fa-stethoscope',
      color: 'purple' as const,
      variant: 'outline' as const,
      iconOnly: true,
      title: 'Asignar consultorio'
    }
  ];

  onAccionProgramacion(event: { action: string; row: any }): void {

    if (event.action !== 'asignar_consultorio') return;

    const programacion = event.row;
    const nombreConsultorio = this.consultorios().find( item => String(item.value) === String(programacion.codigo_consultorio) )?.label ?? '';
    this.modalAsignacionConsultorio()?.abrir( programacion,nombreConsultorio);
  }

  async actualizarConsultorio(event: any): Promise<void> {

    // ACTUALIZACIÓN TEMPORAL DE DATOS MOCK
    this.programacionesMock.update(registros =>
      registros.map(item => item.id === event.id ? {...item, numero_consultorio: event.numero_consultorio }: item) );

    // ACTUALIZAR TABLA
    this.consultarProgramacion();

    // ALERTA DE CONFIRMACIÓN
    await this.alertaConfirmacion()?.open({
      tipo: 'success',
      diseno: 'centrado',
      encabezado: 'SIGHO · Asignación de consultorio',
      titulo: 'Actualización exitosa',
      mensaje: 'El número de consultorio del médico se actualizó correctamente.',
      imagen: 'icono_de_aceptacion',
      texto_confirmar: 'Aceptar',
      color_confirmar: 'primary',
      mostrar_cancelar: false,
      cerrar_fuera: false,
      cerrar_escape: false
    });
  }
}
