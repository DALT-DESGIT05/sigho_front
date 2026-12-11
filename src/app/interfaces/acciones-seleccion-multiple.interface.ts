import type { ButtonAction, ButtonVariant, OutlineHover, TableRowAction } from './util.interface';

export interface AccionSeleccionMultiple extends Pick<TableRowAction<never>, 'id' | 'label' | 'icon' | 'color' | 'title' | 'iconOnly'> {
  label: string;
  action?: ButtonAction;
  variant?: ButtonVariant;
  outlineHover?: OutlineHover;
  visible?: boolean;
  disabled?: boolean;
  loading?: boolean;
}
