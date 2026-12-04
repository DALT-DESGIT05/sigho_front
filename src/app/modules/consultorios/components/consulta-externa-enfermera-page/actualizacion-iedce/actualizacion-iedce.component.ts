import { ChangeDetectionStrategy,Component,computed, inject,input,signal,viewChild,} from '@angular/core';
import { FormBuilder,ReactiveFormsModule, Validators,} from '@angular/forms';
import { ModalComponent } from '../../../../../components/modal/modal.component';
import { SelectComponent } from '../../../../../components/select/select.component';
import { ButtonComponent } from '../../../../../components/button/button.component';
import { TableComponent } from '../../../../../components/table/table.component';
import { TableColumn,TableRowAction, TableActionEvent, PaletteColor,} from '../../../../../interfaces/util.interface';
import { ImageLazyComponent } from '../../../../../components/image-lazy/image-lazy.component';
import { NuevoDiagnostico, NuevoDiagnosticoComponent } from './nuevo-diagnostico/nuevo-diagnostico.component';
import { AlertDialogComponent } from '../../../../../components/alert-dialog/alert-dialog.component';
import { BadgeComponent } from '../../../../../components/badge/badge.component';

interface PacienteIedce {
  historia_clinica: string;
  apellidos_nombres: string;
  situacion: string;
}

interface DiagnosticoIedce {
  id: number;
  cie10: string;
  descripcion: string;
  observacion: string;
  condicion: string;
}

@Component({
  selector: 'app-actualizacion-iedce',
  standalone: true,
  imports:[
            ReactiveFormsModule,ImageLazyComponent,NuevoDiagnosticoComponent,AlertDialogComponent,
            ModalComponent,BadgeComponent,
            SelectComponent,
            ButtonComponent,
            TableComponent,
          ],
  templateUrl: './actualizacion-iedce.component.html',
  styleUrl: './actualizacion-iedce.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActualizacionIedceComponent {

  private readonly fb = inject(FormBuilder);
  readonly paciente = signal<PacienteIedce | null>(null);
  readonly formulario = this.fb.group({situacion: this.fb.control<string | null>( null, Validators.required),});
  readonly modal = viewChild.required(ModalComponent);
  private readonly nuevoDiagnostico = viewChild.required(NuevoDiagnosticoComponent);
  private readonly alerta =viewChild.required(AlertDialogComponent);
  readonly soloLectura = input(false);
  readonly tituloModal = computed(() =>this.soloLectura() ? 'Historia del paciente': 'Actualización IEDCE');


  // DATOS TEMPORALES

  readonly situaciones = signal([
    { id: 'Reservada', nombre: 'RESERVADA' },
    { id: 'Atendida', nombre: 'ATENDIDA' },
    { id: 'Faltó', nombre: 'FALTÓ' },
  ]);

  readonly diagnosticos = signal<DiagnosticoIedce[]>([]);
  readonly totalDiagnosticos = computed(() => this.diagnosticos().length);
  readonly guardando = signal(false);

  // COLUMNAS

  readonly columnas: TableColumn<DiagnosticoIedce>[] = [
    {
      key: 'cie10',
      label: 'CIE-10',
      align: 'center',
      cssClass: 'text-nowrap',
    },
    {
      key: 'descripcion',
      label: 'DESCRIPCIÓN',
      align: 'start',
    },
    {
      key: 'observacion',
      label: 'OBSERVACIÓN',
      align: 'start',
    },
    {
      key: 'condicion',
      label: 'CONDICIÓN DE DX',
      align: 'center',
      headerCssClass: 'text-nowrap',
      badge: {
        texto: (_, row) => row.condicion,
        clases: 'warning',
        size: 'sm',
        width: '7rem',
      },
    },
  ];

  // ACCIONES DE LA TABLA

  readonly acciones = computed<TableRowAction<DiagnosticoIedce>[]>(() => {

    if (this.soloLectura()) {
      return [];
    }

    return [
      {
        id: 'eliminar',
        icon: 'fa-solid fa-trash-can',
        title: 'Eliminar diagnóstico',
        color: 'danger',
        variant: 'outline',
        iconOnly: true,
      }
    ];

  });

  // APERTURA DEL MODAL

  abrir(paciente: PacienteIedce): void {

    this.paciente.set(paciente);
    this.formulario.reset({situacion: paciente.situacion, });

    // Temporal: posteriormente se cargarán
    // los diagnósticos reales del paciente.

    this.diagnosticos.set([
      {
        id: 1,
        cie10: 'M22.4',
        descripcion: 'CONDROMALACIA DE LA RÓTULA',
        observacion: '',
        condicion: 'DEFINITIVO',
      },
    ]);

    this.modal().open();
  }

  // AGREGAR DIAGNÓSTICO

  agregar(): void {

    console.log('Abriendo modal Nuevo diagnóstico');

    this.nuevoDiagnostico().abrir();

  }

  // ACCIONES DEL DIAGNÓSTICO

  async seleccionarAccion(evento: TableActionEvent<DiagnosticoIedce>): Promise<void> {

    if (evento.action !== 'eliminar') {
      return;
    }

    const diagnostico = evento.row;
    const confirmado = await this.alerta().open({

      tipo: 'confirm',
      diseno: 'centrado',
      variante: 'estandar',
      encabezado: 'SIGHO · CONFIRMACIÓN DEL SISTEMA',
      titulo: 'Eliminar diagnóstico',
      mensaje: `¿Está seguro de eliminar el diagnóstico ${diagnostico.cie10} - ${diagnostico.descripcion}?`,
      imagen: 'icono_de_no_aceptacion',
      texto_confirmar: 'Sí, eliminar',
      texto_cancelar: 'Cancelar',
      color_confirmar: 'danger',
      color_cancelar: 'primary',
      mostrar_cancelar: true,
      cerrar_fuera: false,

    });

    if (!confirmado) {
      return;
    }

    // ELIMINAR DIAGNÓSTICO

    this.diagnosticos.update(items =>
      items.filter(item => item.id !== diagnostico.id)
    );

    // ALERTA DE ÉXITO

    await this.alerta().open({

      tipo: 'success',
      diseno: 'centrado',
      variante: 'estandar',
      encabezado: 'SIGHO · OPERACIÓN EXITOSA',
      imagen: 'icono_de_aceptacion',
      titulo: 'Registro eliminado',
      mensaje: 'El diagnóstico ha sido eliminado correctamente.',
      texto_confirmar: 'Aceptar',
      color_confirmar: 'primary',
      mostrar_cancelar: false,
      cerrar_fuera: false,

    });

  }

  // GUARDAR

  async guardar(): Promise<void> {

    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    if (this.guardando()) {
      return;
    }

    this.guardando.set(true);

    try {

      // TEMPORAL: PENDIENTE DE INTEGRACIÓN CON BACKEND

      console.log('Actualización IEDCE:', {
        paciente: this.paciente(),
        ...this.formulario.getRawValue(),
        diagnosticos: this.diagnosticos(),
      });

      // ALERTA DE ÉXITO - SIMULACIÓN

      await this.alerta().open({

        tipo: 'success',
        diseno: 'centrado',
        variante: 'estandar',
        encabezado: 'SIGHO · OPERACIÓN EXITOSA',
        imagen: 'icono_de_aceptacion',
        titulo: 'Actualización exitosa',
        mensaje: 'La información IEDCE del paciente se ha actualizado correctamente.',
        texto_confirmar: 'Aceptar',
        color_confirmar: 'primary',
        mostrar_cancelar: false,
        cerrar_fuera: false,

      });

      this.cerrar();

    } finally {

      this.guardando.set(false);

    }

  }
  // CERRAR

  cerrar(): void {
    this.modal().close();
  }

  registrarDiagnostico(diagnostico: NuevoDiagnostico): void {

    this.diagnosticos.update(items => [...items,

      {
        id: Math.max(0, ...items.map(item => item.id)) + 1, ...diagnostico,
      },

    ]);

  }

  colorSituacion(situacion: string): PaletteColor {

    switch (situacion.trim().toUpperCase()) {

      case 'RESERVADA':
        return 'warning';

      case 'ATENDIDA':
        return 'success';

      case 'FALTÓ':
      case 'ANULADA':
        return 'danger';

      default:
        return 'secondary';

    }

  }


}
