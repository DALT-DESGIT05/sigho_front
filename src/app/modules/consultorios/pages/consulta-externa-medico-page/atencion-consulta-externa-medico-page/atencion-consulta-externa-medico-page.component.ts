import { ChangeDetectionStrategy, Component, inject, signal, viewChild,} from '@angular/core';
import { FormBuilder, ReactiveFormsModule,Validators,} from '@angular/forms';
import { CardGeneralComponent } from '../../../../../components/card-general/card-general.component';
import { SelectComponent } from '../../../../../components/select/select.component';
import { ButtonComponent } from '../../../../../components/button/button.component';
import { TableComponent } from '../../../../../components/table/table.component';
import { DropdownAction } from '../../../../../components/dropdown-actions/dropdown-actions.component';
import { TableColumn, PaletteColor } from '../../../../../interfaces/util.interface';
import { AccionesPacienteCitadoComponent } from '../../../components/consulta-externa-enfermera-page/acciones_paciente_citado/acciones-paciente-citado.component';
import { AlertDialogComponent } from '../../../../../components/alert-dialog/alert-dialog.component';
import { ActivatedRoute, Router } from '@angular/router';

// MODELO TEMPORAL DE PACIENTES CITADOS

interface PacienteCitado {
  id: number;
  estado: PaletteColor;
  hora: string;
  numero_registro: string;
  tipo: string;
  historia_clinica: string;
  apellidos_nombres: string;
  situacion: string;
  pago: string;
  puede_acreditar: boolean;
  asistio: string | null;
  llamada: string | null;
  mostrar_acciones: boolean;
}

@Component({
  selector: 'app-atencion-consulta-externa-medico-page',
  standalone: true,
  imports:[
            ReactiveFormsModule,AlertDialogComponent,
            CardGeneralComponent,
            SelectComponent,
            ButtonComponent,
            TableComponent,
            AccionesPacienteCitadoComponent,
          ],
  templateUrl: './atencion-consulta-externa-medico-page.component.html',
  styleUrl: './atencion-consulta-externa-medico-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AtencionConsultaExternaMedicoPageComponent {

  private readonly fb = inject(FormBuilder);
  private readonly alerta = viewChild.required(AlertDialogComponent);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  // FORMULARIO DE CONSULTA

  readonly filtrosForm = this.fb.group({
    actividad_medica: this.fb.control<number | null>(null, Validators.required ),
    consultorio: this.fb.control<number | null>(null, Validators.required),
    medico: this.fb.control<number | null>( null, Validators.required),
    turno: this.fb.control<number | null>( null, Validators.required),

  });

  // DATOS TEMPORALES DE FILTROS

  readonly actividadesMedicas = signal([
    { id: 1, nombre: 'CONSULTA MÉDICA' },
  ]);

  readonly consultorios = signal([
    { id: 1, nombre: 'TRAUMATOLOGÍA' },
    { id: 2, nombre: 'CARDIOLOGÍA' },
    { id: 3, nombre: 'MEDICINA INTERNA' },
  ]);

  readonly medicos = signal([
    { id: 1, nombre: 'MÉDICO DE EJEMPLO 01' },
    { id: 2, nombre: 'MÉDICO DE EJEMPLO 02' },
    { id: 3, nombre: 'MÉDICO DE EJEMPLO 03' },
  ]);

  readonly turnos = signal([
    { id: 1, nombre: 'MAÑANA' },
    { id: 2, nombre: 'TARDE' },
    { id: 3, nombre: 'NOCHE' },
  ]);

  // ESTADOS

  readonly consultando = signal(false);
  readonly pacientes = signal<PacienteCitado[]>([]);

  // COLUMNAS DE LA TABLA

  readonly columnas: TableColumn<PacienteCitado>[] = [
    {
      key: 'estado',
      label: 'ESTADO',
      align: 'center',
      statusCircle: {
        clases: (_, row) => row.estado,
        size: 'sm',
      },
    },
    {
      key: 'hora',
      label: 'HORA',
      align: 'center',
    },
    {
      key: 'numero_registro',
      label: 'N° REGISTRO',
      align: 'center',
    },
    {
      key: 'tipo',
      label: 'TIPO',
      align: 'center',
    },
    {
      key: 'historia_clinica',
      label: 'HIST. CLIN.',
      align: 'center',
      cssClass: 'text-nowrap',
      headerCssClass: 'text-nowrap',
    },
    {
      key: 'apellidos_nombres',
      label: 'APELLIDOS Y NOMBRES',
      align: 'start',
      cssClass: 'text-nowrap',
      headerCssClass: 'text-nowrap',
    },
    {
      key: 'situacion',
      label: 'SITUACIÓN',
      align: 'center',
      badge: {
        texto: (_, row) => row.situacion,
        clases: (_, row) => this.colorSituacion(row.situacion),
        size: 'sm',
        width: '7rem',
      },
    },
    {
      key: 'pago',
      label: 'PAGO',
      align: 'center',
      badge: {
        texto: (_, row) => row.pago,
        clases: (_, row) => this.colorPago(row.pago),
        size: 'sm',
        width: '7rem',
      },
    },
    {
      key: 'acreditado',
      label: 'ACREDITADO',
      align: 'center',
    },
    {
      key: 'asistio',
      label: 'ASISTIÓ',
      align: 'center',
      badge: {
        texto: (_, row) => row.asistio ?? '',
        clases: 'fuchsia',
        size: 'sm',
        width: '6rem',
      },
    },
    {
      key: 'llamada',
      label: 'LLAMADA',
      align: 'center',
      badge: {
        texto: (_, row) => row.llamada ?? '',
        clases: 'info',
        size: 'sm',
        width: '6rem',
      },
    },
    {
      key: 'acciones',
      label: 'ACCIONES',
      align: 'center',
    },
  ];

  // DATOS FICTICIOS

  private readonly pacientesMock: PacienteCitado[] = [
    {
      id: 1,
      estado: 'danger',
      hora: '09:00',
      numero_registro: '20260000436480',
      tipo: 'N',
      historia_clinica: '605618G',
      apellidos_nombres: 'PACIENTE DE EJEMPLO 01',
      situacion: 'Reservada',
      pago: 'Pendiente',
      puede_acreditar: false,
      asistio: null,
      llamada: null,
      mostrar_acciones: false,
    },
    {
      id: 2,
      estado: 'success',
      hora: '08:40',
      numero_registro: '20260000436300',
      tipo: 'N',
      historia_clinica: '601385A',
      apellidos_nombres: 'PACIENTE DE EJEMPLO 02',
      situacion: 'Atendida',
      pago: 'Coberturado',
      puede_acreditar: true,
      asistio: '08:34',
      llamada: '09:34',
      mostrar_acciones: true,
    },
    {
      id: 3,
      estado: 'success',
      hora: '09:20',
      numero_registro: '20260000436388',
      tipo: 'N',
      historia_clinica: '115028ZO',
      apellidos_nombres: 'PACIENTE DE EJEMPLO 03',
      situacion: 'Atendida',
      pago: 'Coberturado',
      puede_acreditar: false,
      asistio: '08:38',
      llamada: null,
      mostrar_acciones: true,
    },
    {
      id: 4,
      estado: 'success',
      hora: '09:40',
      numero_registro: '20260000436648',
      tipo: 'N',
      historia_clinica: '607650D',
      apellidos_nombres: 'PACIENTE DE EJEMPLO 04',
      situacion: 'Atendida',
      pago: 'Pagado',
      puede_acreditar: true,
      asistio: '07:51',
      llamada: '09:42',
      mostrar_acciones: true,
    },
    {
      id: 5,
      estado: 'success',
      hora: '10:00',
      numero_registro: '20260000436918',
      tipo: 'N',
      historia_clinica: '607953C',
      apellidos_nombres: 'PACIENTE DE EJEMPLO 05',
      situacion: 'Atendida',
      pago: 'Pagado',
      puede_acreditar: true,
      asistio: '09:56',
      llamada: '10:05',
      mostrar_acciones: true,
    },
    {
      id: 6,
      estado: 'success',
      hora: '10:20',
      numero_registro: '20260000436680',
      tipo: 'N',
      historia_clinica: '608936E',
      apellidos_nombres: 'PACIENTE DE EJEMPLO 06',
      situacion: 'Atendida',
      pago: 'Pagado',
      puede_acreditar: true,
      asistio: '10:18',
      llamada: '10:25',
      mostrar_acciones: true,
    },
    {
      id: 7,
      estado: 'success',
      hora: '10:40',
      numero_registro: '20260000436893',
      tipo: 'N',
      historia_clinica: '605673A',
      apellidos_nombres: 'PACIENTE DE EJEMPLO 07',
      situacion: 'Atendida',
      pago: 'Coberturado',
      puede_acreditar: true,
      asistio: '10:33',
      llamada: '10:36',
      mostrar_acciones: true,
    },
    {
      id: 8,
      estado: 'success',
      hora: '11:00',
      numero_registro: '20260000436704',
      tipo: 'N',
      historia_clinica: '609757C',
      apellidos_nombres: 'PACIENTE DE EJEMPLO 08',
      situacion: 'Atendida',
      pago: 'Pagado',
      puede_acreditar: true,
      asistio: '09:28',
      llamada: '10:30',
      mostrar_acciones: true,
    },
  ];

  // COLORES DE SITUACIÓN

  private colorSituacion(situacion: string): string {

    switch (situacion.toLowerCase()) {

      case 'reservada':
        return 'warning';

      case 'atendida':
        return 'success';

      case 'faltó':
        return 'danger';

      default:
        return 'secondary';
    }

  }

  // COLORES DE PAGO

  private colorPago(pago: string): string {

    switch (pago.toLowerCase()) {

      case 'pendiente':
        return 'danger';

      case 'coberturado':
        return 'warning';

      case 'pagado':
        return 'success';

      default:
        return 'secondary';
    }

  }

  // CONSULTAR PACIENTES

  consultar(): void {

    if (this.filtrosForm.invalid) {
      this.filtrosForm.markAllAsTouched();
      return;
    }

    const filtros = this.filtrosForm.getRawValue();

    console.log('Filtros de consulta:', filtros);

    // Pendiente: integración con el servicio real.

    this.pacientes.set([...this.pacientesMock]);

  }

  // CERRAR CONSULTORIO

  async cerrarConsultorio(): Promise<void> {

    const confirmado = await this.alerta().open({
      tipo: 'confirm',
      diseno: 'centrado',
      variante: 'estandar',
      encabezado: 'SIGHO · CONFIRMACIÓN DEL SISTEMA',
      titulo: 'Cerrar consultorio',
      mensaje: '¿Está seguro de que desea cerrar el consultorio? Los pacientes que no fueron atendidos pasarán a la situación Faltó.',
      imagen: 'emblema_de_preguntas_medicas',
      texto_confirmar: 'Sí, cerrar',
      texto_cancelar: 'Cancelar',
      color_confirmar: 'danger',
      color_cancelar: 'primary',
      variante_confirmar: 'solid',
      variante_cancelar: 'outline',
      mostrar_cancelar: true,
      cerrar_fuera: false,
    });

    if (!confirmado) {
      return;
    }

    // Actualización temporal de los pacientes.
    // Posteriormente se reemplazará por el servicio real.

    this.pacientes.update(items =>
      items.map(item =>
        item.situacion.toLowerCase() !== 'atendida'
          ? { ...item, situacion: 'Faltó' }
          : item
      )
    );

    await this.alerta().open({
      tipo: 'success',
      diseno: 'centrado',
      variante: 'estandar',
      encabezado: 'SIGHO · OPERACIÓN EXITOSA',
      imagen:'icono_de_aceptacion',
      titulo: 'Consultorio cerrado',
      mensaje: 'El consultorio se cerró correctamente.',
      duracion: 2000,
      mostrar_confirmar: false,
      mostrar_cancelar: false,
      mostrar_progreso: true,
      cerrar_fuera: false,
      cerrar_escape: false,
    });

  }

  // ACREDITAR PACIENTE

  acreditar(paciente: PacienteCitado): void {

    console.log('Acreditar paciente:', paciente);

  }

  // SELECCIONAR ACCIÓN DEL DESPLEGABLE

  seleccionarAccion(
    accion: DropdownAction,
    paciente: PacienteCitado
  ): void {

    switch (accion.id) {

      case 'hce':
        this.abrirHce(paciente);
        break;

      case 'llamar':
        this.registrarLlamada(paciente);
        break;

      default:
        console.log('Acción seleccionada:', accion.id);
        console.log('Paciente seleccionado:', paciente);
        break;

    }

  }

  // HISTORIA CLÍNICA ELECTRÓNICA

  private abrirHce(paciente: PacienteCitado): void {

    void this.router.navigate(['../atencion-medica'],{relativeTo: this.route });

  }

  // REGISTRAR LLAMADA

  private registrarLlamada(paciente: PacienteCitado): void {

    const hora = this.obtenerHoraActual();
    this.pacientes.update(items =>items.map(item => item.id === paciente.id ? { ...item, llamada: hora }: item ));

  }

  // OBTENER HORA ACTUAL

  private obtenerHoraActual(): string {

    return new Date().toLocaleTimeString('es-PE', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'America/Lima',
    });

  }

}
