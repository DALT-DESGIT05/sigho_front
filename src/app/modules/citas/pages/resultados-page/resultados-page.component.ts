import { Component, computed, signal } from '@angular/core';
import { TabsComponent, TabItem } from '../../../../components/tabs/tabs.component';
import { CardPersonaComponent } from '../../../../components/card-persona/card-persona.component';
import { LabelComponent } from '../../../../components/label/label.component';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { CardGeneralComponent } from '../../../../components/card-general/card-general.component';
import { InputDateComponent } from '../../../../components/input-date/input-date.component';
import { SelectComponent, SelectOption } from '../../../../components/select/select.component';
import { ButtonComponent } from '../../../../components/button/button.component';
import { TableComponent } from '../../../../components/table/table.component';
import {TableColumn,TableRowAction, TableActionEvent} from '../../../../interfaces/util.interface';

@Component({
  selector: 'app-resultados-page',
  standalone: true,
  imports:[
            TabsComponent,CardPersonaComponent,LabelComponent,ReactiveFormsModule, CardGeneralComponent,InputDateComponent,SelectComponent,
            ButtonComponent,TableComponent
          ],
  templateUrl: './resultados-page.component.html',
  styleUrl: './resultados-page.component.scss',
})
export class ResultadosPage {

  readonly filtroFechaDesde = new FormControl('', {nonNullable: true});
  readonly filtroFechaHasta = new FormControl('', {nonNullable: true});
  readonly filtroProcedencia = new FormControl<string | number | null>('');
  readonly filtroTipo = new FormControl<string | number | null>('');
  readonly filtroEstado = new FormControl<string | number | null>('');
  readonly filtrosAplicados = signal({ fecha_desde: '',fecha_hasta: '',procedencia: '', tipo: '', estado: '' });
  readonly errorFechas = signal('');

  // ==========================================
  // AFILIADOS - DATOS FICTICIOS
  // ==========================================

  readonly afiliados = signal([
    {
      id: 1,
      nombre: 'PÉREZ GARCÍA Juan Carlos',
      dni: '00000001',
      parentesco: 'TITULAR',
      edad: 45,
      discapacidad: false,
      fotoUrl: ''
    },
    {
      id: 2,
      nombre: 'FLORES TORRES María',
      dni: '00000002',
      parentesco: 'ESPOSA',
      edad: 42,
      discapacidad: false,
      fotoUrl: ''
    },
    {
      id: 3,
      nombre: 'PÉREZ FLORES Andrea',
      dni: '00000003',
      parentesco: 'HIJO',
      edad: 12,
      discapacidad: false,
      fotoUrl: ''
    },
    {
      id: 4,
      nombre: 'PÉREZ FLORES Carlos',
      dni: '00000004',
      parentesco: 'HIJO',
      edad: 23,
      discapacidad: true,
      fotoUrl: ''
    },
    {
      id: 5,
      nombre: 'PÉREZ FLORES Luis',
      dni: '00000005',
      parentesco: 'HIJO',
      edad: 25,
      discapacidad: false,
      fotoUrl: ''
    }
  ]);

  // ==========================================
  // AFILIADOS AUTORIZADOS
  // ==========================================

  readonly afiliadosAutorizados = computed(() =>this.afiliados().filter(afiliado =>afiliado.parentesco === 'TITULAR' || (afiliado.parentesco === 'HIJO' &&(afiliado.edad < 18 || afiliado.discapacidad))));
  readonly mostrarTabAfiliado = computed(() =>this.afiliadosAutorizados().length > 1);

  // ==========================================
  // SELECCIÓN DE AFILIADO
  // ==========================================

  readonly afiliadoSeleccionadoId = signal<number | null>(null);

  readonly afiliadoSeleccionado = computed(() => {
    const afiliados = this.afiliadosAutorizados();

    if (afiliados.length === 1) {
      return afiliados[0];
    }

    return afiliados.find(
      afiliado => afiliado.id === this.afiliadoSeleccionadoId()
    ) ?? null;
  });

  // ==========================================
  // CONTROL DE PESTAÑAS
  // ==========================================

  readonly tabSeleccionado = signal('afiliado');
  readonly tabs = computed<TabItem[]>(() => {

    if (!this.mostrarTabAfiliado()) {
      return [ {id: 'resultados',label: 'RESULTADOS' }];
    }

    return [
      {id: 'afiliado', label: 'AFILIADO'},
      {id: 'resultados', label: 'RESULTADOS',disabled: !this.afiliadoSeleccionado()}];
  });

  readonly tabActivo = computed(() => {
    if (!this.mostrarTabAfiliado()) {
      return 'resultados';
    }

    if (!this.afiliadoSeleccionado()) {
      return 'afiliado';
    }

    return this.tabSeleccionado();
  });

  readonly tabsCompletados = computed(() =>this.mostrarTabAfiliado() && this.afiliadoSeleccionado() ? ['afiliado'] : []);

  // ==========================================
  // EVENTOS
  // ==========================================

  seleccionarAfiliado(id: number): void {

    const autorizado = this.afiliadosAutorizados().some(
      afiliado => afiliado.id === id
    );

    if (!autorizado) {
      return;
    }

    this.limpiarFiltros();
    this.afiliadoSeleccionadoId.set(id);
    this.tabSeleccionado.set('resultados');
  }

  seleccionarTab(id: string): void {

    const tab = this.tabs().find(item => item.id === id && !item.disabled );

    if (tab) {
      this.tabSeleccionado.set(id);
    }
  }

  // ==========================================
  // OPCIONES DE FILTROS
  // ==========================================

  readonly procedencias: SelectOption[] = [
    { value: 1, label: 'Ambulatorio' },
    { value: 2, label: 'Traumatología' },
    { value: 3, label: 'Imagenología' },
    { value: 4, label: 'Oncología' }
  ];

  readonly tipos = signal<SelectOption[]>([
    { value: 'imagenes', label: 'Imágenes' },
    { value: 'laboratorio', label: 'Laboratorio' },
    { value: 'procedimiento', label: 'Procedimiento' }
  ]);

  readonly estados: SelectOption[] = [
    { value: 1, label: 'Pendiente' },
    { value: 2, label: 'Procesado' },
    { value: 3, label: 'Informado' }
  ];

  // ==========================================
  // CONSULTAR ÓRDENES AUXILIARES
  // ==========================================

  consultar(): void {

    if (!this.afiliadoSeleccionado()) {
      return;
    }

    const desde = this.filtroFechaDesde.value;
    const hasta = this.filtroFechaHasta.value;

    this.errorFechas.set('');

    if (desde && hasta && desde > hasta) {
      this.errorFechas.set('La fecha desde no puede ser mayor a la fecha hasta.' );
      return;
    }

    this.filtrosAplicados.set({
      fecha_desde: desde,
      fecha_hasta: hasta,
      procedencia: String(this.filtroProcedencia.value ?? ''),
      tipo: String(this.filtroTipo.value ?? ''),
      estado: String(this.filtroEstado.value ?? '')
    });
  }

  // ==========================================
  // ÓRDENES AUXILIARES - DATOS FICTICIOS
  // ==========================================

  readonly ordenes = signal([
    {
      id: 1,
      afiliado_id: 1,
      fecha_orden: '2026-11-17',
      medico: 'Dra. MENDOZA Claudia',
      procedencia_id: 1,
      procedencia: 'Ambulatorio',
      codigo_tipo: '2',
      tipo: 'Laboratorio',
      descripcion: 'Exámenes de laboratorio - varios',
      fecha_atencion: '2026-11-18',
      estado_id: 2,
      estado: 'Procesado'
    },
    {
      id: 2,
      afiliado_id: 1,
      fecha_orden: '2026-11-06',
      medico: 'Sin médico',
      procedencia_id: 1,
      procedencia: 'Ambulatorio',
      codigo_tipo: '2',
      tipo: 'Laboratorio',
      descripcion: 'Exámenes de laboratorio - varios',
      fecha_atencion: '2026-11-13',
      estado_id: 2,
      estado: 'Procesado'
    },
    {
      id: 3,
      afiliado_id: 1,
      fecha_orden: '2026-08-13',
      medico: 'Dr. VERA Rene',
      procedencia_id: 2,
      procedencia: 'Traumatología',
      codigo_tipo: '5',
      tipo: 'Resonancia',
      descripcion: 'Resonancia magnética de rodilla',
      fecha_atencion: null,
      estado_id: 1,
      estado: 'Pendiente'
    },
    {
      id: 4,
      afiliado_id: 1,
      fecha_orden: '2026-08-13',
      medico: 'Dr. VERA Rene',
      procedencia_id: 2,
      procedencia: 'Traumatología',
      codigo_tipo: '3',
      tipo: 'Radiografía',
      descripcion: 'Examen radiológico de rodilla',
      fecha_atencion: null,
      estado_id: 1,
      estado: 'Pendiente'
    },
    {
      id: 5,
      afiliado_id: 1,
      fecha_orden: '2026-08-10',
      medico: 'Dr. MESIA Miguel',
      procedencia_id: 3,
      procedencia: 'Imagenología',
      codigo_tipo: '6',
      tipo: 'Ecografía',
      descripcion: 'Ecografía abdominal completa',
      fecha_atencion: '2026-08-10',
      estado_id: 3,
      estado: 'Informado'
    },
    {
      id: 6,
      afiliado_id: 3,
      fecha_orden: '2026-11-20',
      medico: 'Dra. GARCÍA Ana',
      procedencia_id: 1,
      procedencia: 'Ambulatorio',
      codigo_tipo: '2',
      tipo: 'Laboratorio',
      descripcion: 'Hemograma completo',
      fecha_atencion: '2026-11-21',
      estado_id: 2,
      estado: 'Procesado'
    },
    {
      id: 7,
      afiliado_id: 4,
      fecha_orden: '2026-11-15',
      medico: 'Dr. TORRES Luis',
      procedencia_id: 1,
      procedencia: 'Ambulatorio',
      codigo_tipo: '3',
      tipo: 'Radiografía',
      descripcion: 'Radiografía de tórax',
      fecha_atencion: null,
      estado_id: 1,
      estado: 'Pendiente'
    }
  ]);

  private formatearFecha(value: unknown): string {

    if (!value) {
      return '-';
    }

    const [anio, mes, dia] = String(value).split('-');

    return `${dia}/${mes}/${anio}`;
  }

  colorEstado(estado: string): string {

    switch (estado) {
      case 'Procesado':
        return 'success';

      case 'Informado':
        return 'success';

      case 'Pendiente':
        return 'warning';

      default:
        return 'secondary';
    }
  }

  // ==========================================
  // COLUMNAS DEL LISTADO
  // ==========================================

  readonly columnasOrdenes: TableColumn<ReturnType<typeof this.ordenes>[number]>[] = [
    {
      key: 'fecha_orden',
      label: 'FECHA DE ORDEN',
      align: 'center',
      formatter: value => this.formatearFecha(value)
    },
    {
      key: 'medico',
      label: 'MÉDICO',
      align: 'start'
    },
    {
      key: 'procedencia',
      label: 'PROCEDENCIA',
      align: 'center'
    },
    {
      key: 'tipo',
      label: 'TIPO',
      align: 'start',
      typeIndicatorOrdenesMedicas: {
        texto: value => String(value),
        codigoTipo: (_, row) => row.codigo_tipo,
        size: 'sm'
      }
    },
    {
      key: 'descripcion',
      label: 'DESCRIPCIÓN',
      align: 'start'
    },
    {
      key: 'fecha_atencion',
      label: 'FECHA DE ATENCIÓN',
      align: 'center',
      formatter: value => this.formatearFecha(value)
    },
    {
      key: 'estado',
      label: 'ESTADO',
      align: 'center',
      badge: {
        clases: value => this.colorEstado(String(value)),
        size: 'sm',
        width: '110px'
      }
    }
  ];

  // ==========================================
  // ACCIONES DEL LISTADO
  // ==========================================

  readonly accionesOrdenes: TableRowAction< ReturnType<typeof this.ordenes>[number] >[] = [
    {
      id: 'ver_resultado',
      icon: 'fa-solid fa-eye',
      title: 'Ver resultado',
      color: 'success',
      variant: 'outline',
      iconOnly: true,
      visible: row =>
        row.estado === 'Procesado' ||
        row.estado === 'Informado'
    },
    {
      id: 'ver_orden',
      icon: 'fa-solid fa-file-pdf',
      title: 'Ver orden médica',
      color: 'danger',
      variant: 'outline',
      iconOnly: true,
      visible: row => row.estado === 'Pendiente'
    }
  ];

  onAccionOrden(evento: TableActionEvent<ReturnType<typeof this.ordenes>[number] > ): void {

    switch (evento.action) {

      case 'ver_resultado':
        console.log('Ver resultado:', evento.row);
        break;

      case 'ver_orden':
        console.log('Ver orden médica:', evento.row);
        break;
    }
  }

  readonly ordenesFiltradas = computed(() => {

    const afiliado = this.afiliadoSeleccionado();
    const filtros = this.filtrosAplicados();

    if (!afiliado) {
      return [];
    }

    return this.ordenes().filter(orden =>

      orden.afiliado_id === afiliado.id &&

      (!filtros.fecha_desde ||orden.fecha_orden >= filtros.fecha_desde ) &&
      (!filtros.fecha_hasta ||orden.fecha_orden <= filtros.fecha_hasta ) &&
      (!filtros.procedencia || String(orden.procedencia_id) === filtros.procedencia) &&
      this.coincideTipo(orden.codigo_tipo, filtros.tipo) &&
      ( !filtros.estado || String(orden.estado_id) === filtros.estado)

    );
  });



  private limpiarFiltros(): void {

    this.filtroFechaDesde.reset('');
    this.filtroFechaHasta.reset('');
    this.filtroProcedencia.reset('');
    this.filtroTipo.reset('');
    this.filtroEstado.reset('');
    this.errorFechas.set('');
    this.filtrosAplicados.set({fecha_desde: '',fecha_hasta: '',procedencia: '', tipo: '',estado: ''});
  }

  private coincideTipo(codigoTipo: string | number, filtro: string): boolean {

    const codigo = String(codigoTipo);

    switch (filtro) {
      case '':
        return true;

      case 'imagenes':
        return ['3', '4', '5', '6', '7'].includes(codigo);

      case 'laboratorio':
        return codigo === '2';

      case 'procedimiento':
        return codigo === '1';

      default:
        return false;
    }
  }


}
