import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { disabled, email, form, FormField, required } from '@angular/forms/signals';
import {
  AlergiaPaciente,
  DetalleAtencionPaciente,
  DetalleAtencionResponse,
} from '../../../../../interfaces/emergencia/triaje.interface';
import { PaletteColor } from '../../../../../interfaces/util.interface';
import { ButtonComponent } from '../../../../../components/button/button.component';
import { CardGeneralComponent } from '../../../../../components/card-general/card-general.component';
import { InputTextComponent } from '../../../../../components/input-text/input-text.component';
import { ModalComponent } from '../../../../../components/modal/modal.component';
import { SummaryCardGroup1Component } from '../../../../../components/summary-card-group-1/summary-card-group-1.component';
import { SummaryCardGroup1Item } from '../../../../../components/summary-card-group-1/summary-card-group-1.component';
import { PacienteService } from '../../../../../services/pacientes/paciente.service';
import { badge_estado_atencion } from '../../../utils/estado-atencion.util';

@Component({
  selector: 'app-emergency-patient-card',
  standalone: true,
  imports: [
    FormField,
    NgTemplateOutlet,
    ButtonComponent,
    CardGeneralComponent,
    InputTextComponent,
    ModalComponent,
    SummaryCardGroup1Component,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './emergency-patient-card.component.html',
  styleUrl: './emergency-patient-card.component.scss',
})
export class EmergencyPatientCardComponent {
  readonly paciente = input.required<DetalleAtencionPaciente>();
  readonly detalle = input<DetalleAtencionResponse | null>(null);
  readonly titulo = input('Paciente');
  readonly mostrarTitulo = input(true);
  readonly mostrarContenedor = input(true);
  readonly mostrarFoto = input(true);
  readonly mostrarResumenContenedor = input(true);
  readonly mostrar_prefijo_nombre = input(false);
  readonly alergias = input<AlergiaPaciente[]>([]);
  readonly estadoCodigo = input<string | null>(null);
  readonly estadoNombre = input<string | null>(null);
  readonly mostrarContacto = input(true);
  readonly mostrarAntecedentes = input(true);
  readonly mostrarAlergias = input(true);
  readonly itemsIzquierda = input<SummaryCardGroup1Item[] | null>(null);
  readonly itemsCentro = input<SummaryCardGroup1Item[]>([]);
  readonly itemsExtra = input<SummaryCardGroup1Item[]>([]);
  readonly unificarEdadSexo = input(false);
  readonly idEvaluacion = input<number | string | null>(null);
  readonly editarAlergias = output<void>();
  private readonly destroyRef = inject(DestroyRef);
  readonly badge_estado_atencion = computed(() => {
    const codigo = this.estadoCodigo();
    const nombre = this.estadoNombre();
    if (!codigo && !nombre) {
      return null;
    }
    return badge_estado_atencion(codigo, nombre);
  });
  private readonly paciente_service = inject(PacienteService);

  private readonly celular_override = signal<string | null>(null);
  private readonly correo_override = signal<string | null>(null);

  readonly contactPhone = computed(() => this.celular_override() ?? this.paciente().celular);
  readonly contactEmail = computed(
    () => this.correo_override() ?? this.paciente().correo_electronico,
  );
  readonly items_datos_ingreso = computed<SummaryCardGroup1Item[]>(() => {
    const detalle = this.detalle();

    return [
      {
        label: 'N.° de atención',
        value: detalle?.codigo_episodio || 'No registrado',
      },
      { label: 'Ingreso', value: this.formatear_fecha_ingreso(detalle?.fecha_hora_ingreso) },
    ];
  });

  readonly items_datos_clinicos = computed<SummaryCardGroup1Item[]>(() => {
    const detalle = this.detalle();
    const items: SummaryCardGroup1Item[] = [];

    if (detalle?.medico_tratante?.nombre_completo) {
      items.push({
        label: 'Médico tratante',
        icon: 'fa-solid fa-user-doctor',
        value: detalle.medico_tratante.nombre_completo,
      });
    }

    items.push({
      label: 'UPSS',
      icon: 'fa-solid fa-hospital',
      value: detalle?.triaje_upss_nombre || '-',
    });

    items.push({
      label: 'Área',
      icon: 'fa-solid fa-location-dot',
      value: detalle?.triaje_area_nombre || '-',
    });

    items.push({
      label: 'Especialidad',
      icon: 'fa-solid fa-stethoscope',
      value: detalle?.triaje_especialidad_nombre || '-',
    });

    return items;
  });

  readonly items_filas_paciente = computed<SummaryCardGroup1Item[][]>(() => {
    const paciente = this.paciente();
    const filas: SummaryCardGroup1Item[][] = [];
    const edad = paciente.edad === null || paciente.edad === undefined
      ? 'No registrada'
      : `${paciente.edad} años`;
    const sexo_normalizado = paciente.sexo?.trim().toUpperCase();
    const sexo = sexo_normalizado?.startsWith('F')
      ? 'F'
      : sexo_normalizado?.startsWith('M')
        ? 'M'
        : 'No registrado';

    filas.push([{ label: 'Edad / Sexo', icon: 'fa-solid fa-calendar-user', value: `${edad} - ${sexo}` }]);
    filas.push([{ label: 'Asegurador', icon: 'fa-solid fa-user', value: this.badge_iafas_header() || 'No registrado' }]);
    filas.push([{ label: 'Plan de Cobertura', icon: 'fa-solid fa-shield-halved', value: '—' }]);

    return filas;
  });

  readonly es_afiliado_paciente = computed(() => {
    const pac = this.paciente();
    return pac.es_afiliado === true;
  });

  readonly es_fap = computed(() => {
    const pac = this.paciente();
    if (pac.tipo_persona_fap !== null && pac.tipo_persona_fap !== undefined) {
      return Number(pac.tipo_persona_fap) === 1;
    }
    if (pac.es_fap !== undefined && pac.es_fap !== null) {
      return Boolean(pac.es_fap);
    }
    return (
      this.es_afiliado_paciente() ||
      Boolean(pac.codigo_afiliado || pac.nsa || pac.grado || pac.grado_codigo)
    );
  });

  readonly tipo_paciente_texto = computed(() => (this.es_fap() ? 'FAP' : 'EXTRAFAP'));

  readonly edad_sexo_unificado = computed(() => {
    const pac = this.paciente();
    const edad = pac.edad !== null && pac.edad !== undefined ? `${pac.edad} años` : 'No reg.';
    const sexo = pac.sexo || 'No reg.';
    return `${edad} / ${sexo}`;
  });

  readonly titulo_card_paciente = computed(() => `Paciente (${this.tipo_paciente_texto()})`);

  readonly etiqueta_paciente = computed(() => `Paciente ${this.tipo_paciente_texto()}`);

  formatear_fecha_ingreso(fecha: string | null | undefined): string {
    if (!fecha) {
      return 'No registrado';
    }

    const valor = new Date(fecha.replace(' ', 'T'));
    if (Number.isNaN(valor.getTime())) {
      return fecha;
    }

    return new Intl.DateTimeFormat('es-PE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(valor);
  }

  readonly nombre_paciente_formateado = computed(() => {
    const pac = this.paciente();
    const grado = (pac.grado_codigo || pac.grado)?.toUpperCase()?.trim() || null;
    const situacion = pac.situacion?.toUpperCase()?.trim();
    const sufijoSituacion = this.es_titular_paciente() && grado && situacion === 'RETIRO' ? '(r)' : null;
    const partesGrado = [grado, sufijoSituacion].filter(Boolean).join(' ');
    const nombreBase = (pac.nombre_completo || '').trim();

    if (!nombreBase) {
      return partesGrado || 'No registrado';
    }
    if (partesGrado && grado && !nombreBase.toUpperCase().startsWith(grado)) {
      return `${partesGrado} ${nombreBase}`;
    }
    return nombreBase;
  });

  readonly nsa_letra = computed(() => {
    const pac = this.paciente();
    const nsa = pac.nsa?.trim();
    if (!nsa) {
      return null;
    }
    const letra = (
      pac.codigo_parentesco?.trim() || (this.es_titular_paciente() ? 'A' : '')
    ).toUpperCase();
    return letra && !nsa.toUpperCase().endsWith(letra)
      ? `${nsa}${letra}`
      : nsa.toUpperCase();
  });

  readonly es_titular_paciente = computed(() => {
    const pac = this.paciente();
    const paren = pac.parentesco?.trim();
    if (!paren) return true;
    const normalizado = paren
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toUpperCase();
    return normalizado === 'TITULAR' || normalizado === 'T' || normalizado === 'A';
  });

  readonly parentesco_card_valor = computed(() => {
    if (this.es_titular_paciente()) {
      return 'TITULAR';
    }
    return this.paciente().parentesco || 'No registrado';
  });

  readonly badge_iafas_header = computed(() => {
    const pac = this.paciente();
    if (!this.es_afiliado_paciente()) {
      return null;
    }
    return 'AFILIADO IAFAS - FOSFAP';
  });

  readonly nombre_titular_completo = computed(() => {
    const pac = this.paciente();
    const grado = pac.titular_grado?.trim() || null;
    const situacion = pac.situacion?.toUpperCase()?.trim();
    const sufijoRetiro = situacion === 'RETIRO' ? '(r)' : null;
    const partesGrado = [grado, sufijoRetiro].filter(Boolean).join(' ');
    const nombre = pac.titular_nombre?.trim() || '';

    if (partesGrado && nombre) {
      return `${partesGrado} ${nombre}`;
    }
    return partesGrado || nombre || 'No registrado';
  });

  readonly parentesco_paciente = computed(() => {
    const pac = this.paciente();
    if (this.es_titular_paciente()) {
      return 'TITULAR';
    }
    return pac.parentesco?.trim() || 'No registrado';
  });

  readonly hc_nsa = computed(() => {
    const pac = this.paciente();
    const nsa = pac.nsa?.trim();
    const letra = (
      pac.codigo_parentesco?.trim() || (this.es_titular_paciente() ? 'A' : '')
    ).toUpperCase();
    if (nsa) {
      const nsaLetra =
        letra && !nsa.toUpperCase().endsWith(letra) ? `${nsa}${letra}` : nsa.toUpperCase();
      return `HC:${nsaLetra}`;
    }
    if (pac.numero_historia) {
      const his = pac.numero_historia.trim();
      return his.toUpperCase().startsWith('HC') ? his : `HC:${his}`;
    }
    return null;
  });

  readonly condiciones_especiales = computed<string[]>(() => {
    const pac = this.paciente();
    const condiciones: string[] = [];

    const esDiscapacitado =
      Boolean(pac.es_discapacitado) ||
      Number(pac.ind_discapacitado) === 1 ||
      pac.ind_discapacitado === true;

    if (esDiscapacitado) {
      condiciones.push('DISCAPACITADO');
    }

    const esDefensorPatria =
      Boolean(pac.es_defensor_patria) ||
      Number(pac.ind_defensor_patria) === 1 ||
      pac.ind_defensor_patria === true;

    if (esDefensorPatria) {
      condiciones.push('DEFENSOR DE LA PATRIA');
    }

    return condiciones;
  });

  readonly nombre_paciente = computed(() => {
    const paciente = this.paciente();
    const grado = paciente.grado_codigo?.toUpperCase()?.trim() || null;
    const situacion = paciente.situacion?.toUpperCase()?.trim();
    const esTitular = Boolean(grado) || paciente.parentesco?.toUpperCase()?.trim() === 'TITULAR';
    const sufijoSituacion = esTitular && grado && situacion === 'RETIRO' ? '(r)' : null;

    const partesGrado = [grado, sufijoSituacion].filter(Boolean).join(' ');

    let nombre = '';
    if (paciente.apellido_paterno || paciente.apellido_materno || paciente.nombres) {
      const apellidos = [paciente.apellido_paterno, paciente.apellido_materno]
        .map((value) => value?.toUpperCase()?.trim())
        .filter(Boolean)
        .join(' ');
      const nombres = (paciente.nombres || '')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((palabra) => palabra.charAt(0).toUpperCase() + palabra.slice(1).toLowerCase())
        .join(' ');
      nombre = [apellidos, nombres].filter(Boolean).join(' ');
    } else {
      nombre = paciente.nombre_completo?.trim() || '';
    }

    return partesGrado ? `${partesGrado} ${nombre}` : nombre;
  });

  readonly alergiasOrdenadas = computed<AlergiaPaciente[]>(() => {
    const pesoGravedad: Record<string, number> = { G: 3, M: 2, L: 1 };
    return [...this.alergias()].sort(
      (a, b) =>
        (pesoGravedad[b.gravedad_codigo?.toUpperCase() ?? ''] ?? 0) -
        (pesoGravedad[a.gravedad_codigo?.toUpperCase() ?? ''] ?? 0),
    );
  });
  readonly alergiasVisibles = computed(() => this.alergiasOrdenadas().slice(0, 4));
  readonly alergiasOcultas = computed(() => Math.max(0, this.alergiasOrdenadas().length - 4));

  claseGravedadAlergia(codigo: string | null | undefined): 'grave' | 'moderado' | 'leve' {
    const norm = codigo?.trim().toUpperCase();
    if (norm === 'G') return 'grave';
    if (norm === 'M') return 'moderado';
    return 'leve';
  }

  readonly resumenAlergias = computed(() =>
    this.alergias()
      .map((alergia) => `${alergia.sustancia_nombre} (${alergia.gravedad_nombre})`)
      .join(', '),
  );

  private readonly contacto_modal = viewChild.required<ModalComponent>('contacto_modal');
  private readonly datos_titular_modal = viewChild<ModalComponent>('datos_titular_modal');
  readonly guardando_contacto = signal(false);
  readonly validacion_contacto_solicitada = signal(false);
  readonly contacto_campo = signal<'celular' | 'correo_electronico'>('celular');
  readonly contacto_model = signal({ valor: '' });
  readonly contacto_form = form(this.contacto_model, (schema) => {
    required(schema.valor);
    email(schema.valor, { when: () => this.contacto_campo() === 'correo_electronico' });
    disabled(schema.valor, { when: () => this.guardando_contacto() });
  });
  readonly contacto_titulo = computed(() =>
    this.contacto_campo() === 'celular' ? 'Actualizar teléfono' : 'Actualizar correo',
  );
  private readonly contacto_api_error = signal('');

  color_situacion(situacion: string | null | undefined): PaletteColor {
    const normalizado = situacion?.toUpperCase()?.trim();
    return normalizado === 'ACTIVIDAD'
      ? 'success'
      : normalizado === 'RETIRO'
        ? 'danger'
        : 'primary';
  }

  es_derechohabiente(parentesco: string | null | undefined): boolean {
    if (!parentesco) {
      return false;
    }
    const normalizado = parentesco
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toUpperCase();
    return normalizado !== 'TITULAR' && normalizado !== 'T' && normalizado !== 'A';
  }

  abrir_modal_datos_titular(): void {
    this.datos_titular_modal()?.open();
  }

  abrir_modal_contacto(campo: 'celular' | 'correo_electronico'): void {
    this.contacto_campo.set(campo);
    this.contacto_model.set({
      valor: (campo === 'celular' ? this.contactPhone() : this.contactEmail()) ?? '',
    });
    this.contacto_api_error.set('');
    this.validacion_contacto_solicitada.set(false);
    this.contacto_modal().open();
  }

  guardar_contacto(): void {
    if (this.guardando_contacto()) {
      return;
    }

    this.validacion_contacto_solicitada.set(true);
    this.contacto_api_error.set('');
    if (!this.contacto_form().valid()) {
      this.contacto_form.valor().markAsTouched();
      return;
    }

    const campo = this.contacto_campo();
    const valor = this.contacto_model().valor.trim();
    const request = {
      persona_id: this.paciente().paciente_id,
      celular: campo === 'celular' ? valor : this.contactPhone(),
      correo_electronico: campo === 'correo_electronico' ? valor : this.contactEmail(),
    };

    this.guardando_contacto.set(true);
    this.paciente_service.actualizarContacto(request).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ data }) => {
        this.guardando_contacto.set(false);
        this.celular_override.set(data.celular);
        this.correo_override.set(data.correo_electronico);
        this.contacto_modal().close();
      },
      error: (error: { message?: string; errors?: Record<string, string[]> }) => {
        this.guardando_contacto.set(false);
        this.contacto_api_error.set(
          error.errors?.[campo]?.[0] ??
            error.message ??
            'No se pudieron actualizar los datos de contacto.',
        );
      },
    });
  }

  error_contacto(): string {
    if (this.contacto_api_error()) {
      return this.contacto_api_error();
    }
    if (!this.validacion_contacto_solicitada()) {
      return '';
    }

    const errors = this.contacto_form.valor().errors();
    if (errors.some((error) => error.kind === 'required')) {
      return `Ingrese ${this.contacto_campo() === 'celular' ? 'el celular' : 'el correo electrónico'}.`;
    }

    return errors.some((error) => error.kind === 'email')
      ? 'Ingrese un correo electrónico válido.'
      : '';
  }

  limpiar_modal_contacto(): void {
    this.guardando_contacto.set(false);
    this.validacion_contacto_solicitada.set(false);
    this.contacto_api_error.set('');
  }
}
