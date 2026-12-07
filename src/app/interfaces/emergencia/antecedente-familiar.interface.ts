export interface AntecedenteFamiliar {
  antecedente_familiar_id: number;
  id_cie10: number;
  cie10_codigo: string;
  cie10_nombre: string;
  id_parentesco: number;
  parentesco_codigo: string;
  parentesco_nombre: string;
  edad_fam: number | null;
  ind_antc_siginf: number | null;
  comentario: string | null;
  estado_codigo: string;
  estado_nombre: string;
  fecha_registro: string;
}

export interface ParentescoCatalogo {
  id_parentesco: number;
  codigo: string;
  nombre: string;
}

export interface AntecedenteFamiliarContexto {
  antecedentes_familiares: AntecedenteFamiliar[];
  parentescos: ParentescoCatalogo[];
}

export interface RegistrarAntecedenteFamiliarRequest {
  atencion_id: number;
  antecedente_familiar_id?: number;
  id_cie10: number;
  id_parentesco: number;
  edad_fam: number | null;
  ind_antc_siginf: number | null;
  comentario: string | null;
}
