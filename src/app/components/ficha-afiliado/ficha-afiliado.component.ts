import { ChangeDetectionStrategy,Component,DestroyRef,effect,inject,input,output,signal,viewChild} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import { AfiliadoService } from '../../services/citas/afiliado.service';
import { Ficha_afiliado } from '../../interfaces/citas/afiliado.interface';
import { PaletteColor } from '../../interfaces/util.interface';
import { PatientIdentityComponent } from '../patient-identity/patient-identity.component';
import { SummaryCardComponent } from '../summary-card/summary-card.component';
import { SummaryCardGroupComponent } from '../summary-card-group/summary-card-group.component';
import { ButtonComponent } from '../button/button.component';
import { ModalComponent } from '../modal/modal.component';
import { FieldsetComponent } from '../fieldset/fieldset.component';
import { BadgeComponent } from '../badge/badge.component';

@Component({
  selector: 'app-ficha-afiliado',
  standalone: true,
  imports:[
            PatientIdentityComponent,
            SummaryCardComponent,
            SummaryCardGroupComponent,
            ButtonComponent,
            ModalComponent,
            FieldsetComponent,
            BadgeComponent
          ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ficha-afiliado.component.html',
  styleUrl: './ficha-afiliado.component.scss'
})
export class FichaAfiliadoComponent {

  private readonly afiliadoService = inject(AfiliadoService);
  private readonly destroyRef = inject(DestroyRef);
  private peticionFicha?: Subscription;
  readonly modalFicha =viewChild.required<ModalComponent>('modalFicha');
  readonly cod_afiliado = input<string>('');
  readonly variant = input<'default' | 'clinical'>('default');
  readonly datos = input<Ficha_afiliado | null>(null);
  readonly cerrar = output<void>();
  readonly ficha = signal<Ficha_afiliado | null>(null);
  readonly cargando = signal(false);
  readonly error = signal('');


  constructor() {
    effect(() => {
      const datos = this.datos();
      const codigo = this.cod_afiliado();

      // Prioridad: datos proporcionados por el padre
      if (datos) {
        this.peticionFicha?.unsubscribe();

        this.ficha.set(datos);
        this.cargando.set(false);
        this.error.set('');

        return;
      }

      // Funcionamiento original
      if (codigo) {
        this.obtenerFicha(codigo);
        return;
      }

      this.peticionFicha?.unsubscribe();
      this.ficha.set(null);
      this.cargando.set(false);
      this.error.set('');
    });
  }

  // ==========================================
  // OBTENER FICHA DESDE EL SERVICIO
  // ==========================================

  obtenerFicha(codigo: string): void {

    this.peticionFicha?.unsubscribe();

    this.cargando.set(true);
    this.error.set('');
    this.ficha.set(null);

    this.peticionFicha = this.afiliadoService.ficha_afiliado(codigo)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.ficha.set(response.data);
          this.cargando.set(false);
          this.modalFicha().open();
        },
        error: () => {
          this.error.set('No se pudo obtener la ficha del paciente.');
          this.cargando.set(false);
        }
      });
  }

  // ==========================================
  // APERTURA MANUAL DEL MODAL
  // ==========================================

  abrir(): void {

    const datos = this.datos();

    // DATOS LOCALES / MOCK
    if (datos) {

      this.peticionFicha?.unsubscribe();
      this.ficha.set(datos);
      this.cargando.set(false);
      this.error.set('');
      this.modalFicha().open();

      return;
    }

    // DATOS REALES / BACKEND
    const codigo = this.cod_afiliado();

    if (codigo) {
      this.obtenerFicha(codigo);
    }
  }

  // ==========================================
  // CERRAR FICHA
  // ==========================================

  cerrarFicha(): void {
    this.cerrar.emit();
  }

  // ==========================================
  // NOMBRE COMPLETO
  // ==========================================

  nombreCompleto(paciente: Ficha_afiliado): string {
    return [
      paciente.apellido_paterno,
      paciente.apellido_materno,
      paciente.nombres
    ]
      .filter(Boolean)
      .join(' ');
  }

  // ==========================================
  // VALIDAR TITULAR
  // ==========================================

  esTitular(paciente: Ficha_afiliado): boolean {

    if (typeof paciente.es_titular === 'boolean') {
      return paciente.es_titular;
    }

    return paciente.parentesco ?.trim().toUpperCase() === 'TITULAR';
  }

  // ==========================================
  // FORMATEAR TELÉFONOS
  // ==========================================

  obtenerTelefonos(paciente: Ficha_afiliado): string {

    const telefonos = [...new Set(
        (paciente.telefonos ?? [])
          .map(telefono => telefono.trim())
          .filter(Boolean)
      )
    ];

    return telefonos.length ? telefonos.join(' / '): paciente.telefono || 'No registrado';
  }

  // ==========================================
  // COLOR DE SITUACIÓN
  // ==========================================

  colorSituacion(situacion: string): PaletteColor {

    const estado = situacion.trim().toUpperCase();

    if (['ACTIVO', 'VIGENTE'].includes(estado)) {
      return 'success';
    }

    if (
      ['INACTIVO', 'DESAFILIADO', 'SUSPENDIDO', 'RETIRO']
        .includes(estado)
    ) {
      return 'danger';
    }

    return 'warning';
  }
}
