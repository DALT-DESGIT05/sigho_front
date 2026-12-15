export interface NutricionCatalogItem {
  codigo: string;
  nombre: string;
}

export interface NutricionCatalogos {
  tipos_orden_nutricional: Array<NutricionCatalogItem & { id_tipo_ord_nut: number }>;
  tipos_dieta: Array<NutricionCatalogItem & { id_tip_dieta: number }>;
  consistencias: Array<NutricionCatalogItem & { id_consistencia: number }>;
  distribuciones_comida: Array<NutricionCatalogItem & { id_dist_comida: number }>;
  momentos_comida: Array<NutricionCatalogItem & { id_momento: number }>;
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
  calorias_kcal_dia: number | null;
  proteinas_g_dia: number | null;
  carbohidratos_g_dia: number | null;
  grasas_g_dia: number | null;
  volumen_ml_dia: number | null;
  distribuciones: NutricionDistribucionRequest[];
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

export interface NutricionDistribucionRequest {
  id_momento: number;
  hora_programada: string | null;
  porcentaje_caloria: number | null;
  observacion: string | null;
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
}
