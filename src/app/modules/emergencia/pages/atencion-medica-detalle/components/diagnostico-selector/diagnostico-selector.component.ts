import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { ButtonComponent } from '../../../../../../components/button/button.component';
import { SelectComponent, SelectOption, SelectValue } from '../../../../../../components/select/select.component';
import { Diagnostico } from '../../../../../../interfaces/emergencia/diagnostico.interface';

@Component({
  selector: 'app-diagnostico-selector',
  standalone: true,
  imports: [CommonModule, ButtonComponent, SelectComponent],
  template: `
    <div class="d-flex align-items-center gap-2">
      <div class="flex-grow-1 min-w-0">
        <app-select
          [id]="selectId()"
          class="w-100"
          [requerido]="requerido() && seleccionadosIds().length === 0"
          [placeholder]="placeholder()"
          [options]="opciones()"
          [showEmptyOption]="true"
          [emptyOptionLabel]="placeholder()"
          size="sm"
          [disabled]="disabled()"
          [selectedValue]="selectorValue()"
          (selectedValueChange)="agregar($event)"
        />
      </div>
      <app-button
        action="create"
        color="indigo"
        variant="outline"
        size="sm"
        [soloIcono]="true"
        title="Registrar nuevo diagnóstico"
        ariaLabel="Registrar nuevo diagnóstico"
        [disabled]="disabled()"
        (clicked)="abrirModalDiagnostico.emit()"
      />
    </div>

    @if (seleccionados().length > 0) {
      <div class="dx-selector-tags">
        @for (dx of seleccionados(); track dx.diagnostico_id) {
          <span
            class="dx-selector-tag"
            [class.dx-selector-tag--secondary]="
              dx.clasificacion_codigo?.toUpperCase() !== 'PRI' &&
              dx.clasificacion_nombre?.trim().toUpperCase() !== 'PRINCIPAL'
            "
          >
            <strong>{{ dx.codigo }}</strong>
            <span>{{ dx.descripcion }}</span>
            @if (dx.clasificacion_nombre) {
              <small>({{ dx.clasificacion_nombre }})</small>
            }
            <button
              type="button"
              class="btn-close"
              aria-label="Quitar diagnóstico"
              [disabled]="disabled()"
              (click)="quitar(dx.diagnostico_id)"
            ></button>
          </span>
        }
      </div>
    }
  `,
  styles: [`
    .dx-selector-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 0.375rem;
      margin-top: 0.5rem;
    }

    .dx-selector-tag {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      padding: 0.25rem 0.5rem;
      border-radius: 999px;
      background-color: #dbeafe;
      color: #1e40af;
      font-size: 0.75rem;
      line-height: 1.2;

      &--secondary {
        background-color: #f3f4f6;
        color: #374151;
      }

      .btn-close {
        font-size: 0.6rem;
        padding: 0.15rem;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DiagnosticoSelectorComponent {
  readonly selectId = input('diagnostico-selector');
  readonly diagnosticos = input<readonly Diagnostico[]>([]);
  readonly seleccionadosIds = input<readonly number[]>([]);
  readonly disabled = input(false);
  readonly requerido = input(false);
  readonly placeholder = input('-- Agregar diagnóstico --');

  readonly seleccionadosIdsChange = output<number[]>();
  readonly abrirModalDiagnostico = output<void>();

  readonly selectorValue = signal<SelectValue | null>(null);

  readonly opciones = computed<SelectOption[]>(() => {
    const seleccionados = new Set(this.seleccionadosIds());
    return this.diagnosticos()
      .filter((dx) => !seleccionados.has(dx.diagnostico_id))
      .map((dx) => ({
        value: dx.diagnostico_id,
        label: `${dx.codigo} - ${dx.descripcion}${dx.clasificacion_nombre ? ` (${dx.clasificacion_nombre})` : ''}`,
      }));
  });

  readonly seleccionados = computed<Diagnostico[]>(() => {
    const ids = new Set(this.seleccionadosIds());
    return this.diagnosticos().filter((dx) => ids.has(dx.diagnostico_id));
  });

  agregar(valor: SelectValue | null): void {
    const id = Number(valor);
    if (!Number.isFinite(id) || id <= 0) {
      this.selectorValue.set(null);
      return;
    }
    const actuales = this.seleccionadosIds();
    if (!actuales.includes(id)) {
      this.seleccionadosIdsChange.emit([...actuales, id]);
    }
    this.selectorValue.set(null);
  }

  quitar(diagnosticoId: number): void {
    this.seleccionadosIdsChange.emit(
      this.seleccionadosIds().filter((id) => id !== diagnosticoId),
    );
  }
}
