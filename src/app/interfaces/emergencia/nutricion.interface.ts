export interface NutricionCatalogItem {
  codigo: string;
  nombre: string;
}

export interface NutricionDistribucionCatalogItem extends NutricionCatalogItem {
  id_dist_comida: number;
  descripcion: string | null;
  parametros: NutricionParametroDistribucion[];
}

export interface NutricionParametroDistribucion {
  id_param_distri: number;
  nombre: string;
  porcentaje: number;
  hora_programada: string | null;
}

export interface NutricionDistribucionForm {
  id_param_distri: number;
  nombre: string;
  hora_programada: string | null;
  porcentaje_caloria: number;
  calorias?: number | null;
  proteinas?: number | null;
  carbohidratos?: number | null;
  grasas?: number | null;
}

export interface NutricionCatalogos {
  tipos_orden_nutricional: Array<NutricionCatalogItem & { id_tipo_ord_nut: number }>;
  tipos_dieta: Array<NutricionCatalogItem & { id_tip_dieta: number }>;
  consistencias: Array<NutricionCatalogItem & { id_consistencia: number }>;
  distribuciones_comida: NutricionDistribucionCatalogItem[];
  restricciones: Array<NutricionCatalogItem & { id_restriccion: number }>;
  suplementos: Array<NutricionCatalogItem & { id_suplemento: number }>;
  textos_alimento: Array<NutricionCatalogItem & { id_text_alim: number }>;
  vias_administracion: Array<NutricionCatalogItem & { id_via_adm: number }>;
}

export interface NutricionStoreRequest {
  atencion_id: number;
  prioridad_id: number;
  id_tipo_ord_nut: number;
  id_tip_dieta: number;
  id_consistencia: number;
  id_text_alim: number | null;
  id_dist_comida: number;
  id_via_adm: number;
  peso_referencia_kg: number;
  calorias_kcal_dia: number;
  factor_proteico_g_kg_dia: number;
  grasas_porcentaje: number;
  densidad_energetica_kcal_ml: number | null;
  edicion_manual_calculos: boolean;
  proteinas_g_dia: number;
  carbohidratos_g_dia: number;
  grasas_g_dia: number;
  volumen_ml_dia: number | null;
  distribuciones?: Array<{
    hora_programada: string | null;
    porcentaje_caloria: number;
    proteinas_g: number | null;
    carbohidratos_g: number | null;
    grasas_g: number | null;
  }>;
  restricciones: Array<{ id_restriccion: number; observacion: string | null }>;
  suplementos: Array<{
    id_suplemento: number;
    id_via_adm: number;
    dosis_decimal: number | null;
    fecha_inicio: string | null;
    fecha_fin: string | null;
    indicaciones: string | null;
  }>;
}

export interface NutricionOrder {
  id_orden_dieta: number;
  id_orden_medica: number;
  id_tipo_ord_nut: number;
  id_tip_dieta: number;
  id_consistencia: number;
  id_text_alim: number | null;
  id_dist_comida: number;
  id_via_adm: number;
  calorias_kcal_dia: number | null;
  proteinas_g_dia?: number | null;
  carbohidratos_g_dia?: number | null;
  grasas_g_dia?: number | null;
  distribuciones?: Array<{
    id_distribucion: number;
    hora_programada: string | null;
    porcentaje_caloria: number | null;
    proteinas_g: number | null;
    carbohidratos_g: number | null;
    grasas_g: number | null;
  }>;
  restricciones?: Array<{
    id_orden_dieta_rest: number;
    id_restriccion: number;
    observacion: string | null;
  }>;
  suplementos?: Array<{
    id_orden_suplement: number;
    id_suplemento: number;
    id_via_adm: number;
    dosis_decimal: number | null;
    fecha_inicio: string | null;
    fecha_fin: string | null;
    indicaciones: string | null;
  }>;
}
