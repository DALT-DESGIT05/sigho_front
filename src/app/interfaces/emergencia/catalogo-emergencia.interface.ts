export interface CatalogoEmergenciaOption {
  value: number;
  label: string;
}

export interface TipoDocumentoEmergenciaOption extends CatalogoEmergenciaOption {
  codigo: string;
}

export interface CatalogoEmergenciaCodigoOption extends CatalogoEmergenciaOption {
  codigo: string;
}

/** Especialidad que se atiende en un área (`area_id` = ID_UPSS_AREA del área elegida). */
export interface CatalogoEmergenciaDestinoOption extends CatalogoEmergenciaOption {
  area_id: number;
  especialidad_id?: number;
}

export interface CatalogoNivelTriajeOption {
  value: string;
  label: string;
  color: string;
  tiempo_maximo_atencion_minutos: number;
}

export interface CatalogosEmergencia {
  tipos_documento: TipoDocumentoEmergenciaOption[];
  sexos: CatalogoEmergenciaCodigoOption[];
  parentescos: CatalogoEmergenciaCodigoOption[];
  condiciones_llegada: CatalogoEmergenciaOption[];
  motivos_ingreso: CatalogoEmergenciaOption[];
  tipos_paciente: CatalogoEmergenciaCodigoOption[];
  especialidades: CatalogoEmergenciaOption[];
  ipress: CatalogoEmergenciaOption[];
  procedencias: CatalogoEmergenciaCodigoOption[];
  modalidades_atencion: CatalogoEmergenciaCodigoOption[];
  tipos_atencion: CatalogoEmergenciaCodigoOption[];
  areas_emergencia: CatalogoEmergenciaCodigoOption[];
  destinos_consultorio: CatalogoEmergenciaDestinoOption[];
  niveles_triaje: CatalogoNivelTriajeOption[];
  estados_triaje?: CatalogoEmergenciaCodigoOption[];
}

export interface CatalogoComponenteClinico {
  codigo: string;
  nombre: string;
  orden: number;
  unidad_medida_id: number;
  unidad_medida_nombre: string | null;
  puntaje_minimo: number | null;
  puntaje_maximo: number | null;
}

export interface CatalogoRangoClinico {
  id_param_component: number | null;
  nombre: string;
  valor_minimo: number | null;
  valor_maximo: number | null;
  poblacion: string | null;
  sexo: string | null;
  edad_minima: number | null;
  edad_maxima: number | null;
  unidad_medida_id: number;
  unidad_medida_nombre: string | null;
}

export interface CatalogoAlertaClinica {
  id_param_component: number | null;
  codigo: string;
  nombre: string;
  valor_minimo: number | null;
  valor_maximo: number | null;
  severidad: string | null;
  color: string | null;
  genera_alerta: boolean;
  mensaje: string | null;
}

export interface CatalogoParametroClinico {
  codigo: string;
  nombre: string;
  tipo_parametro: string;
  tipo_dato: string;
  cantidad_decimales: number;
  permite_negativo: boolean;
  genera_alerta: boolean;
  requiere_observacion: boolean;
  valor_minimo_admisible: number | null;
  valor_maximo_admisible: number | null;
  unidad_medida_id: number;
  unidad_medida_nombre: string | null;
  requiere_componentes: boolean;
  componentes: CatalogoComponenteClinico[];
  rangos_normales: CatalogoRangoClinico[];
  niveles_alerta: CatalogoAlertaClinica[];
}

export interface CatalogosSignosVitales {
  parametros: CatalogoParametroClinico[];
}
