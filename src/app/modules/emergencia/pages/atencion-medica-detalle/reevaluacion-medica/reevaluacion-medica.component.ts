import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BadgeComponent } from '../../../../../components/badge/badge.component';
import { ButtonComponent } from '../../../../../components/button/button.component';
import { RadioComponent } from '../../../../../components/radio/radio.component';
import { SelectComponent, SelectOption, SelectValue } from '../../../../../components/select/select.component';
import { TextAreaComponent } from '../../../../../components/text-area/text-area.component';
import { ControlVitalHistorial } from '../../../../../interfaces/emergencia/signos-vitales.interface';
import {
  AlergiaPaciente,
  DetalleAtencionResponse,
} from '../../../../../interfaces/emergencia/triaje.interface';
import { Diagnostico, TipoDiagnostico } from '../../../../../interfaces/emergencia/diagnostico.interface';
import { EmergencyPatientCardComponent } from '../emergency-patient-card/emergency-patient-card.component';
import {
  DiagnosticoItemPayload,
  TabDiagnosticosComponent,
} from '../medical-tabs/tab-diagnosticos/tab-diagnosticos.component';

export interface DiagnosticoReevaluacion {
  codigo: string;
  descripcion: string;
  tipo: string;
  es_principal: boolean;
}

export interface OrdenReevaluacion {
  numero: number;
  tipo: string;
  descripcion: string;
  estado: string;
}

@Component({
  selector: 'app-reevaluacion-medica',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    BadgeComponent,
    ButtonComponent,
    RadioComponent,
    SelectComponent,
    TextAreaComponent,
    EmergencyPatientCardComponent,
    TabDiagnosticosComponent,
  ],
  templateUrl: './reevaluacion-medica.component.html',
  styleUrl: './reevaluacion-medica.component.scss',
})
export class ReevaluacionMedicaComponent {
  readonly detalle = input.required<DetalleAtencionResponse>();
  readonly alergias = input<AlergiaPaciente[]>([]);
  readonly signos_vitales = input<ControlVitalHistorial[]>([]);
  readonly idEvaluacion = input<number | string | null>(null);
  readonly diagnosticos_registrados = input<readonly Diagnostico[]>([]);
  readonly tipos_diagnostico = input<readonly TipoDiagnostico[]>([]);
  readonly clasificaciones_diagnostico = input<readonly TipoDiagnostico[]>([]);
  readonly cargando_diagnosticos = input(false);
  readonly guardando_diagnostico = input(false);

  readonly volver = output<void>();
  readonly guardarBorrador = output<any>();
  readonly firmarRegistrar = output<any>();
  readonly registrarControlVitales = output<void>();
  readonly eliminarDiagnostico = output<number>();
  readonly guardarDiagnostico = output<DiagnosticoItemPayload[]>();
  readonly actualizarDiagnostico = output<{
    diagnostico_id: number;
    cie10_id: number;
    tipo_id: number;
    clasificacion_id: number;
    observacion: string;
  }>();

  readonly fecha_hora = signal(this.formatoFechaHoraActual());
  readonly medico_responsable = signal('Médico tratante');
  readonly tipo_reevaluacion = signal('Programada');
  readonly motivo = signal('');

  readonly subjetivo = signal('');
  readonly objetivo = signal('');
  readonly analisis = signal('');
  readonly plan = signal('');

  readonly conducta_destino = signal('Continuar observación');
  readonly justificacion_conducta = signal('');

  readonly ordenes = signal<OrdenReevaluacion[]>([]);

  private readonly medicoResponsableEffect = effect(() => {
    const medico = this.nombre_medico_tratante();
    if (medico && this.medico_responsable() === 'Médico tratante') {
      this.medico_responsable.set(medico);
    }
  });

  readonly tipos_reevaluacion = [
    { codigo: '01', tipo: 'Programada', finalidad: 'Valoración según el intervalo establecido por el médico.' },
    { codigo: '02', tipo: 'Por evolución clínica', finalidad: 'Verificar cambios en la condición del paciente.' },
    { codigo: '03', tipo: 'Por deterioro clínico', finalidad: 'Evaluar un empeoramiento del estado del paciente.' },
    { codigo: '04', tipo: 'Postratamiento', finalidad: 'Evaluar la respuesta al tratamiento administrado.' },
    { codigo: '05', tipo: 'Por resultados de exámenes', finalidad: 'Revisar resultados de laboratorio o imágenes.' },
    { codigo: '06', tipo: 'Postprocedimiento', finalidad: 'Evaluar al paciente después de un procedimiento.' },
    { codigo: '07', tipo: 'Por interconsulta', finalidad: 'Reevaluar considerando la opinión de otro especialista.' },
    { codigo: '08', tipo: 'Para determinar destino', finalidad: 'Definir alta, hospitalización, referencia o traslado.' },
    { codigo: '09', tipo: 'Por alteración de signos vitales', finalidad: 'Evaluar cambios detectados en los controles.' },
  ];

  readonly tipos_reevaluacion_options: SelectOption[] = this.tipos_reevaluacion.map((item) => ({
    value: item.tipo,
    label: `${item.codigo} - ${item.tipo}`,
    detail: item.finalidad,
  }));

  readonly finalidad_tipo_reevaluacion = computed(
    () => this.tipos_reevaluacion.find((item) => item.tipo === this.tipo_reevaluacion())?.finalidad ?? '',
  );

  readonly conductas_destino = [
    'Continuar observación',
    'Alta médica',
    'Internamiento / Hospitalización',
    'Ingreso a UCI',
    'Referencia / Traslado',
  ];

  readonly ultimo_control_vital = computed(() => {
    const list = this.signos_vitales();
    if (!list || list.length === 0) return null;
    return list[list.length - 1];
  });

  private extraer_valor_vital(parametro: string, componente?: string): number | null {
    const v = this.ultimo_control_vital();
    if (!v?.detalles) return null;
    const match = v.detalles.find((d) => {
      if (componente) {
        return d.parametro_codigo === parametro && d.componente_codigo === componente;
      }
      return d.parametro_codigo === parametro;
    });
    return match ? match.valor : null;
  }

  readonly vital_pa = computed(() => {
    const pas = this.extraer_valor_vital('PA', 'PAS') ?? '120';
    const pad = this.extraer_valor_vital('PA', 'PAD') ?? '80';
    return `${pas}/${pad}`;
  });

  readonly vital_fc = computed(() => {
    return this.extraer_valor_vital('FC')?.toString() ?? '90';
  });

  readonly vital_fr = computed(() => {
    return this.extraer_valor_vital('FR')?.toString() ?? '20';
  });

  readonly vital_temp = computed(() => {
    return this.extraer_valor_vital('TEMP')?.toString() ?? '37.5';
  });

  readonly vital_spo2 = computed(() => {
    return this.extraer_valor_vital('SATO2')?.toString() ?? '97';
  });

  readonly vital_glucosa = computed(() => {
    return this.extraer_valor_vital('GLUCOSA')?.toString() ?? '-';
  });

  readonly fecha_ultima_evaluacion = computed(() => {
    return this.detalle().fecha_hora_ingreso || this.formatoFechaHoraActual();
  });

  readonly diagnostico_previo = computed(() => {
    return (
      this.detalle().motivo_ingreso ||
      this.detalle().motivo_consulta ||
      'Dolor abdominal no especificado'
    );
  });

  readonly nombre_medico_tratante = computed(() => {
    return this.detalle().medico_tratante?.nombre_completo || null;
  });

  actualizar_campo(
    campo: 'motivo' | 'subjetivo' | 'objetivo' | 'analisis' | 'plan' | 'justificacion',
    valor: unknown,
  ): void {
    const texto = String(valor ?? '');
    switch (campo) {
      case 'motivo':
        this.motivo.set(texto);
        break;
      case 'subjetivo':
        this.subjetivo.set(texto);
        break;
      case 'objetivo':
        this.objetivo.set(texto);
        break;
      case 'analisis':
        this.analisis.set(texto);
        break;
      case 'plan':
        this.plan.set(texto);
        break;
      case 'justificacion':
        this.justificacion_conducta.set(texto);
        break;
    }
  }

  seleccionar_tipo_reevaluacion(value: SelectValue): void {
    if (value !== null && value !== '') {
      this.tipo_reevaluacion.set(String(value));
    }
  }

  seleccionar_conducta(conducta: string): void {
    this.conducta_destino.set(conducta);
  }


  agregar_orden(): void {
    this.ordenes.update((prev) => [
      ...prev,
      {
        numero: prev.length + 1,
        tipo: 'Procedimiento / Laboratorio',
        descripcion: 'Control médico según evolución',
        estado: 'Pendiente',
      },
    ]);
  }

  eliminar_orden(index: number): void {
    this.ordenes.update((prev) => prev.filter((_, i) => i !== index));
  }

  on_guardar_borrador(): void {
    this.guardarBorrador.emit(this.obtener_payload());
  }

  on_firmar_registrar(): void {
    this.firmarRegistrar.emit(this.obtener_payload());
  }

  private obtener_payload(): Record<string, unknown> {
    return {
      fecha_hora: this.fecha_hora(),
      medico_responsable: this.medico_responsable(),
      tipo_reevaluacion: this.tipo_reevaluacion(),
      motivo: this.motivo(),
      subjetivo: this.subjetivo(),
      objetivo: this.objetivo(),
      analisis: this.analisis(),
      plan: this.plan(),
      conducta_destino: this.conducta_destino(),
      justificacion_conducta: this.justificacion_conducta(),
      diagnosticos: this.diagnosticos_registrados(),
      ordenes: this.ordenes(),
    };
  }

  private formatoFechaHoraActual(): string {
    const ahora = new Date();
    const pad = (n: number) => n.toString().padStart(2, '0');
    const dia = pad(ahora.getDate());
    const mes = pad(ahora.getMonth() + 1);
    const anio = ahora.getFullYear();
    const hora = pad(ahora.getHours());
    const min = pad(ahora.getMinutes());
    return `${dia}/${mes}/${anio} ${hora}:${min}`;
  }
}
