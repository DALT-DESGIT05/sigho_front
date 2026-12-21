import { ChangeDetectionStrategy,Component,computed,effect,output} from '@angular/core';
import { FormArray, FormControl,FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { FieldsetComponent } from '../../../../../../../components/fieldset/fieldset.component';
import { TableComponent } from '../../../../../../../components/table/table.component';
import { ButtonComponent } from '../../../../../../../components/button/button.component';
import { TableColumn,TableRowAction,TableActionEvent} from '../../../../../../../interfaces/util.interface';

@Component({
  selector: 'app-diagnosticos',
  standalone: true,
  imports:[
            ReactiveFormsModule,
            FieldsetComponent,
            TableComponent,
            ButtonComponent
          ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './diagnosticos.component.html',
  styleUrl: './diagnosticos.component.scss'
})
export class DiagnosticosComponent {

  // ==========================================
  // EVENTOS
  // ==========================================

  readonly cantidadChange = output<number>();

  // ==========================================
  // FORMULARIO REACTIVO
  // ==========================================

  readonly formulario = new FormGroup({

    diagnosticos: new FormArray([
      this.crearGrupoDiagnostico(
        1,
        'J06.9',
        'Infección aguda de las vías respiratorias superiores',
        '',
        'Presuntivo',
        'Principal'
      ),
      this.crearGrupoDiagnostico(
        2,
        'R51',
        'Cefalea',
        '',
        'Definitivo',
        'Secundario'
      )
    ])

  });

  // ==========================================
  // ACCESO AL FORMARRAY
  // ==========================================

  get diagnosticosArray() {
    return this.formulario.controls.diagnosticos;
  }

  // ==========================================
  // DATOS REACTIVOS PARA LA TABLA
  // ==========================================

  private readonly cambiosFormulario = toSignal(
    this.formulario.valueChanges,
    {
      initialValue: this.formulario.getRawValue()
    }
  );

  readonly diagnosticos = computed(() => {

    this.cambiosFormulario();

    return this.diagnosticosArray.getRawValue();

  });

  readonly cantidad = computed(() => this.diagnosticos().length);

  constructor() {

    effect(() => {
      this.cantidadChange.emit(this.cantidad());
    });

  }

  // ==========================================
  // COLUMNAS
  // ==========================================

  readonly columnas: TableColumn<object>[] = [

    {
      key: 'cie10',
      label: 'CIE-10',
      align: 'center',
      headerCssClass: 'text-nowrap',
      cssClass: 'fw-semibold text-nowrap'
    },

    {
      key: 'descripcion',
      label: 'DESCRIPCIÓN',
      align: 'left',
      headerCssClass: 'text-nowrap'
    },

    {
      key: 'observacion',
      label: 'OBSERVACIÓN',
      align: 'left',
      headerCssClass: 'text-nowrap',
      formatter: value => String(value || '—')
    },

    {
      key: 'tipo',
      label: 'TIPO DE DX',
      align: 'center',
      headerCssClass: 'text-nowrap',
      cssClass: 'text-nowrap',
      badge: {
        size: 'sm',
        clases: value => {
          switch (value) {
            case 'Presuntivo':
              return 'warning';
            case 'Definitivo':
              return 'success';
            case 'Repetitivo':
              return 'info';
            default:
              return 'secondary';
          }
        }
      }
    },

    {
      key: 'clasificacion',
      label: 'CLASIFICACIÓN DE DX',
      align: 'center',
      headerCssClass: 'text-nowrap',
      cssClass: 'text-nowrap',
      badge: {
        size: 'sm',
        clases: value =>
          value === 'Principal'
            ? 'primary'
            : 'secondary'
      }
    }

  ];

  // ==========================================
  // ACCIONES DE LA TABLA
  // ==========================================

  readonly acciones: TableRowAction<object>[] = [
    {
      id: 'eliminar',
      action: 'delete',
      color: 'danger',
      variant: 'outline',
      iconOnly: true,
      title: 'Eliminar diagnóstico'
    }
  ];

  // ==========================================
  // CREACIÓN DE GRUPO REACTIVO
  // ==========================================

  private crearGrupoDiagnostico(
    id: number,
    cie10: string,
    descripcion: string,
    observacion: string,
    tipo: string,
    clasificacion: string
  ) {

    return new FormGroup({

      id: new FormControl(id, {
        nonNullable: true
      }),

      cie10: new FormControl(cie10, {
        nonNullable: true,
        validators: [Validators.required]
      }),

      descripcion: new FormControl(descripcion, {
        nonNullable: true,
        validators: [Validators.required]
      }),

      observacion: new FormControl(observacion, {
        nonNullable: true
      }),

      tipo: new FormControl(tipo, {
        nonNullable: true,
        validators: [Validators.required]
      }),

      clasificacion: new FormControl(clasificacion, {
        nonNullable: true,
        validators: [Validators.required]
      })

    });

  }

  // ==========================================
  // ACCIONES
  // ==========================================

  agregarDiagnostico(): void {

    // PENDIENTE: MODAL DE REGISTRO
    console.log('Agregar diagnóstico');

  }

  seleccionarAccion(evento: TableActionEvent<object>): void {

    if (evento.action === 'eliminar') {

      // PENDIENTE: CONFIRMACIÓN DE ELIMINACIÓN
      console.log('Eliminar diagnóstico:', evento.row);

    }

  }

}
