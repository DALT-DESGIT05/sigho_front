import { Component, computed, signal, viewChild } from '@angular/core';
import {TabsComponent,TabItem} from '../../../../components/tabs/tabs.component';
import { CardPersonaComponent} from '../../../../components/card-persona/card-persona.component';
import { CardGeneralComponent } from '../../../../components/card-general/card-general.component';
import { LabelComponent } from '../../../../components/label/label.component';
import { AutoCompleteComponent } from '../../../../components/auto-complete/auto-complete.component';
import { SelectComponent } from '../../../../components/select/select.component';
import { TableComponent } from '../../../../components/table/table.component';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { of } from 'rxjs';
import { TableColumn, TableIconLinkClick } from '../../../../interfaces/util.interface';
import { ImagenPipe } from '../../../../pipes/imagen.pipe';
import { ModalIndicacionesRecetasPageComponent } from '../../components/recetas-citas-page/modal-indicaciones-recetas-page/modal-indicaciones-recetas-page.component';


@Component({
  selector: 'app-recetas-citas-page',
  standalone: true,
  imports:[
            TabsComponent, CardPersonaComponent,  CardGeneralComponent, LabelComponent, AutoCompleteComponent,SelectComponent,TableComponent,ReactiveFormsModule,
            ImagenPipe,ModalIndicacionesRecetasPageComponent
          ],
  templateUrl: './recetas-citas-page.component.html',
  styleUrl: './recetas-citas-page.component.scss',
})
export class RecetasCitasPage {

  readonly tabsCompletados = computed<string[]>(() =>this.mostrarTabAfiliado() && this.afiliadoSeleccionado()? ['afiliado']: []);
  readonly filtroMedico = new FormControl<number | null>(null);
  readonly filtroConsultorio = new FormControl<number | null>(null);
  readonly filtroActividad = new FormControl<number | null>(null);
  private readonly medicoSeleccionado = toSignal( this.filtroMedico.valueChanges,{ initialValue: null });
  private readonly consultorioSeleccionado = toSignal(this.filtroConsultorio.valueChanges, { initialValue: null } );
  private readonly actividadSeleccionada = toSignal( this.filtroActividad.valueChanges, { initialValue: null } );
  private readonly modalIndicaciones =viewChild.required(ModalIndicacionesRecetasPageComponent);

  // ==========================================
  // AUTOCOMPLETE DE MÉDICOS
  // ==========================================

  readonly buscarMedicos = (termino: string) => {const busqueda = this.normalizarTexto(termino);

    return of(
      this.medicos().filter(medico =>this.normalizarTexto(medico.nombre).includes(busqueda))
    );
  };

  private normalizarTexto(texto: string): string {
    return texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  // ==========================================
  // FILTRADO DE RECETAS
  // ==========================================

  readonly recetasFiltradas = computed(() => {
    const afiliado = this.afiliadoSeleccionado();
    const medico = this.medicoSeleccionado();
    const consultorio = this.consultorioSeleccionado();
    const actividad = this.actividadSeleccionada();

    if (!afiliado) {
      return [];
    }

    return this.recetas().filter(receta =>
      receta.afiliado_id === afiliado.id &&
      (medico === null || receta.medico_id === Number(medico)) &&
      (consultorio === null || receta.consultorio_id === Number(consultorio)) &&
      (actividad === null || receta.actividad_id === Number(actividad))
    );
  });

  // ==========================================
  // COLUMNAS DE RECETAS
  // ==========================================

  readonly columnasRecetas: TableColumn<ReturnType<typeof this.recetas>[number] >[] = [
    {key: 'fecha', label: 'FECHA',align: 'center' },
    {key: 'especialidad',label: 'ESPECIALIDAD',align: 'center'},
    {key: 'medico',label: 'MÉDICO', align: 'center' },
    {key: 'actividad',label: 'ACTIVIDAD MÉDICA',align: 'center'},
    { key: 'indicaciones', label: 'INDICACIONES',align: 'center'},
    {key: 'recetas',label: 'RECETAS',align: 'center',
      iconLink: {
        texto: '',
        icon: 'fa-solid fa-file-pdf',
        color: 'danger',
        size: 'lg',
        animation: 'scale',
        title: 'Ver receta médica',
        ariaLabel: 'Ver receta médica',
        disabled: value => !value
      }
    }
  ];

  // ==========================================
  // ACCIONES DE RECETAS
  // ==========================================

  onIconLinkClick(evento: TableIconLinkClick<ReturnType<typeof this.recetas>[number] >): void {

    evento.event.preventDefault();

    switch (evento.column.key) {
      case 'indicaciones':
        console.log('Ver indicaciones:', evento.row);
        break;

      case 'recetas':
        console.log('Ver receta PDF:', evento.row);
        break;
    }
  }

  // DATOS FICTICIOS
  readonly afiliados = signal([
    {
      id: 1,
      nombre: 'PÉREZ GARCÍA Juan Carlos',
      documento: '00000001',
      parentesco: 'TITULAR',
      edad: 45,
      discapacidad: false
    },
    {
      id: 2,
      nombre: 'FLORES TORRES María Elena',
      documento: '00000002',
      parentesco: 'ESPOSA',
      edad: 42,
      discapacidad: false
    },
    {
      id: 3,
      nombre: 'PÉREZ FLORES Andrea',
      documento: '00000003',
      parentesco: 'HIJO',
      edad: 12,
      discapacidad: false
    },
    {
      id: 4,
      nombre: 'PÉREZ FLORES Carlos',
      documento: '00000004',
      parentesco: 'HIJO',
      edad: 23,
      discapacidad: true
    },
    {
      id: 5,
      nombre: 'PÉREZ FLORES Luis',
      documento: '00000005',
      parentesco: 'HIJO',
      edad: 25,
      discapacidad: false
    }
  ]);

  // AFILIADOS AUTORIZADOS
  readonly afiliadosAutorizados = computed(() =>
    this.afiliados().filter(afiliado =>
      afiliado.parentesco === 'TITULAR' ||(afiliado.parentesco === 'HIJO' && ( afiliado.edad < 18 || afiliado.discapacidad) )
    )
  );

  // DETERMINAR SI MOSTRAR LA PESTAÑA AFILIADO
  readonly mostrarTabAfiliado = computed(() =>
    this.afiliadosAutorizados().length > 1
  );

  // AFILIADO SELECCIONADO
  private readonly afiliadoSeleccionadoId =
    signal<number | null>(null);

  readonly afiliadoSeleccionado = computed(() => {
    const afiliados = this.afiliadosAutorizados();

    if (afiliados.length === 1) {
      return afiliados[0];
    }

    return afiliados.find(
      afiliado => afiliado.id === this.afiliadoSeleccionadoId()) ?? null;
  });

  // PESTAÑA ACTIVA
  private readonly tabSeleccionado =
    signal<'afiliado' | 'recetas'>('afiliado');

  readonly tabActivo = computed(() => {
    if (!this.mostrarTabAfiliado()) {
      return 'recetas';
    }

    if (!this.afiliadoSeleccionado()) {
      return 'afiliado';
    }

    return this.tabSeleccionado();
  });

  // PESTAÑAS CONDICIONALES
  readonly tabs = computed<TabItem[]>(() => {
    if (!this.mostrarTabAfiliado()) {
      return [ {id: 'recetas', label: 'RECETAS' }];
    }

    return [
      {id: 'afiliado', label: 'AFILIADO' },
      {id: 'recetas',label: 'RECETAS', disabled: !this.afiliadoSeleccionado()}
    ];
  });

  seleccionarTab(tabId: string): void {
    if (tabId === 'afiliado' && this.mostrarTabAfiliado()) {
      this.tabSeleccionado.set('afiliado');
    }

    if (tabId === 'recetas' && this.afiliadoSeleccionado()) {
      this.tabSeleccionado.set('recetas');
    }
  }

  seleccionarAfiliado(id: number): void {
    const autorizado = this.afiliadosAutorizados().some(afiliado => afiliado.id === id );

    if (!autorizado) {
      return;
    }

    this.limpiarFiltros();
    this.afiliadoSeleccionadoId.set(id);
    this.tabSeleccionado.set('recetas');
  }

  // ==========================================
  // RECETAS MÉDICAS - DATOS FICTICIOS
  // ==========================================

  readonly recetas = signal([
    {
      id: 1,
      afiliado_id: 1,
      fecha: '26/11/2026',
      especialidad: 'TRAUMATOLOGÍA',
      medico_id: 1,
      medico: 'Dr. VERA ALARCÓN Rene',
      consultorio_id: 1,
      actividad_id: 1,
      actividad: 'AMBULATORIO',
      indicaciones: true,
      recetas: true
    },
    {
      id: 2,
      afiliado_id: 1,
      fecha: '20/11/2026',
      especialidad: 'CARDIOLOGÍA',
      medico_id: 2,
      medico: 'Dr. RAMÍREZ TORRES Luis',
      consultorio_id: 2,
      actividad_id: 1,
      actividad: 'AMBULATORIO',
      indicaciones: true,
      recetas: true
    },
    {
      id: 3,
      afiliado_id: 3,
      fecha: '24/11/2026',
      especialidad: 'PEDIATRÍA',
      medico_id: 3,
      medico: 'Dra. GARCÍA FLORES Ana',
      consultorio_id: 3,
      actividad_id: 1,
      actividad: 'AMBULATORIO',
      indicaciones: true,
      recetas: true
    },
    {
      id: 4,
      afiliado_id: 4,
      fecha: '18/11/2026',
      especialidad: 'TRAUMATOLOGÍA',
      medico_id: 1,
      medico: 'Dr. VERA ALARCÓN Rene',
      consultorio_id: 1,
      actividad_id: 2,
      actividad: 'TELECONSULTA',
      indicaciones: true,
      recetas: true
    }
  ]);

  // ==========================================
  // OPCIONES DE FILTROS
  // ==========================================

  readonly medicos = signal([
    { id: 1, nombre: 'Dr. VERA ALARCÓN Rene' },
    { id: 2, nombre: 'Dr. RAMÍREZ TORRES Luis' },
    { id: 3, nombre: 'Dra. GARCÍA FLORES Ana' }
  ]);

  readonly consultorios = [
    { value: 1, label: 'TRAUMATOLOGÍA' },
    { value: 2, label: 'CARDIOLOGÍA' },
    { value: 3, label: 'PEDIATRÍA' }
  ];

  readonly actividades = [
    { value: 1, label: 'AMBULATORIO' },
    { value: 2, label: 'TELECONSULTA' }
  ];

  private limpiarFiltros(): void {
    this.filtroMedico.reset();
    this.filtroConsultorio.reset();
    this.filtroActividad.reset();
  }

  verIndicaciones(receta: ReturnType<typeof this.recetas>[number]): void {

    if (!receta.indicaciones) {
      return;
    }

    this.modalIndicaciones().abrir(receta.id);
  }
}
