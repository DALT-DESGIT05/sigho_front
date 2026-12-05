export interface FuncionBiologicaItemV2 {
  id: string;
  nombre: string;
  estado: string;
  observacion: string;
}

import { EstadoClinicoOpcion } from '../../../../../../components/estado-clinico/estado-clinico.component';

export type EstadoFuncionBiologicaV2 = EstadoClinicoOpcion;

export interface EnfermedadActualV2Payload {
  motivo_consulta: string;
  tiempo_enfermedad_valor: number | null;
  tiempo_enfermedad_unidad: string;
  sintomas_principales: string[];
  detalle_adicional: string;
  funciones_biologicas: FuncionBiologicaItemV2[];
}

export const SINTOMAS_PRINCIPALES_DEFAULT: readonly string[] = [
  'Fiebre',
  'Tos',
  'Dolor abdominal',
  'Cefalea',
  'Náuseas',
  'Disnea',
  'Mareo',
  'Dolor torácico',
];

export const UNIDADES_TIEMPO_DEFAULT: readonly string[] = ['Horas', 'Días', 'Semanas', 'Meses'];

export const ESTADOS_FUNCIONES_DEFAULT: readonly EstadoClinicoOpcion[] = [
  { codigo: 'CONSERVADO', nombre: 'Conservado', color: 'success' },
  { codigo: 'AUMENTADO', nombre: 'Aumentado', color: 'warning' },
  { codigo: 'DISMINUIDO', nombre: 'Disminuido', color: 'danger' },
];

export const FUNCIONES_BIOLOGICAS_DEFAULT: readonly FuncionBiologicaItemV2[] = [
  { id: 'apetito', nombre: 'Apetito', estado: 'CONSERVADO', observacion: '' },
  { id: 'sed', nombre: 'Sed', estado: 'CONSERVADO', observacion: '' },
  { id: 'sueno', nombre: 'Sueño', estado: 'CONSERVADO', observacion: '' },
  { id: 'orina', nombre: 'Orina', estado: 'CONSERVADO', observacion: '' },
  { id: 'deposiciones', nombre: 'Deposiciones', estado: 'CONSERVADO', observacion: '' },
  { id: 'estado_animo', nombre: 'Estado de ánimo', estado: 'CONSERVADO', observacion: '' },
];
