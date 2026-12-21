import { ChangeDetectionStrategy,Component,computed,effect, output} from '@angular/core';
import { FormArray,FormControl,FormGroup,ReactiveFormsModule,Validators} from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { FieldsetComponent } from '../../../../../../../components/fieldset/fieldset.component';
import { TableComponent } from '../../../../../../../components/table/table.component';
import { ButtonComponent } from '../../../../../../../components/button/button.component';
import { TableColumn,TableRowAction,TableActionEvent} from '../../../../../../../interfaces/util.interface';

@Component({
  selector: 'app-procedimientos',
  standalone: true,
  imports:[
            ReactiveFormsModule,
            FieldsetComponent,
            TableComponent,
            ButtonComponent
          ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './procedimientos.component.html',
  styleUrl: './procedimientos.component.scss'
})
export class ProcedimientosComponent {

  // ==========================================
  // EVENTOS
  // ==========================================

  readonly cantidadChange = output<number>();

  // ==========================================
  // FORMULARIO REACTIVO
  // ==========================================

  readonly formulario = new FormGroup({

    procedimientos: new FormArray([

      this.crearGrupoProcedimiento(
        1,
        '94640',
        'Nebulización',
        'Según indicación médica',
        'Terapéutico'
      ),

      this.crearGrupoProcedimiento(
        2,
        '93000',
        'Electrocardiograma',
        '',
        'Diagnóstico'
      )

    ])

  });

  // ==========================================
  // ACCESO AL FORMARRAY
  // ==========================================

  get procedimientosArray() {
    return this.formulario.controls.procedimientos;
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

  readonly procedimientos = computed(() => {

    this.cambiosFormulario();

    return this.procedimientosArray.getRawValue();

  });

  readonly cantidad = computed(() => this.procedimientos().length);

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
      key: 'codigo',
      label: 'CÓDIGO',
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
      key: 'observaciones',
      label: 'OBSERVACIONES',
      align: 'left',
      headerCssClass: 'text-nowrap',
      formatter: value => String(value || '—')
    },

    {
      key: 'tipo',
      label: 'TIPO',
      align: 'center',
      headerCssClass: 'text-nowrap',
      cssClass: 'text-nowrap'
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
      title: 'Eliminar procedimiento'
    }

  ];

  // ==========================================
  // CREACIÓN DEL GRUPO REACTIVO
  // ==========================================

  private crearGrupoProcedimiento(id: number,codigo: string,descripcion: string,observaciones: string,tipo: string) {

  return new FormGroup({

    id: new FormControl(id, {nonNullable: true }),
    codigo: new FormControl(codigo, {nonNullable: true,validators: [Validators.required]}),
    descripcion: new FormControl(descripcion, {nonNullable: true,validators: [Validators.required] }),
    observaciones: new FormControl(observaciones, {nonNullable: true}),
    tipo: new FormControl(tipo, { nonNullable: true,validators: [Validators.required]})

  });

}

  // ==========================================
  // ACCIONES
  // ==========================================

  agregarProcedimiento(): void {

    // PENDIENTE: MODAL DE REGISTRO
    console.log('Agregar procedimiento');

  }

  seleccionarAccion(evento: TableActionEvent<object>): void {

    if (evento.action === 'eliminar') {

      // PENDIENTE: CONFIRMACIÓN DE ELIMINACIÓN
      console.log('Eliminar procedimiento:', evento.row);

    }

  }

}
