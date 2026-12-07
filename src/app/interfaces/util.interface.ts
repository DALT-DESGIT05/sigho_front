export type PaletteColor =
  | 'primary'
  | 'danger'
  | 'success'
  | 'warning'
  | 'secondary'
  | 'info'
  | 'purple'
  | 'fuchsia'
  | 'indigo'
  | 'fap';

export type ComponentSize = 'xs' | 'sm' | 'md' | 'lg';
export type DateControlType = 'date' | 'datetime-local' | 'time' | 'month';

export type ButtonVariant = 'solid' | 'outline';
export type OutlineHover = 'fill' | 'border';
export type ButtonAction =
  | 'save'
  | 'update'
  | 'delete'
  | 'edit'
  | 'create'
  | 'cancel'
  | 'close'
  | 'exit'
  | 'search'
  | 'view'
  | 'print'
  | 'download'
  | 'send'
  | 'clear'
  | 'pdf'
  | 'excel';

export interface ButtonActionDefinition {
  text: string;
  icon: string;
  color: PaletteColor;
}

export type ModalSize =
  | 'sm'
  | 'md'
  | 'lg'
  | 'xl'
  |  'xxl'
  | 'fullscreen'
  | 'fullscreen-sm-down'
  | 'fullscreen-md-down'
  | 'fullscreen-lg-down'
  | 'fullscreen-xl-down';

export type TableColumnAlignment = 'start' | 'center' | 'end' | 'left' | 'right';
export type TableSize = 'xs' | 'sm' | 'md' | 'lg';

export interface TableHeaderCell {
  label: string;
  colspan?: number;
  rowspan?: number;
  cssClass?: string;
  align?: TableColumnAlignment;
}

export interface TableCellContext<T> {
  $implicit: T;
  value: unknown;
  column: TableColumn<T>;
  index: number;
}

export type TableCellGetter<T, TValue> = TValue | ((value: unknown, row: T) => TValue);

export interface TableBadgeColumn<T> {
  texto?: TableCellGetter<T, string>;
  clases?: TableCellGetter<T, string>;
  icon?: TableCellGetter<T, string>;
  title?: TableCellGetter<T, string>;
  size?: ComponentSize;
  width?: string;
}
/** Renderiza un app-status-circle dentro de cualquier celda de la tabla. */
export interface TableStatusCircleColumn<T> {
  clases?: TableCellGetter<T, PaletteColor>;
  title?: TableCellGetter<T, string>;
  size?: ComponentSize;
}

/** Renderiza un app-type-indicator-ordenes-medicas dentro de cualquier celda. */
export interface TableTypeIndicatorOrdenesMedicasColumn<T> {
  tipo?: TableCellGetter<T, string>;
  texto?: TableCellGetter<T, string>;
  codigoTipo?: TableCellGetter<T, string | number | null>;
  size?: ComponentSize;
}
/** Renderiza un app-progress-bars dentro de cualquier celda de la tabla. */
export interface TableProgressBarsColumn<T> {
  value?: TableCellGetter<T, number | string | undefined>;
  porcentaje?: TableCellGetter<T, number | string | undefined>;
  width?: TableCellGetter<T, string | number>;
  color?: TableCellGetter<T, PaletteColor | string>;
  clases?: TableCellGetter<T, string>;
  clasesBarra?: TableCellGetter<T, string>;
  ariaLabel?: TableCellGetter<T, string>;
  showValue?: TableCellGetter<T, boolean>;
  size?: ComponentSize;
}

export interface TableSelectOption {
  value: string | number | null;
  label: string;
  detail?: string;
  count?: number;
  icon?: string;
  image?: string;
  tone?: PaletteColor;
  disabled?: boolean;
}

export interface TableSelectColumn<T> {
  options: TableCellGetter<T, TableSelectOption[]>;
  value?: TableCellGetter<T, string | number | null>;
  placeholder?: string;
  disabled?: TableCellGetter<T, boolean>;
  size?: ComponentSize;
}

export interface TableBooleanColumn<T> {
  value?: TableCellGetter<T, boolean>;
  label?: TableCellGetter<T, string>;
  disabled?: TableCellGetter<T, boolean>;
  color?: PaletteColor;
  size?: ComponentSize;
  font_size?: string | number;
  bold?: boolean;
  hover?: boolean;
}

export interface TableRadioColumn<T> extends Omit<TableBooleanColumn<T>, 'value'> {
  value?: TableCellGetter<T, string | number | null>;
  checked?: TableCellGetter<T, boolean>;
  name?: string;
}

/** Renderiza un app-icon-link dentro de cualquier celda de la tabla. */
export interface TableIconLinkColumn<T> {
  texto?: TableCellGetter<T, string>;
  href?: TableCellGetter<T, string>;
  icon?: TableCellGetter<T, string>;
  iconPosition?: 'start' | 'end';
  color?: PaletteColor;
  size?: ComponentSize;
  animation?: 'none' | 'up' | 'down' | 'left' | 'right' | 'scale' | 'rotate';
  target?: '_self' | '_blank' | '_parent' | '_top';
  rel?: TableCellGetter<T, string>;
  title?: TableCellGetter<T, string>;
  ariaLabel?: TableCellGetter<T, string>;
  disabled?: TableCellGetter<T, boolean>;
  clases?: TableCellGetter<T, string>;
}

export interface TableColumn<T> {
  key: string;
  label?: string;
  icon?: string | ((value: unknown, row: T) => string);
  cssClass?: string;
  align?: TableColumnAlignment;
  headerCssClass?: string;
  formatter?: (value: unknown, row: T) => string;
  /** Renderiza un app-badge si la columna no tiene template. */
  badge?: TableBadgeColumn<T>;
  /** Renderiza un app-status-circle si la columna no tiene template. */
  statusCircle?: TableStatusCircleColumn<T>;
  /** Renderiza un app-type-indicator-ordenes-medicas si la columna no tiene template. */
  typeIndicatorOrdenesMedicas?: TableTypeIndicatorOrdenesMedicasColumn<T>;
  /** Renderiza un app-progress-bars si la columna no tiene template. */
  progressBars?: TableProgressBarsColumn<T>;
  /** Renderiza un app-select si la columna no tiene template. */
  select?: TableSelectColumn<T>;
  /** Renderiza un app-check dentro de la celda. */
  check?: TableBooleanColumn<T>;
  /** Renderiza un app-check-toggle dentro de la celda. */
  checkToggle?: TableBooleanColumn<T>;
  /** Renderiza un app-radio dentro de la celda. */
  radio?: TableRadioColumn<T>;
  /** Renderiza un app-icon-link dentro de la celda. */
  iconLink?: TableIconLinkColumn<T>;
  template?: TemplateRef<TableCellContext<T>>;
  /** Imagen que se muestra antes del valor de la celda. */
  image?: string;
  /** Tamaño de la imagen en píxeles. */
  imageSize?: number;
}

export interface TableRowAction<T> {
  id: string;
  action?: ButtonAction;
  label?: string;
  icon?: string;
  title?: string;
  cssClass?: string;
  color?: PaletteColor;
  variant?: ButtonVariant;
  iconOnly?: boolean;
  outlineHover?: OutlineHover;
  visible?: (row: T) => boolean;
  disabled?: (row: T) => boolean;
}

export interface TableActionEvent<T> {
  action: string;
  row: T;
}

export interface TableSelectChange<T> {
  column: TableColumn<T>;
  row: T;
  value: string | number | null;
  option: TableSelectOption | null;
}

export interface TableControlChange<T> {
  type: 'check' | 'checkToggle' | 'radio';
  column: TableColumn<T>;
  row: T;
  value: boolean | string | number | null;
}

export interface TableIconLinkClick<T> {
  column: TableColumn<T>;
  row: T;
  event: MouseEvent;
}

export type TableSelectionMode = 'none' | 'checkbox' | 'radio' | 'button';

export interface TableSelectionChange<T> {
  row?: T;
  selected?: boolean;
  selectedKeys: string[];
}

export interface TableSelectionTemplateContext<T> {
  $implicit?: T;
  selected: boolean;
  toggle: (selected: boolean | Event) => void;
}

export type DateInput = DateTime | string | Date | number | null | undefined;
export type DateDifferenceUnit = 'years' | 'months' | 'weeks' | 'days' | 'hours' | 'minutes' | 'seconds';
import type { TemplateRef } from '@angular/core';
import type { DateTime } from 'luxon';
