import type { PaletteColor } from './util.interface';

export interface ContadorRegistros {
  id: string | number;
  etiqueta: string;
  valor: number | string;
  color?: PaletteColor;
  icono?: string;
  indicador_circular?: boolean;
  visible?: boolean;
  tooltip?: string;
}
