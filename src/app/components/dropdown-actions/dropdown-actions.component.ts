import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  Renderer2,
  signal,
  viewChild,
} from '@angular/core';
import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import type { ConnectedPosition } from '@angular/cdk/overlay';
import type {
  ButtonVariant,
  ComponentSize,
  PaletteColor,
  TableRowAction,
} from '../../interfaces/util.interface';

/** Table-independent values; table predicates must be resolved by the caller. */
export interface DropdownAction extends Pick<TableRowAction<never>, 'id' | 'icon' | 'color' | 'title'> {
  label: string;
  visible?: boolean;
  disabled?: boolean;
  /** Inserts a separator before this action, except when it is the first visible action. */
  separator?: boolean;
}

@Component({
  selector: 'app-dropdown-actions',
  standalone: true,
  imports: [CdkMenu, CdkMenuItem, CdkMenuTrigger],
  templateUrl: './dropdown-actions.component.html',
  styleUrls: ['../button/button.component.scss', './dropdown-actions.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DropdownActionsComponent {
  readonly icon = input('fa-solid fa-gear');
  readonly texto = input('');
  readonly color = input<PaletteColor>('fap');
  readonly size = input<ComponentSize>('sm');
  readonly variant = input<ButtonVariant>('outline');
  readonly show_arrow = input(true);
  readonly disabled = input(false);
  readonly title = input('Acciones');
  readonly aria_label = input('Acciones');
  readonly align = input<'start' | 'end'>('end');
  readonly actions = input.required<readonly DropdownAction[]>();
  readonly menu_title = input('');
  readonly menu_width = input('');
  readonly action = output<DropdownAction>();

  protected readonly trigger = viewChild(CdkMenuTrigger);
  private readonly opened = signal(false);
  protected readonly is_open = this.opened.asReadonly();
  protected readonly visible_actions = computed(() => this.actions().filter(action => action.visible !== false));
  protected readonly trigger_disabled = computed(() => this.disabled() || this.visible_actions().length === 0);
  protected readonly button_classes = computed(() => [
    'btn app-button dropdown-actions-trigger',
    `app-button--${this.variant()}`,
    `app-button--${this.color()}`,
    `app-button--${this.size()}`,
  ].join(' '));
  protected readonly positions = computed<ConnectedPosition[]>(() => {
    const preferred = this.align();
    const alternate = preferred === 'end' ? 'start' : 'end';
    return [preferred, alternate].flatMap(alignment => [
      { originX: alignment, overlayX: alignment, originY: 'bottom', overlayY: 'top', offsetY: 4 },
      { originX: alignment, overlayX: alignment, originY: 'top', overlayY: 'bottom', offsetY: -4 },
    ] as ConnectedPosition[]);
  });

  constructor() {
    const renderer = inject(Renderer2);
    const destroy_ref = inject(DestroyRef);
    // Capture also covers overflow containers that do not declare cdkScrollable.
    // Closing avoids a detached trigger/menu when an arbitrary ancestor scrolls.
    const stop_scroll = renderer.listen('document', 'scroll', (event: Event) => {
      const menu_element = this.trigger()?.getMenu()?.nativeElement;
      if (menu_element?.contains(event.target as Node)) {
        return;
      }
      this.trigger()?.close();
    }, { capture: true, passive: true });
    destroy_ref.onDestroy(stop_scroll);

    effect(() => {
      if (this.trigger_disabled()) {
        this.trigger()?.close();
      }
    });
  }

  protected set_open(opened: boolean): void {
    this.opened.set(opened);
  }

  protected select_action(action: DropdownAction): void {
    if (this.trigger_disabled() || action.disabled || !this.visible_actions().includes(action)) {
      return;
    }
    this.action.emit(action);
  }
}
