import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { ImagenService } from '../../../../../services/imagenologia/imagen.service';
import { DocumentoVisorService } from '../../../../../services/documento-visor.service';
import { UtilService } from '../../../../../services/util.service';

import { ButtonComponent } from '../../../../../components/button/button.component';
import { BadgeComponent } from '../../../../../components/badge/badge.component';
import { AlertDialogComponent } from '../../../../../components/alert-dialog/alert-dialog.component';
import { CheckToggleComponent } from '../../../../../components/check-toggle/check-toggle.component';
import { ModalComponent } from '../../../../../components/modal/modal.component';
import { FormularioRecetaMedicamentoComponent } from './formulario-receta-medicamento/formulario-receta-medicamento.component';
import { HistorialRecetasModalComponent } from './historial-recetas-modal/historial-recetas-modal.component';
import {
  TabDiagnosticosComponent,
  DiagnosticoItemPayload,
} from './tab-diagnosticos/tab-diagnosticos.component';
import { TabProcedimientosComponent } from './tab-procedimientos/tab-procedimientos.component';
import {
  TabApoyoImagenComponent,
  GuardarApoyoImagenPayload,
} from './tab-apoyo-imagen/tab-apoyo-imagen.component';
import {
  TabLaboratorioComponent,
  GuardarLaboratorioPayload,
} from './tab-laboratorio/tab-laboratorio.component';
import {
  TabProcedEnfComponent,
  GuardarProcedEnfPayload,
} from './tab-proced-enf/tab-proced-enf.component';
import {
  TabInterconsultaComponent,
  GuardarInterconsultaPayload,
} from './tab-interconsulta/tab-interconsulta.component';
import {
  TabHospitalizacionComponent,
  GuardarHospitalizacionPayload,
} from './tab-hospitalizacion/tab-hospitalizacion.component';
import { TabEnfermedadV2Component, EnfermedadActualV2Payload } from './tab-enfermedad-v2/tab-enfermedad-v2.component';
import { TabEvaluacionComponent } from './tab-evaluacion/tab-evaluacion.component';
import { TabRecetaComponent } from './tab-receta/tab-receta.component';

import { Farmacia, RecetaMedica } from '../../../../../interfaces/farmacia/medicamento.interface';
import {
  MotivoHospitalizacion,
  OrdenHospitalizacion,
  ServicioDestinoHospitalizacion,
  TipoDietaHospitalizacion,
  TipoEstanciaHospitalizacion,
} from '../../../../../interfaces/hospitalizacion/hospitalizacion.interface';
import {
  OrdenImagen,
  ServicioImagen,
} from '../../../../../interfaces/imagenologia/imagen.interface';
import {
  OrdenHistorialLaboratorio,
  OrdenLaboratorio,
  ServicioLaboratorio,
} from '../../../../../interfaces/laboratorio/laboratorio.interface';
import {
  AreaInterconsulta,
  DetalleAtencionResponse,
  Diagnostico,
  DiagnosticoCatalogo,
  EspecialidadInterconsulta,
  EstadoExamenRegional,
  EvaluacionMedicaData,
  ExamenRegional,
  FuncionBiologica,
  OrdenInterconsulta,
  OrdenProcedEnf,
  PersonalInterconsulta,
  PrioridadOrdenMedica,
  ServicioProcedEnf,
  TipoDiagnostico,
} from '../../../../../interfaces/emergencia/triaje.interface';

@Component({
  selector: 'app-medical-tabs',
  standalone: true,
  imports: [
    CommonModule,
    ButtonComponent,
    BadgeComponent,
    AlertDialogComponent,
    ModalComponent,
    TabDiagnosticosComponent,
    TabProcedimientosComponent,
    TabApoyoImagenComponent,
    TabLaboratorioComponent,
    TabProcedEnfComponent,
    TabInterconsultaComponent,
    TabHospitalizacionComponent,
    TabEnfermedadV2Component,
    TabEvaluacionComponent,
    TabRecetaComponent,
  ],
  templateUrl: './medical-tabs.component.html',
  styleUrl: './medical-tabs.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MedicalTabsComponent {
  private readonly imagenService = inject(ImagenService);
  private readonly documentoVisor = inject(DocumentoVisorService);
  private readonly utilService = inject(UtilService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly tab_laboratorio_ordenes = viewChild<TabLaboratorioComponent>('tabLaboratorioOrdenes');
  private readonly tab_diagnosticos_modal = viewChild<TabDiagnosticosComponent>('tabDiagnosticosModal');
   private readonly modal_imagenes = viewChild<ModalComponent>('modalImagenes');
   private readonly modal_detalle_imagen = viewChild<ModalComponent>('modalDetalleImagen');
  private readonly alertaDialog = viewChild.required<AlertDialogComponent>('alertaDialog');
  private readonly orden_impresion_interconsulta = viewChild<ElementRef<HTMLElement>>(
    'orden_impresion_interconsulta',
  );
  private readonly orden_impresion_hospitalizacion = viewChild<ElementRef<HTMLElement>>(
    'orden_impresion_hospitalizacion',
  );
  readonly abrirModalDiagnostico = () => {
    this.tab_diagnosticos_modal()?.abrir_modal();
  };

  readonly detalle = input.required<DetalleAtencionResponse>();
  readonly formulario = input.required<EvaluacionMedicaData>();
  readonly evaluacion_registrada = input(false);
  readonly funciones_biologicas = input<readonly FuncionBiologica[]>([]);
  readonly cargando_funciones_biologicas = input(false);
  readonly examenes_regionales = input<readonly ExamenRegional[]>([]);
  readonly estados_examen_regional = input<readonly EstadoExamenRegional[]>([]);
  readonly cargando_examenes_regionales = input(false);
  readonly diagnosticos = input<readonly Diagnostico[]>([]);
  readonly tipos_diagnostico = input<readonly TipoDiagnostico[]>([]);
  readonly clasificaciones_diagnostico = input<readonly TipoDiagnostico[]>([]);
  readonly resultados_diagnostico = input<readonly DiagnosticoCatalogo[]>([]);
  readonly buscando_diagnostico = input(false);
  readonly cargando_diagnosticos = input(false);
  readonly guardando_diagnostico = input(false);
  readonly ordenes_imagen = input<readonly OrdenImagen[]>([]);
  readonly prioridades_orden = input<readonly PrioridadOrdenMedica[]>([]);
  readonly resultados_servicio_imagen = input<readonly ServicioImagen[]>([]);
  readonly cargando_apoyos_diagnosticos = input(false);
  readonly buscando_servicio_imagen = input(false);
  readonly guardando_apoyo_diagnostico = input(false);
  readonly ordenes_laboratorio = input<readonly OrdenLaboratorio[]>([]);
  readonly catalogo_laboratorio = input<readonly ServicioLaboratorio[]>([]);
  readonly cargando_laboratorio = input(false);
  readonly guardando_laboratorio = input(false);
  readonly historial_laboratorio = input<readonly OrdenHistorialLaboratorio[]>([]);
  readonly cargando_historial_laboratorio = input(false);
  readonly ordenes_proced_enf = input<readonly OrdenProcedEnf[]>([]);
  readonly catalogo_proced_enf = input<readonly ServicioProcedEnf[]>([]);
  readonly cargando_proced_enf = input(false);
  readonly guardando_proced_enf = input(false);
  readonly ordenes_hospitalizacion = input<readonly OrdenHospitalizacion[]>([]);
  readonly motivos_hospitalizacion = input<readonly MotivoHospitalizacion[]>([]);
  readonly tipos_estancia_hospitalizacion = input<readonly TipoEstanciaHospitalizacion[]>([]);
  readonly servicios_destino_hospitalizacion = input<readonly ServicioDestinoHospitalizacion[]>([]);
  readonly tipos_dieta_hospitalizacion = input<readonly TipoDietaHospitalizacion[]>([]);
  readonly cargando_hospitalizacion = input(false);
  readonly guardando_hospitalizacion = input(false);
  readonly ordenes_interconsulta = input<readonly OrdenInterconsulta[]>([]);
  readonly areas_interconsulta = input<readonly AreaInterconsulta[]>([]);
  readonly especialidades_interconsulta = input<readonly EspecialidadInterconsulta[]>([]);
  readonly personal_interconsulta = input<readonly PersonalInterconsulta[]>([]);
  readonly cargando_interconsultas = input(false);
  readonly guardando_interconsulta = input(false);
  readonly pestana_activa = model('enfermedad');
  readonly guardando = input(false);
  readonly cargando = input(false);

  readonly validacion_evaluacion_solicitada = signal(false);
  readonly validacion_enfermedad_solicitada = signal(false);
  readonly campoActualizado = output<{ campo: keyof EvaluacionMedicaData; event: Event }>();
  readonly guardar = output<Event>();
  readonly guardarEnfermedad = output<Event>();
  readonly guardarEvaluacion = output<Event>();
  readonly tipoRegionalActualizado = output<1 | 2>();
  readonly buscarDiagnostico = output<string>();
  readonly guardarDiagnostico = output<DiagnosticoItemPayload[]>();
  readonly actualizarDiagnostico = output<{
    diagnostico_id: number;
    cie10_id: number;
    tipo_id: number;
    clasificacion_id: number | null;
    observacion: string;
    situ_dx?: 'PERSISTE' | 'RESUELTO' | 'DESCARTADO' | 'MODIFICADO';
    cie10_mod_id?: number | null;
  }>();
  readonly eliminarDiagnostico = output<number>();
  readonly buscarServicioImagen = output<string>();
  readonly guardarApoyoImagen = output<GuardarApoyoImagenPayload>();
  readonly guardarApoyoImagenMultiple = output<GuardarApoyoImagenPayload[]>();
  readonly eliminarApoyoImagen = output<number>();
  readonly guardarLaboratorio = output<GuardarLaboratorioPayload>();
  readonly eliminarLaboratorio = output<number>();
  readonly cargarHistorialLaboratorio = output<void>();
  readonly guardarProcedEnf = output<{
    prioridad_id: number;
    servicios: Array<{ codigo: string; indicaciones?: string | null }>;
  }>();
  readonly eliminarProcedEnf = output<number>();
  readonly guardarHospitalizacion = output<GuardarHospitalizacionPayload>();
  readonly emitirHospitalizacion = output<void>();
  readonly eliminarHospitalizacion = output<number>();
  readonly eliminarInterconsulta = output<number>();
  readonly guardarInterconsulta = output<{
    prioridad_id: number;
    diagnostico_id: number;
    especialidad_id: number;
    area_id: number;
    programacion_personal_id: number;
    que_solicita: string;
    observaciones: string;
  }>();

  seleccionar_estado(
    funcion: FuncionBiologica,
    estado: 'CONSER' | 'AUMEN' | 'DISMIN',
    event: Event,
  ): void {
    const seleccionado = (event.target as HTMLInputElement).checked;

    if (!seleccionado) {
      if (funcion.estado_codigo === estado) {
        funcion.estado_codigo = null;
        funcion.estado_id = null;
        funcion.estado_nombre = null;
      }
      return;
    }

    funcion.estado_codigo = estado;
    funcion.estado_id = null;
    funcion.estado_nombre = null;
  }

  alternar_todos_funcion(estado: 'CONSER' | 'AUMEN' | 'DISMIN'): void {
    const todosMarcados = this.funciones_biologicas().every(
      (funcion) => funcion.estado_codigo === estado,
    );

    for (const funcion of this.funciones_biologicas()) {
      if (!todosMarcados) {
        funcion.estado_codigo = estado;
        funcion.estado_id = null;
        funcion.estado_nombre = null;
      } else if (funcion.estado_codigo === estado) {
        funcion.estado_codigo = null;
        funcion.estado_id = null;
        funcion.estado_nombre = null;
      }
    }
  }

  actualizar_observacion(funcion: FuncionBiologica, event: Event): void {
    funcion.observacion = (event.target as HTMLInputElement).value;
  }

  seleccionar_tipo_regional(tipo: 1 | 2): void {
    this.tipoRegionalActualizado.emit(tipo);
  }

  seleccionar_estado_regional(
    examen: ExamenRegional,
    tipo: 'CONSERVADO' | 'PATOLOGICO' | 'NO_EVALUADO',
    event: Event,
  ): void {
    const seleccionado = (event.target as HTMLInputElement).checked;

    if (!seleccionado) {
      if (examen.estado_tipo === tipo) {
        examen.estado_id = null;
        examen.estado_codigo = null;
        examen.estado_nombre = null;
        examen.estado_tipo = null;
      }
      return;
    }

    const estado = this.estados_examen_regional().find((item) => item.estado_tipo === tipo);
    examen.estado_id = estado?.estado_id ?? null;
    examen.estado_codigo = estado?.estado_codigo ?? null;
    examen.estado_nombre = estado?.estado_nombre ?? null;
    examen.estado_tipo = tipo;

    if (tipo === 'CONSERVADO') {
      examen.observacion = null;
    }
  }

  actualizar_observacion_regional(examen: ExamenRegional, event: Event): void {
    examen.observacion = (event.target as HTMLInputElement).value;
  }

  alternar_todos_regional(tipo: 'CONSERVADO' | 'PATOLOGICO' | 'NO_EVALUADO'): void {
    const todosMarcados = this.examenes_regionales().every((examen) => examen.estado_tipo === tipo);

    const estado = this.estados_examen_regional().find((item) => item.estado_tipo === tipo);

    for (const examen of this.examenes_regionales()) {
      if (!todosMarcados) {
        examen.estado_id = estado?.estado_id ?? null;
        examen.estado_codigo = estado?.estado_codigo ?? null;
        examen.estado_nombre = estado?.estado_nombre ?? null;
        examen.estado_tipo = tipo;
        if (tipo === 'CONSERVADO') {
          examen.observacion = null;
        }
      } else if (examen.estado_tipo === tipo) {
        examen.estado_id = null;
        examen.estado_codigo = null;
        examen.estado_nombre = null;
        examen.estado_tipo = null;
      }
    }
  }

  campo_evaluacion_invalido(_campo: keyof EvaluacionMedicaData): boolean {
    return false;
  }

  clasificacion_regional_invalida(examen: ExamenRegional): boolean {
    return examen.estado_tipo === null || examen.estado_tipo === undefined;
  }

  observacion_regional_invalida(examen: ExamenRegional): boolean {
    return examen.estado_tipo === 'PATOLOGICO' && !examen.observacion?.trim();
  }

  texto_observacion_regional(examen: ExamenRegional): string {
    return examen.estado_tipo === 'NO_EVALUADO'
      ? 'No aplica observación'
      : 'Observación';
  }

  solicitar_guardado_enfermedad(event: Event): void {
    event.preventDefault();
    this.guardarEnfermedad.emit(event);
  }

  readonly funcionesBiologicasV2Iniciales = computed(() => {
    const lista = this.funciones_biologicas();
    if (lista.length === 0) return undefined;
    return lista.map((f) => ({
      id: String(f.funcion_id),
      nombre: f.nombre,
      estado:
        f.estado_codigo === 'AUMEN'
          ? ('AUMENTADO' as const)
          : f.estado_codigo === 'DISMIN'
            ? ('DISMINUIDO' as const)
            : ('CONSERVADO' as const),
      observacion: f.observacion ?? '',
    }));
  });

  solicitar_guardado_enfermedad_v2(payload: EnfermedadActualV2Payload): void {
    const tiempo = payload.tiempo_enfermedad_valor
      ? `${payload.tiempo_enfermedad_valor} ${payload.tiempo_enfermedad_unidad}`.trim()
      : '';
    const anamnesisPartes = [
      payload.sintomas_principales.length > 0
        ? `Síntomas: ${payload.sintomas_principales.join(', ')}`
        : '',
      payload.detalle_adicional,
    ].filter(Boolean);

    const form = this.formulario();
    form.motivo_consulta = payload.motivo_consulta;
    form.tiempo_enfermedad = tiempo;
    form.relato = payload.detalle_adicional;
    form.anamnesis = anamnesisPartes.join(' | ');

    const listaFunciones = this.funciones_biologicas();
    for (const item of payload.funciones_biologicas) {
      const target = listaFunciones.find(
        (f) => f.nombre.toLowerCase() === item.nombre.toLowerCase(),
      );
      if (target) {
        target.estado_codigo =
          item.estado === 'CONSERVADO'
            ? 'CONSER'
            : item.estado === 'AUMENTADO'
              ? 'AUMEN'
              : item.estado === 'DISMINUIDO'
                ? 'DISMIN'
                : target.estado_codigo;
        target.observacion = item.observacion;
      }
    }

    this.guardarEnfermedad.emit(new Event('submit'));
  }

  solicitar_guardado_evaluacion(event: Event): void {
    event.preventDefault();
    this.validacion_evaluacion_solicitada.set(true);
    this.guardarEvaluacion.emit(event);
  }

  private imprimir_elemento(elemento: HTMLElement, titulo: string): void {
    const ventana = window.open('', '_blank', 'height=850,width=700');
    if (!ventana) {
      void this.alertaDialog().open({
        tipo: 'warning',
        titulo: 'Impresión',
        mensaje: 'Permita las ventanas emergentes para imprimir la orden.',
      });
      return;
    }

    const estilos = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
      .map((item) => item.outerHTML)
      .join('');
    let impresion_iniciada = false;
    const imprimir = (): void => {
      if (impresion_iniciada) return;

      impresion_iniciada = true;
      ventana.focus();
      ventana.print();
    };
    ventana.addEventListener('load', imprimir, { once: true });
    ventana.document.write(
      `<!doctype html><html><head><base href="${document.baseURI}"><title>${titulo}</title>${estilos}<style>@page{size:A5 portrait;margin:10mm}body{margin:0;padding:1rem}.laboratory-print-area,.apoyo-print-area,.interconsulta-print-area,.hospitalizacion-print-area{display:block!important}table{width:100%;border-collapse:collapse}th,td{border:1px solid #adb5bd;padding:4px 6px;font-size:12px;text-align:left}h4,h5{margin:0 0 6px}</style></head><body>${elemento.outerHTML}</body></html>`,
    );
    ventana.document.close();
    if (ventana.document.readyState === 'complete') {
      ventana.setTimeout(imprimir);
    }
  }

  imprimir_orden_resumen(tipo: 'imagen' | 'laboratorio', orden: OrdenImagen | OrdenLaboratorio): void {
    const documento = document.createElement('div');
    documento.className = 'laboratory-print-area laboratory-print-document';

    const titulo = tipo === 'imagen' ? 'Orden de imágenes' : 'Orden de laboratorio';
    const encabezado = document.createElement('h4');
    encabezado.textContent = titulo;
    documento.appendChild(encabezado);

    const campos = tipo === 'imagen'
      ? (() => {
          const imagen = orden as OrdenImagen;
          return [
          ['Área', orden.area_nombre],
          ['Servicio', orden.servicio_nombre || orden.servicio_codigo],
          ['Diagnóstico', imagen.diagnostico_codigo],
          ['Prioridad', orden.prioridad_nombre],
          ['Estado', imagen.estado_imagen_nombre || imagen.estado_nombre],
          ['Contraste', imagen.requiere_contraste ? 'Sí' : 'No'],
          ];
        })()
      : (() => {
          const laboratorio = orden as OrdenLaboratorio;
          return [
          ['Fecha', orden.fecha_hora_orden],
          ['Área', orden.area_nombre],
          ['Examen', orden.servicio_nombre || orden.servicio_codigo],
          ['Prioridad', orden.prioridad_nombre],
          ['Estado', laboratorio.estado_laboratorio_nombre || laboratorio.estado_nombre],
          ];
        })();

    const tabla = document.createElement('table');
    for (const [etiqueta, valor] of campos) {
      const fila = tabla.insertRow();
      const celdaEtiqueta = fila.insertCell();
      const celdaValor = fila.insertCell();
      celdaEtiqueta.textContent = String(etiqueta);
      celdaValor.textContent = String(valor || '-');
    }
    documento.appendChild(tabla);
    this.imprimir_elemento(documento, titulo);
  }

  imprimir_ordenes_imagenes(): void {
    this.generar_orden_imagenes();
  }

  generar_orden_imagenes(imagen_id?: number): void {
    const atencion_id = this.detalle().atencion_id;
    this.imagenService.descargar_reporte_pdf(atencion_id, imagen_id, true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (archivo: Blob) => {
          this.documentoVisor.abrir(archivo, `orden_imagenes_${atencion_id}.pdf`);
        },
        error: () => {
          void this.alertaDialog().open({
            tipo: 'warning',
            titulo: 'Generar orden',
            mensaje: 'No se pudo generar la orden de imágenes.',
          });
        },
      });
  }

  estado_badge_class(estado: string | null | undefined): string {
    return this.utilService.situacion_examen_badge_class(estado ?? '');
  }

  readonly pestanas = [
    ['enfermedad', 'Enfermedad Actual'],
    ['evaluacion', 'Evaluación'],
    ['diagnosticos', 'Diagnósticos y Procedimiento'],
    ['ordenes_medicas', 'Órdenes Médicas'],
    ['apoyo', 'Ex. Apoyo Dx.'],
    ['hospitalizacion', 'Hospitalización'],
    ['receta', 'Receta Medica'],
  ] as const;

  readonly sub_pestana_diagnostico = signal<'diagnosticos' | 'procedimientos'>('diagnosticos');

  readonly categorias_diagnostico_procedimiento = [
    { id: 'diagnosticos', nombre: 'Diagnósticos', descripcion: 'CIE-10 y clasificación', icono: 'fa-solid fa-clipboard-list' },
    { id: 'procedimientos', nombre: 'Procedimientos', descripcion: 'Procedimientos médicos', icono: 'fa-solid fa-kit-medical' },
  ] as const;

  seleccionar_sub_pestana_diagnostico(id: 'diagnosticos' | 'procedimientos'): void {
    this.sub_pestana_diagnostico.set(id);
  }

  readonly sub_pestana_ordenes_medicas = signal<
    'imagenes' | 'laboratorio' | 'cuidados_enfermeria' | 'nutricion' | 'interconsulta' | 'terapia_rehabilitacion'
  >('imagenes');

  readonly categorias_ordenes_medicas = [
    { id: 'imagenes', nombre: 'Imágenes', descripcion: 'Dx por imágenes', icono: 'fa-solid fa-x-ray' },
    { id: 'laboratorio', nombre: 'Laboratorio', descripcion: 'Análisis clínicos', icono: 'fa-solid fa-flask' },
    { id: 'cuidados_enfermeria', nombre: 'Cuid. / Proc. Enfermería', descripcion: 'Cuidados enferm.', icono: 'fa-solid fa-user-nurse' },
    { id: 'nutricion', nombre: 'Dieta / Nutrición', descripcion: 'Soporte nutricional', icono: 'fa-solid fa-apple-whole' },
    { id: 'interconsulta', nombre: 'Interconsulta', descripcion: 'Por especialidad', icono: 'fa-solid fa-user-doctor' },
    { id: 'terapia_rehabilitacion', nombre: 'Terapia y Rehab.', descripcion: 'Fisioterapia y rehab.', icono: 'fa-solid fa-person-walking' },
  ] as const;

  readonly imagenes_modal_abierto = signal(false);
  readonly imagenes_categoria_activa = signal<string | null>(null);
  readonly imagenes_filtro = signal('');
  readonly servicios_imagenes_catalogo = signal<ServicioImagen[]>([]);
  readonly cargando_servicios_imagenes = signal(false);
  readonly imagenes_seleccionadas = signal<
    Record<string, {
      servicio: ServicioImagen;
      prioridad_id: number | null;
      diagnostico_id: number | null;
      requiere_contraste: boolean;
      datos_clinicos: string;
      observacion: string;
    }>
  >({});

  readonly categorias_imagenes_modal = [
    { id: 'radiografias', nombre: 'Radiografías', icono: 'fa-solid fa-x-ray', area_codigo: '012' },
    { id: 'ecografias', nombre: 'Ecografías', icono: 'fa-solid fa-wave-square', area_codigo: '004' },
    { id: 'tomografias', nombre: 'Tomografías', icono: 'fa-solid fa-brain', area_codigo: '014' },
    { id: 'resonancias', nombre: 'Resonancias', icono: 'fa-solid fa-magnet', area_codigo: '013' },
    { id: 'mamografias', nombre: 'Mamografías', icono: 'fa-solid fa-ribbon', area_codigo: '008' },
  ] as const;

  readonly servicios_imagenes_filtrados = computed(() => {
    const termino = this.imagenes_filtro().trim().toLowerCase();
    const catId = this.imagenes_categoria_activa();
    const areaCodigo = catId
      ? this.categorias_imagenes_modal.find((c) => c.id === catId)?.area_codigo
      : undefined;

    return this.servicios_imagenes_catalogo().filter((s) => {
      if (areaCodigo && s.area_codigo !== areaCodigo) {
        return false;
      }
      if (!termino) {
        return true;
      }
      return s.nombre.toLowerCase().includes(termino) || s.codigo.toLowerCase().includes(termino);
    });
  });

  readonly columnas_servicios_imagenes = computed(() => {
    const lista = this.servicios_imagenes_filtrados();
    const mitad = Math.ceil(lista.length / 2);
    return [lista.slice(0, mitad), lista.slice(mitad)] as const;
  });

   readonly imagenes_seleccionadas_lista = computed(() => Object.values(this.imagenes_seleccionadas()));
   readonly imagen_servicio_actual = signal<ServicioImagen | null>(null);
   readonly imagen_diagnostico_id = signal<number | null>(null);
   readonly imagen_prioridad_id = signal<number | null>(null);
   readonly imagen_datos_clinicos = signal('');
   readonly imagen_observacion = signal('');

  indice_imagen(columnaIndex: number, itemIndex: number): number {
    if (columnaIndex === 0) return itemIndex;
    return Math.ceil(this.servicios_imagenes_filtrados().length / 2) + itemIndex;
  }

  limpiar_imagenes_seleccionadas(): void {
    this.imagenes_seleccionadas.set({});
  }

  seleccionar_sub_pestana_ordenes_medicas(
    id: 'imagenes' | 'laboratorio' | 'cuidados_enfermeria' | 'nutricion' | 'interconsulta' | 'terapia_rehabilitacion',
  ): void {
    this.sub_pestana_ordenes_medicas.set(id);
  }

  abrir_modal_laboratorio_ordenes(): void {
    this.tab_laboratorio_ordenes()?.abrir_modal_laboratorio();
  }

  abrir_modal_imagenes(): void {
    this.imagenes_categoria_activa.set(null);
    this.imagenes_filtro.set('');
    this.cargar_servicios_imagenes();
    this.modal_imagenes()?.open();
  }

   cerrar_modal_imagenes(): void {
     this.modal_imagenes()?.close();
   }

   seleccionar_servicio_imagen(servicio: ServicioImagen): void {
     this.imagen_servicio_actual.set(servicio);
      this.imagen_diagnostico_id.set(this.obtener_diagnostico_por_defecto());
      this.imagen_prioridad_id.set(this.obtener_prioridad_por_defecto());
      this.imagen_datos_clinicos.set('');
      this.imagen_observacion.set('');
      this.modal_detalle_imagen()?.open();
   }

    cancelar_detalle_imagen(): void {
      this.imagen_servicio_actual.set(null);
      this.modal_detalle_imagen()?.close();
    }

   actualizar_diagnostico_imagen_actual(valor: string): void {
     this.imagen_diagnostico_id.set(valor ? Number(valor) : null);
   }

   actualizar_prioridad_imagen_actual(valor: string): void {
     this.imagen_prioridad_id.set(valor ? Number(valor) : null);
   }

   guardar_detalle_imagen(): void {
     const servicio = this.imagen_servicio_actual();
     const prioridad_id = this.imagen_prioridad_id();
     const diagnostico_id = this.imagen_diagnostico_id();

     if (!servicio || prioridad_id === null || diagnostico_id === null || !this.imagen_datos_clinicos().trim()) {
       return;
     }

      const actual = { ...this.imagenes_seleccionadas() };
      actual[servicio.codigo] = {
        servicio,
        prioridad_id,
        diagnostico_id,
        requiere_contraste: servicio.area_codigo === '014' || servicio.area_codigo === '013',
        datos_clinicos: this.imagen_datos_clinicos().trim(),
        observacion: this.imagen_observacion().trim(),
      };
      this.imagenes_seleccionadas.set(actual);
      this.cancelar_detalle_imagen();
   }

  seleccionar_categoria_imagenes(id: string | null): void {
    this.imagenes_categoria_activa.set(id);
  }

  private cargar_servicios_imagenes(): void {
    if (this.servicios_imagenes_catalogo().length > 0) {
      return;
    }
    this.cargando_servicios_imagenes.set(true);
    this.imagenService.buscar_servicios_imagen('').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (res) => {
        this.servicios_imagenes_catalogo.set(res?.data ?? []);
        this.cargando_servicios_imagenes.set(false);
      },
      error: () => {
        this.servicios_imagenes_catalogo.set([]);
        this.cargando_servicios_imagenes.set(false);
      },
    });
  }

  esta_imagen_seleccionada(codigo: string): boolean {
    return !!this.imagenes_seleccionadas()[codigo];
  }

  toggle_servicio_imagen(servicio: ServicioImagen): void {
    const actual = { ...this.imagenes_seleccionadas() };
    if (actual[servicio.codigo]) {
      delete actual[servicio.codigo];
    } else {
      actual[servicio.codigo] = {
        servicio,
        prioridad_id: this.obtener_prioridad_por_defecto(),
        diagnostico_id: this.obtener_diagnostico_por_defecto(),
        requiere_contraste: false,
        datos_clinicos: '',
        observacion: '',
      };
    }
    this.imagenes_seleccionadas.set(actual);
  }

  private obtener_prioridad_por_defecto(): number | null {
    const muy_urgente = this.prioridades_orden().find((prioridad) => prioridad.codigo === 'MUR');

    return muy_urgente?.prioridad_id ?? null;
  }

  private obtener_diagnostico_por_defecto(): number | null {
    const principal = this.diagnosticos().find((diagnostico) => diagnostico.clasificacion_codigo === 'PRI');

    return (principal ?? this.diagnosticos()[0])?.diagnostico_id ?? null;
  }

  actualizar_prioridad_imagen(codigo: string, prioridadId: string): void {
    const actual = { ...this.imagenes_seleccionadas() };
    if (!actual[codigo]) return;
    actual[codigo] = { ...actual[codigo], prioridad_id: this.obtener_prioridad_por_defecto() };
    this.imagenes_seleccionadas.set(actual);
  }

  actualizar_diagnostico_imagen(codigo: string, diagnosticoId: string): void {
    const actual = { ...this.imagenes_seleccionadas() };
    if (!actual[codigo]) return;
    actual[codigo] = { ...actual[codigo], diagnostico_id: diagnosticoId ? Number(diagnosticoId) : null };
    this.imagenes_seleccionadas.set(actual);
  }

  actualizar_datos_clinicos_imagen(codigo: string, value: string): void {
    const actual = { ...this.imagenes_seleccionadas() };
    if (!actual[codigo]) return;
    actual[codigo] = { ...actual[codigo], datos_clinicos: value };
    this.imagenes_seleccionadas.set(actual);
  }

  actualizar_observacion_imagen(codigo: string, value: string): void {
    const actual = { ...this.imagenes_seleccionadas() };
    if (!actual[codigo]) return;
    actual[codigo] = { ...actual[codigo], observacion: value };
    this.imagenes_seleccionadas.set(actual);
  }

  actualizar_contraste_imagen(codigo: string, event: Event): void {
    const actual = { ...this.imagenes_seleccionadas() };
    if (!actual[codigo]) return;
    actual[codigo] = {
      ...actual[codigo],
      requiere_contraste: (event.target as HTMLInputElement).checked,
    };
    this.imagenes_seleccionadas.set(actual);
  }

  guardar_imagenes_seleccionadas(): void {
    const solicitudes = this.imagenes_seleccionadas_lista()
      .filter((item) => item.prioridad_id !== null && item.diagnostico_id !== null && item.datos_clinicos.trim() !== '')
      .map((item) => ({
        prioridad_id: item.prioridad_id as number,
        diagnostico_id: item.diagnostico_id as number,
        servicio_codigo: item.servicio.codigo,
        requiere_contraste: item.requiere_contraste,
        datos_clinicos: item.datos_clinicos.trim(),
        observacion: item.observacion.trim(),
      }));

    if (solicitudes.length !== this.imagenes_seleccionadas_lista().length) return;

    this.guardarApoyoImagenMultiple.emit(solicitudes);
    this.imagenes_seleccionadas.set({});
    this.cerrar_modal_imagenes();
  }

  seleccionar_pestana(id: string): void {
    this.pestana_activa.set(id);
  }

  actualizar(campo: keyof EvaluacionMedicaData, event: Event): void {
    this.campoActualizado.emit({ campo, event });
  }
}
