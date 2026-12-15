import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ButtonComponent } from '../../../../../../components/button/button.component';
import { AutoCompleteComponent } from '../../../../../../components/auto-complete/auto-complete.component';
import { InputDateComponent } from '../../../../../../components/input-date/input-date.component';
import { InputTextComponent } from '../../../../../../components/input-text/input-text.component';
import { ModalComponent } from '../../../../../../components/modal/modal.component';
import {
  SelectComponent,
  SelectOption,
} from '../../../../../../components/select/select.component';
import { TextAreaComponent } from '../../../../../../components/text-area/text-area.component';
import { PrioridadOrdenMedica } from '../../../../../../interfaces/emergencia/interconsulta.interface';
import { NutricionCatalogItem, NutricionCatalogos, NutricionDistribucionRequest } from '../../../../../../interfaces/emergencia/nutricion.interface';
import { NutricionService } from '../../../../../../services/emergencia/nutricion.service';
import { of } from 'rxjs';

type RestriccionNutricion = NutricionCatalogItem & { id_restriccion: number };
type SuplementoNutricion = NutricionCatalogItem & { id_suplemento: number };

@Component({
  selector: 'app-tab-nutricion',
  standalone: true,
  imports: [
    CommonModule,
    AutoCompleteComponent,
    ButtonComponent,
    InputDateComponent,
    InputTextComponent,
    ModalComponent,
    SelectComponent,
    TextAreaComponent,
  ],
  templateUrl: './tab-nutricion.component.html',
  styleUrls: ['../medical-tabs.component.scss', './tab-nutricion.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabNutricionComponent {
  readonly modal = viewChild<ModalComponent>('modal');
  readonly habilitado = input(true);
  readonly atencion_id = input.required<number>();
  readonly prioridades_orden = input<readonly PrioridadOrdenMedica[]>([]);
  private readonly nutricionService = inject(NutricionService);
  readonly catalogos = signal<NutricionCatalogos | null>(null);
  readonly orden = signal<unknown>(null);
  readonly guardando = signal(false);

  readonly tipo_dieta = signal<number | null>(null);
  readonly consistencia = signal<number | null>(null);
  readonly via_administracion = signal<number | null>(null);
  readonly textura = signal<number | null>(null);
  readonly caloria_indicada = signal('');
  readonly prioridad_id = signal<number | null>(null);
  readonly tipo_orden_id = signal<number | null>(null);
  readonly proteinas = signal('');
  readonly carbohidratos = signal('');
  readonly grasas = signal('');
  readonly volumen = signal('');
  readonly distribucion = signal<number | null>(null);
  readonly restricciones_seleccionadas = signal<number[]>([]);
  readonly suplementos_seleccionados = signal<number[]>([]);
  readonly restriccion_reciente = signal<number | null>(null);
  readonly suplemento_reciente = signal<number | null>(null);
  readonly distribuciones_detalle = signal<NutricionDistribucionRequest[]>([]);
  readonly observaciones_restriccion = signal<Record<number, string>>({});
  readonly detalle_suplementos = signal<Record<number, {
    id_via_adm: number | null;
    dosis_decimal: string;
    fecha_inicio: string;
    fecha_fin: string;
    indicaciones: string;
  }>>({});
  readonly indicaciones = signal('');

  readonly tipos_dieta = signal<SelectOption[]>([]);

  readonly consistencias = signal<SelectOption[]>([]);

  readonly vias_administracion = signal<SelectOption[]>([]);

  readonly texturas = signal<SelectOption[]>([]);

  readonly distribuciones = signal<SelectOption[]>([]);

  readonly restricciones_disponibles = computed(() =>
    (this.catalogos()?.restricciones ?? [])
      .filter((item) => !this.restricciones_seleccionadas().includes(item.id_restriccion)),
  );

  readonly suplementos_disponibles = computed(() =>
    (this.catalogos()?.suplementos ?? [])
      .filter((item) => !this.suplementos_seleccionados().includes(item.id_suplemento)),
  );

  readonly buscar_restricciones = (term: string) => {
    const busqueda = this.normalizar_busqueda(term);
    return of(this.restricciones_disponibles().filter((item) =>
      this.normalizar_busqueda(`${item.codigo} ${item.nombre}`).includes(busqueda),
    ));
  };

  readonly buscar_suplementos = (term: string) => {
    const busqueda = this.normalizar_busqueda(term);
    return of(this.suplementos_disponibles().filter((item) =>
      this.normalizar_busqueda(`${item.codigo} ${item.nombre}`).includes(busqueda),
    ));
  };

  private readonly cargarDatos = effect(() => {
    const atencion_id = this.atencion_id();
    this.nutricionService.obtener_catalogos().subscribe(({ data }) => {
      this.catalogos.set(data);
      this.tipos_dieta.set(data.tipos_dieta.map((item) => ({ value: item.id_tip_dieta, label: item.nombre })));
      this.consistencias.set(data.consistencias.map((item) => ({ value: item.id_consistencia, label: item.nombre })));
      this.texturas.set(data.textos_alimento.map((item) => ({ value: item.id_text_alim, label: item.nombre })));
      this.distribuciones.set(data.distribuciones_comida.map((item) => ({ value: item.id_dist_comida, label: item.nombre })));
      this.vias_administracion.set(data.vias_administracion.map((item) => ({ value: item.id_via_adm, label: item.nombre })));
      this.tipo_dieta.set(data.tipos_dieta[0]?.id_tip_dieta ?? null);
      this.consistencia.set(data.consistencias[0]?.id_consistencia ?? null);
      this.textura.set(data.textos_alimento[0]?.id_text_alim ?? null);
      this.distribucion.set(data.distribuciones_comida[0]?.id_dist_comida ?? null);
      this.via_administracion.set(data.vias_administracion[0]?.id_via_adm ?? null);
    });
    this.nutricionService.obtener(atencion_id).subscribe({ next: ({ data }) => this.orden.set(data), error: () => this.orden.set(null) });
  });

  abrir_modal(): void {
    this.modal()?.open();
  }

  cerrar_modal(): void {
    this.modal()?.close();
  }

  actualizar_valor(campo: 'tipo_dieta' | 'consistencia' | 'via_administracion' | 'textura' | 'distribucion', value: unknown): void {
    this[campo].set(value === null || value === undefined ? null : Number(value));
  }

  actualizar_caloria(value: unknown): void {
    this.caloria_indicada.set(value === null || value === undefined ? '' : String(value));
  }

  alternar_restriccion(id_restriccion: number): void {
    this.restricciones_seleccionadas.update((actuales) => actuales.includes(id_restriccion)
      ? actuales.filter((id) => id !== id_restriccion)
      : [...actuales, id_restriccion]);
  }

  agregar_restriccion(item: RestriccionNutricion): void {
    const id = item.id_restriccion;
    if (!this.restricciones_seleccionadas().includes(id)) {
      this.restricciones_seleccionadas.update((actuales) => [...actuales, id]);
      this.resaltar_detalle('restriccion', id);
    }
  }

  alternar_suplemento(id_suplemento: number): void {
    this.suplementos_seleccionados.update((actuales) => actuales.includes(id_suplemento)
      ? actuales.filter((id) => id !== id_suplemento)
      : [...actuales, id_suplemento]);
    if (!this.detalle_suplementos()[id_suplemento]) {
      this.detalle_suplementos.update((actual) => ({
        ...actual,
        [id_suplemento]: {
          id_via_adm: this.via_administracion(),
          dosis_decimal: '', fecha_inicio: '', fecha_fin: '', indicaciones: '',
        },
      }));
    }
  }

  agregar_suplemento(item: SuplementoNutricion): void {
    const id = item.id_suplemento;
    if (!this.suplementos_seleccionados().includes(id)) {
      this.alternar_suplemento(id);
      this.resaltar_detalle('suplemento', id);
    }
  }

  private resaltar_detalle(tipo: 'restriccion' | 'suplemento', id: number): void {
    const reciente = tipo === 'restriccion' ? this.restriccion_reciente : this.suplemento_reciente;
    reciente.set(id);
    requestAnimationFrame(() => {
      document.getElementById(`${tipo}-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    window.setTimeout(() => reciente.set(null), 1800);
  }

  private normalizar_busqueda(value: string): string {
    return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  agregar_distribucion(): void {
    const momento = this.catalogos()?.momentos_comida.find((item) =>
      !this.distribuciones_detalle().some((detalle) => detalle.id_momento === item.id_momento));
    if (!momento) return;
    this.distribuciones_detalle.update((items) => [...items, {
      id_momento: momento.id_momento, hora_programada: null,
      porcentaje_caloria: null, observacion: null,
    }]);
  }

  eliminar_distribucion(indice: number): void {
    this.distribuciones_detalle.update((items) => items.filter((_, posicion) => posicion !== indice));
  }

  actualizar_distribucion(indice: number, campo: keyof NutricionDistribucionRequest, valor: unknown): void {
    this.distribuciones_detalle.update((items) => items.map((item, posicion) => posicion !== indice ? item : {
      ...item,
      [campo]: campo === 'id_momento' ? Number(valor) : campo === 'porcentaje_caloria'
        ? (valor === '' || valor === null || valor === undefined ? null : Number(valor))
        : (valor === '' || valor === null || valor === undefined ? null : String(valor)),
    }));
  }

  actualizar_observacion_restriccion(id: number, valor: unknown): void {
    this.observaciones_restriccion.update((actual) => ({ ...actual, [id]: valor == null ? '' : String(valor) }));
  }

  actualizar_suplemento(id: number, campo: 'id_via_adm' | 'dosis_decimal' | 'fecha_inicio' | 'fecha_fin' | 'indicaciones', valor: unknown): void {
    const actual = this.detalle_suplementos()[id];
    if (!actual) return;
    this.detalle_suplementos.update((detalles) => ({
      ...detalles,
      [id]: { ...actual, [campo]: campo === 'id_via_adm' ? (valor == null ? null : Number(valor)) : (valor == null ? '' : String(valor)) },
    }));
  }

  actualizar_indicaciones(value: string | number | null | undefined): void {
    this.indicaciones.set(value === null || value === undefined ? '' : String(value));
  }

  nombre_restriccion(id: number): string {
    return this.catalogos()?.restricciones.find((item) => item.id_restriccion === id)?.nombre ?? '';
  }

  nombre_suplemento(id: number): string {
    return this.catalogos()?.suplementos.find((item) => item.id_suplemento === id)?.nombre ?? '';
  }

  guardar_orden(): void {
    const prioridad_id = this.prioridad_id();
    const catalogos = this.catalogos();
    const tipo_orden_id = this.tipo_orden_id();
    if (!prioridad_id || !tipo_orden_id || !catalogos || !this.tipo_dieta() || !this.consistencia() || !this.distribucion() || !this.via_administracion()) return;
    this.guardando.set(true);
    this.nutricionService.guardar({
      atencion_id: this.atencion_id(), prioridad_id,
      id_tipo_ord_nut: tipo_orden_id,
      id_tip_dieta: this.tipo_dieta()!, id_consistencia: this.consistencia()!,
      id_text_alim: this.textura(), id_dist_comida: this.distribucion()!, id_via_adm: this.via_administracion()!,
      calorias_kcal_dia: this.caloria_indicada().trim() === '' ? null : Number(this.caloria_indicada()),
      proteinas_g_dia: this.proteinas().trim() === '' ? null : Number(this.proteinas()),
      carbohidratos_g_dia: this.carbohidratos().trim() === '' ? null : Number(this.carbohidratos()),
      grasas_g_dia: this.grasas().trim() === '' ? null : Number(this.grasas()),
      volumen_ml_dia: this.volumen().trim() === '' ? null : Number(this.volumen()),
      distribuciones: this.distribuciones_detalle(),
      restricciones: this.restricciones_seleccionadas().map((id_restriccion) => ({
        id_restriccion, observacion: this.observaciones_restriccion()[id_restriccion]?.trim() || null,
      })),
      suplementos: this.suplementos_seleccionados().map((id_suplemento) => ({
        id_suplemento,
        id_via_adm: this.detalle_suplementos()[id_suplemento]?.id_via_adm ?? this.via_administracion()!,
        dosis_decimal: this.detalle_suplementos()[id_suplemento]?.dosis_decimal
          ? Number(this.detalle_suplementos()[id_suplemento].dosis_decimal) : null,
        fecha_inicio: this.detalle_suplementos()[id_suplemento]?.fecha_inicio || null,
        fecha_fin: this.detalle_suplementos()[id_suplemento]?.fecha_fin || null,
        indicaciones: this.detalle_suplementos()[id_suplemento]?.indicaciones.trim() || null,
      })),
    }).subscribe({ next: ({ data }) => { this.orden.set(data); this.cerrar_modal(); }, complete: () => this.guardando.set(false), error: () => this.guardando.set(false) });
  }
}
