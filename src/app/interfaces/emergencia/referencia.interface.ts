export type PrioridadReferencia = 'ALTA' | 'MEDIA' | 'BAJA';

export type TipoIpressFiltro = 'FAP' | 'MINSA' | 'ESSALUD' | 'PRIVADA';

/** Catálogo M_TIPO_TTE. */
export interface TipoTransporteItem {
  id_tipo_tte: number;
  cod_tte: string;
  nom_tte: string;
  activo: boolean;
}

export interface IpressReferenciaOption {
  cod_ipress: number;
  nombre: string;
  tipo_ipress: TipoIpressFiltro;
}

export interface AreaDestinoOption {
  id_area: number;
  nombre: string;
  cod_ipress: number;
}

/** Registro de T_REF_EXAMEN. */
export interface RefExamenItem {
  id_ref_examen?: number;
  id_referencia?: number;
  ref_examen: string;
  fecha?: string;
  resul_examen: string;
  link_archivo: string | null;
}

export interface SignosVitalesReferencia {
  ta: string | null;
  fc: string | null;
  fr: string | null;
  temp: string | null;
}

export interface ReferenciaPacienteResumen {
  nombre_completo: string;
  hc: string;
  sexo: string;
  edad: number;
  afiliacion: string;
  celular: string | null;
  plan_salud: string | null;
  es_discapacitado: boolean;
}

export interface ReferenciaContexto {
  id_aten: number;
  paciente: ReferenciaPacienteResumen;
  ipress_origen: {
    cod_ipress: number;
    nombre: string;
  };
  medico_responsable: {
    id_persona_personal: number;
    nombre_completo: string;
    cmp: string;
    especialidad: string;
  };
  signos_vitales: SignosVitalesReferencia;
  nro_referencia_sugerido: string;
  tipos_transporte: TipoTransporteItem[];
  ipress_destinos: IpressReferenciaOption[];
  areas_destino: AreaDestinoOption[];
}

export interface ReferenciaFormValue {
  atencion_id: number;
  cod_ipress_origen: number | null;
  tipos_ipress_filtro: TipoIpressFiltro[];
  cod_ipress_destino: number | null;
  id_area_destino: number | null;
  id_persona_personal: number | null;
  id_tipo_tte: number | null;
  detalle_transporte: string;
  id_cie10: number | null;
  cie10_label: string;
  nro_referencia: string;
  fecha_referencia: string;
  motivo_referencia: string;
  prioridad: PrioridadReferencia;
  resumen_caso_clinico: string;
  nombre_contacto: string;
  cargo_contacto: string;
  telefono_contacto: string;
  examenes: RefExamenItem[];
}

/** Contrato de persistencia alineado a T_REFERENCIA y T_REF_EXAMEN. */
export interface ReferenciaPayload {
  id_aten: number;
  cod_ipress_origen: number;
  cod_ipress_destino: number;
  id_persona_personal: number;
  id_tipo_tte: number | null;
  id_cie10: number | null;
  id_estado: number;
  id_area: number | null;
  fecha_referencia: string;
  nro_referencia: string;
  motivo_referencia: string;
  prioridad: PrioridadReferencia;
  resumen_caso_clinico: string;
  nombre_contacto: string;
  telefono_contacto: string;
  examenes: RefExamenItem[];
}

export interface ReferenciaResponse extends ReferenciaPayload {
  id_referencia: number;
  estado_nombre?: string;
}
