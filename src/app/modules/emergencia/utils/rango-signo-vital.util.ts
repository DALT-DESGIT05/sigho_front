import {
  CatalogoParametroClinico,
  CatalogoComponenteClinico,
} from '../../../interfaces/emergencia/catalogo-emergencia.interface';
import { PaletteColor } from '../../../interfaces/util.interface';

export type CampoSignoVital =
  | 'temperatura'
  | 'paSistolica'
  | 'paDiastolica'
  | 'saturacion'
  | 'fc'
  | 'fr'
  | 'peso'
  | 'talla';

export interface MetadataSignoVital {
  readonly campo: CampoSignoVital;
  readonly codigoParametro: string;
  readonly codigoComponente?: string;
  readonly nombre: string;
  readonly unidad: string;
  readonly decimales: number;
  readonly minFallback: number;
  readonly maxFallback: number;
}

export interface LimitesSignoVital {
  readonly min: number;
  readonly max: number;
  readonly nombre: string;
  readonly unidad: string;
  readonly decimales: number;
}

export const METADATA_SIGNOS_VITALES: Readonly<Record<CampoSignoVital, MetadataSignoVital>> = {
  temperatura: {
    campo: 'temperatura',
    codigoParametro: 'TEMP',
    nombre: 'Temperatura',
    unidad: '°C',
    decimales: 1,
    minFallback: 30.0,
    maxFallback: 45.0,
  },
  paSistolica: {
    campo: 'paSistolica',
    codigoParametro: 'PA',
    codigoComponente: 'PAS',
    nombre: 'PAS',
    unidad: 'mmHg',
    decimales: 0,
    minFallback: 30,
    maxFallback: 300,
  },
  paDiastolica: {
    campo: 'paDiastolica',
    codigoParametro: 'PA',
    codigoComponente: 'PAD',
    nombre: 'PAD',
    unidad: 'mmHg',
    decimales: 0,
    minFallback: 20,
    maxFallback: 200,
  },
  saturacion: {
    campo: 'saturacion',
    codigoParametro: 'SATO2',
    nombre: 'Sat. O₂',
    unidad: '%',
    decimales: 0,
    minFallback: 60,
    maxFallback: 100,
  },
  fc: {
    campo: 'fc',
    codigoParametro: 'FC',
    nombre: 'FC',
    unidad: 'lpm',
    decimales: 0,
    minFallback: 20,
    maxFallback: 300,
  },
  fr: {
    campo: 'fr',
    codigoParametro: 'FR',
    nombre: 'FR',
    unidad: 'rpm',
    decimales: 0,
    minFallback: 4,
    maxFallback: 100,
  },
  peso: {
    campo: 'peso',
    codigoParametro: 'PESO',
    nombre: 'Peso',
    unidad: 'kg',
    decimales: 1,
    minFallback: 0.3,
    maxFallback: 350.0,
  },
  talla: {
    campo: 'talla',
    codigoParametro: 'TALLA',
    nombre: 'Talla',
    unidad: 'cm',
    decimales: 1,
    minFallback: 20.0,
    maxFallback: 250.0,
  },
};

/**
 * Resuelve los límites admisibles priorizando el catálogo proveniente de base de datos.
 */
export function resolver_limites_signo_vital(
  campo: CampoSignoVital,
  parametrosCatalogo: readonly CatalogoParametroClinico[] = []
): LimitesSignoVital {
  const meta = METADATA_SIGNOS_VITALES[campo];
  if (!meta) {
    return { min: 0, max: 999, nombre: campo, unidad: '', decimales: 0 };
  }

  const param = parametrosCatalogo.find((p) => p.codigo === meta.codigoParametro);

  if (meta.codigoComponente && param?.componentes) {
    const comp = param.componentes.find((c: CatalogoComponenteClinico) => c.codigo === meta.codigoComponente);
    const minComp = comp?.puntaje_minimo != null ? Number(comp.puntaje_minimo) : null;
    const maxComp = comp?.puntaje_maximo != null ? Number(comp.puntaje_maximo) : null;

    if (minComp !== null || maxComp !== null) {
      return {
        min: minComp ?? meta.minFallback,
        max: maxComp ?? meta.maxFallback,
        nombre: comp?.nombre || meta.nombre,
        unidad: comp?.unidad_medida_nombre || meta.unidad,
        decimales: meta.decimales,
      };
    }
  }

  const minParam = param?.valor_minimo_admisible != null ? Number(param.valor_minimo_admisible) : null;
  const maxParam = param?.valor_maximo_admisible != null ? Number(param.valor_maximo_admisible) : null;

  return {
    min: minParam ?? meta.minFallback,
    max: maxParam ?? meta.maxFallback,
    nombre: param?.nombre || meta.nombre,
    unidad: param?.unidad_medida_nombre || meta.unidad,
    decimales: param?.cantidad_decimales ?? meta.decimales,
  };
}

/**
 * Valida un valor frente a los límites admisibles y retorna el mensaje explicativo.
 */
export function validar_rango_signo_vital(
  campo: CampoSignoVital,
  valor: unknown,
  parametrosCatalogo: readonly CatalogoParametroClinico[] = []
): string {
  if (valor === null || valor === undefined || String(valor).trim() === '') {
    return '';
  }

  const valorNormalizado = String(valor).trim().replace(',', '.');
  const num = Number(valorNormalizado);
  if (Number.isNaN(num)) {
    return 'Debe ser un número válido.';
  }

  const limites = resolver_limites_signo_vital(campo, parametrosCatalogo);

  if (num < limites.min || num > limites.max) {
    const minStr = limites.decimales > 0 ? limites.min.toFixed(limites.decimales) : String(limites.min);
    const maxStr = limites.decimales > 0 ? limites.max.toFixed(limites.decimales) : String(limites.max);
    return `${limites.nombre} debe estar entre ${minStr} y ${maxStr} ${limites.unidad}.`;
  }

  return '';
}

/**
 * Formatea el rango numérico admisible para ser utilizado en placeholders y tooltips.
 */
export function formatear_placeholder_rango(
  campo: CampoSignoVital,
  parametrosCatalogo: readonly CatalogoParametroClinico[] = []
): string {
  const lim = resolver_limites_signo_vital(campo, parametrosCatalogo);
  const minStr = lim.decimales > 0 ? lim.min.toFixed(lim.decimales) : String(lim.min);
  const maxStr = lim.decimales > 0 ? lim.max.toFixed(lim.decimales) : String(lim.max);
  return `${minStr} - ${maxStr}`;
}

/**
 * Valida la consistencia fisiológica entre Presión Arterial Sistólica y Diastólica.
 */
export function validar_consistencia_presion_arterial(
  pas: unknown,
  pad: unknown
): string {
  if (
    pas !== null &&
    pas !== undefined &&
    String(pas).trim() !== '' &&
    pad !== null &&
    pad !== undefined &&
    String(pad).trim() !== ''
  ) {
    const pasNum = Number(pas);
    const padNum = Number(pad);
    if (!Number.isNaN(pasNum) && !Number.isNaN(padNum) && pasNum <= padNum) {
      return 'PAS debe ser mayor que PAD.';
    }
  }
  return '';
}

function limpiar_numero(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }

  const parsed = Number(String(value ?? '').replace(/,/g, '').trim());
  return Number.isFinite(parsed) ? parsed : 0;
}

function a_mayusculas(value: unknown): string {
  return String(value ?? '').trim().toUpperCase();
}

function resolver_color_alerta_vital(nombre_color: string): PaletteColor | null {
  const color = a_mayusculas(nombre_color);
  if (color === 'ROJO') return 'danger';
  if (color === 'VERDE') return 'success';
  if (color === 'AMARILLO' || color === 'NARANJA') return 'warning';
  if (color === 'AZUL') return 'primary';
  return null;
}

export function temperature_status(valor: unknown, edad?: number): PaletteColor {
  const numero = Number(limpiar_numero(valor).toFixed(2));

  if (numero === 0) return 'secondary';
  if (edad !== undefined && edad < 1 && numero >= 38.0) return 'danger';
  if (numero < 35.0 || numero > 39.0) return 'danger';
  if (numero >= 36.0 && numero <= 37.9) return 'success';

  return 'warning';
}

export function heart_rate_status(valor: unknown, edad?: number): PaletteColor {
  const numero = Number(limpiar_numero(valor).toFixed(0));

  if (numero === 0) return 'secondary';

  if (edad !== undefined) {
    if (edad < 1) {
      if (numero < 90 || numero > 180) return 'danger';
      if (numero >= 110 && numero <= 160) return 'success';
      return 'warning';
    }
    if (edad >= 1 && edad <= 2) {
      if (numero < 85 || numero > 165) return 'danger';
      if (numero >= 100 && numero <= 150) return 'success';
      return 'warning';
    }
    if (edad >= 3 && edad <= 5) {
      if (numero < 80 || numero > 155) return 'danger';
      if (numero >= 95 && numero <= 140) return 'success';
      return 'warning';
    }
    if (edad >= 6 && edad <= 12) {
      if (numero < 70 || numero > 135) return 'danger';
      if (numero >= 80 && numero <= 120) return 'success';
      return 'warning';
    }
    if (edad >= 13 && edad <= 17) {
      if (numero < 50 || numero > 120) return 'danger';
      if (numero >= 60 && numero <= 100) return 'success';
      return 'warning';
    }
  }

  if (numero <= 40 || numero >= 130) return 'danger';
  if (numero >= 60 && numero <= 100) return 'success';

  return 'warning';
}

export function respiratory_rate_status(valor: unknown, edad?: number): PaletteColor {
  const numero = Number(limpiar_numero(valor).toFixed(0));

  if (numero === 0) return 'secondary';

  if (edad !== undefined) {
    if (edad < 1) {
      if (numero < 25 || numero > 50) return 'danger';
      if (numero >= 30 && numero <= 40) return 'success';
      return 'warning';
    }
    if (edad >= 1 && edad <= 2) {
      if (numero < 20 || numero > 45) return 'danger';
      if (numero >= 25 && numero <= 35) return 'success';
      return 'warning';
    }
    if (edad >= 3 && edad <= 5) {
      if (numero < 20 || numero > 40) return 'danger';
      if (numero >= 25 && numero <= 30) return 'success';
      return 'warning';
    }
    if (edad >= 6 && edad <= 12) {
      if (numero < 15 || numero > 35) return 'danger';
      if (numero >= 20 && numero <= 25) return 'success';
      return 'warning';
    }
    if (edad >= 13 && edad <= 17) {
      if (numero < 12 || numero > 28) return 'danger';
      if (numero >= 15 && numero <= 20) return 'success';
      return 'warning';
    }
  }

  if (numero <= 8 || numero >= 30) return 'danger';
  if (numero >= 12 && numero <= 20) return 'success';

  return 'warning';
}

export function systolic_status(valor: unknown, edad?: number): PaletteColor {
  const numero = Number(limpiar_numero(valor).toFixed(0));

  if (numero === 0) return 'secondary';

  if (edad !== undefined && edad < 18) {
    const pas_minima = Math.max(60, 70 + 2 * Math.min(edad, 10));
    if (numero < pas_minima || numero >= 140) return 'danger';
    if (numero >= pas_minima + 10 && numero <= 120) return 'success';
    return 'warning';
  }

  if (numero < 90 || numero >= 180) return 'danger';
  if (numero >= 100 && numero <= 139) return 'success';

  return 'warning';
}

export function diastolic_status(valor: unknown, edad?: number): PaletteColor {
  const numero = Number(limpiar_numero(valor).toFixed(0));

  if (numero === 0) return 'secondary';

  if (edad !== undefined && edad < 18) {
    if (numero < 40 || numero >= 90) return 'danger';
    if (numero >= 50 && numero <= 80) return 'success';
    return 'warning';
  }

  if (numero < 50 || numero >= 120) return 'danger';
  if (numero >= 60 && numero <= 89) return 'success';

  return 'warning';
}

export function saturation_status(valor: unknown): PaletteColor {
  const numero = Number(limpiar_numero(valor).toFixed(0));

  if (numero === 0) return 'secondary';
  if (numero < 92) return 'danger';
  if (numero >= 95) return 'success';

  return 'warning';
}

export function abdominal_perimeter_status(valor: unknown, sexo: string): PaletteColor {
  const numero = Number(limpiar_numero(valor).toFixed(0));
  const sexo_normalizado = a_mayusculas(sexo);

  if (numero === 0) {
    return 'secondary';
  }

  if (sexo_normalizado === 'F' || sexo_normalizado === 'FEMENINO') {
    if (numero >= 88) return 'danger';
    if (numero < 80) return 'success';
    return 'warning';
  }

  if (numero >= 102) return 'danger';
  if (numero < 94) return 'success';

  return 'warning';
}

export function imc_status(valor: unknown): PaletteColor {
  const numero = Number(limpiar_numero(valor).toFixed(2));

  if (numero === 0) return 'secondary';
  if (numero < 18.5 || numero >= 30) return 'danger';
  if (numero >= 18.5 && numero < 25) return 'success';

  return 'warning';
}

export function imc_descripcion(valor: unknown): string {
  const numero = Number(limpiar_numero(valor).toFixed(2));

  if (numero === 0) return '';
  if (numero < 18.5) return 'Bajo peso';
  if (numero < 25) return 'Peso normal';
  if (numero < 30) return 'Sobrepeso';
  if (numero < 35) return 'Obesidad grado I';
  if (numero < 40) return 'Obesidad grado II';

  return 'Obesidad grado III';
}

export function calculate_imc(peso: unknown, talla: unknown): number {
  const peso_numero = Number(limpiar_numero(peso).toFixed(2));
  const talla_numero = Number(limpiar_numero(talla).toFixed(2));

  if (!peso_numero || !talla_numero) {
    return 0;
  }

  const talla_en_metros = talla_numero / 100;
  return Number((peso_numero / (talla_en_metros * talla_en_metros)).toFixed(2));
}

export function estado_desde_maestro(
  codigo: string,
  raw_value: string,
  edad: number,
  parametros_clinicos: readonly CatalogoParametroClinico[],
): PaletteColor | null {
  if (raw_value.trim() === '') return 'secondary';

  const value = Number(raw_value);
  if (!Number.isFinite(value)) return 'secondary';

  const parametro = parametros_clinicos.find((item) => item.codigo === codigo);

  const rango_normal = parametro?.rangos_normales?.find(
    (rango) =>
      (rango.edad_minima === null || edad >= rango.edad_minima) &&
      (rango.edad_maxima === null || edad <= rango.edad_maxima) &&
      (rango.valor_minimo === null || value >= rango.valor_minimo) &&
      (rango.valor_maximo === null || value <= rango.valor_maximo),
  );
  if (rango_normal) {
    return 'success';
  }

  const alerta = parametro?.niveles_alerta.find(
    (item) =>
      (item.valor_minimo === null || value >= item.valor_minimo) &&
      (item.valor_maximo === null || value <= item.valor_maximo),
  );
  if (!alerta) return null;

  const color_alerta = resolver_color_alerta_vital(alerta.color ?? '');
  if (color_alerta) return color_alerta;

  const severidad = a_mayusculas(alerta.severidad ?? '');
  if (severidad === 'ALTA') return 'danger';
  if (severidad === 'MEDIA') return 'warning';
  if (severidad === 'BAJA') return 'success';

  return alerta.genera_alerta ? 'warning' : 'success';
}

