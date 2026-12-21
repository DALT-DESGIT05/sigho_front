import { ChangeDetectionStrategy,Component,computed,inject,signal, viewChild} from '@angular/core';
import { MenuFlotanteComponent } from '../../../../components/menu-flotante/menu-flotante.component';
import { MenuFlotanteOption } from '../../../../components/menu-flotante/menu-flotante-option.interface';
import { TabsComponent } from '../../../../components/tabs/tabs.component';
import { PatientSummaryData } from '../../../../components/patient-summary/patient-summary.component';
import { ContactoActualizado } from '../../../../components/modal-actualizar-contacto/modal-actualizar-contacto.component';
import { DatosPacienteComponent } from '../../components/atencion-medica/datos-paciente/datos-paciente.component';
import { EnfermedadActualComponent } from '../../components/atencion-medica/pestanas-clinicas/enfermedad-actual/enfermedad-actual.component';
import { EvaluacionComponent } from '../../components/atencion-medica/pestanas-clinicas/evaluacion/evaluacion.component';
import { DiagnosticosProcedimientosComponent } from '../../components/atencion-medica/pestanas-clinicas/diagnosticos-procedimientos/diagnosticos-procedimientos.component';
import { ActivatedRoute, Router } from '@angular/router';
import { AlertDialogComponent } from '../../../../components/alert-dialog/alert-dialog.component';

@Component({
  selector: 'app-atencion-medica-page',
  standalone: true,
  imports: [
    MenuFlotanteComponent,DiagnosticosProcedimientosComponent,AlertDialogComponent,
    TabsComponent,
    DatosPacienteComponent,
    EnfermedadActualComponent,
    EvaluacionComponent
],
  templateUrl: './atencion-medica-page.component.html',
  styleUrl: './atencion-medica-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AtencionMedicaPageComponent {

  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly alerta = viewChild.required(AlertDialogComponent);

  // ==========================================
  // CONTEXTO DEL PACIENTE
  // TEMPORAL: DATOS FICTICIOS
  // ==========================================

  readonly personaId = signal<number>(1001);
  readonly paciente = signal<PatientSummaryData>({
    paciente: 'RAMÍREZ LÓPEZ MARÍA ELENA',
    historia: '100246',
    edad: 74,
    sexo: 'FEMENINO',
    grupo_sanguineo: 'O+',
    dni: '47896521',
    celular: '956123478',
    email: 'maria.ramirez@example.com',
    situacion: 'EN RETIRO',
    condicion_especial: 'DISCAPACITADO',
    es_titular: true,
    tipo_asegurado: 'IAFAS-FOSFAP',
    plan: 'TITULAR',
    upss_atencion: 'CONSULTA EXTERNA'
  });

  // ==========================================
  // ESTADO DE NAVEGACIÓN
  // ==========================================

  readonly tabActiva = signal<string>('enfermedad-actual');
  readonly accionActiva = signal<string | null>(null);
  readonly mostrarPestanas = computed(() => this.accionActiva() === null);

  readonly tabsClinicas = [
    {
      id: 'enfermedad-actual',
      label: 'Enfermedad Actual'
    },
    {
      id: 'evaluacion',
      label: 'Evaluación'
    },
    {
      id: 'diagnosticos-procedimientos',
      label: 'Diagnósticos y Procedimiento'
    },
    {
      id: 'ordenes-medicas',
      label: 'Órdenes Médicas'
    },
    {
      id: 'interconsulta',
      label: 'Interconsulta'
    },
    {
      id: 'hospitalizacion',
      label: 'Hospitalización'
    },
    {
      id: 'receta-medica',
      label: 'Receta Médica'
    },
    {
      id: 'cronico',
      label: 'Crónico'
    }
  ];

  // ==========================================
  // ACCIONES CLÍNICAS
  // ==========================================

  readonly accionesClinicas: MenuFlotanteOption[] = [
    {
      id: 'antecedentes',
      label: 'Antecedentes',
      icon: 'fa-solid fa-clipboard-list'
    },
    {
      id: 'historial-medico',
      label: 'Historial médico',
      icon: 'fa-solid fa-clock-rotate-left'
    },
    {
      id: 'resultados',
      label: 'Resultados',
      icon: 'fa-solid fa-flask-vial'
    },
    {
      id: 'hoja-atencion',
      label: 'Hoja de atención',
      icon: 'fa-solid fa-file-medical'
    },
    {
      id: 'medicamentos-dispensados',
      label: 'Medicamentos dispensados',
      icon: 'fa-solid fa-pills'
    },
    {
      id: 'finalizar-atencion',
      label: 'Finalizar atención',
      icon: 'fa-solid fa-clipboard-check',
      variant: 'advertencia',
      posicion: 'inferior'
    }
  ];

  // ==========================================
  // ACTUALIZAR CONTEXTO DEL PACIENTE
  // ==========================================

  actualizarContacto(datos: ContactoActualizado): void {

    if (datos.persona_id !== this.personaId()) {
      return;
    }

    this.paciente.update(paciente => ({...paciente, ...(datos.tipo === 'celular'?
      {celular: datos.valor,telefono: datos.valor}:
      {email: datos.valor })
    }));
  }

  // ==========================================
  // NAVEGACIÓN ENTRE PESTAÑAS
  // ==========================================

  seleccionarTab(tabId: string): void {
    this.accionActiva.set(null);
    this.tabActiva.set(tabId);
  }

  // ==========================================
  // ACCIONES DEL MENÚ CLÍNICO
  // ==========================================

  seleccionarAccion(accionId: string): void {

    if (accionId === 'finalizar-atencion') {
      this.finalizarAtencion();
      return;
    }

    this.accionActiva.set(accionId);
  }

  volverAtencion(): void {
    this.accionActiva.set(null);
  }

  // ==========================================
  // FINALIZAR ATENCIÓN
  // ==========================================

  // ==========================================
// FINALIZAR ATENCIÓN
// ==========================================

  async finalizarAtencion(): Promise<void> {

    const confirmado = await this.alerta().open({
      tipo: 'confirm',
      diseno: 'centrado',
      variante: 'estandar',
      encabezado: 'SIGHO · CONFIRMACIÓN DEL SISTEMA',
      titulo: 'Finalizar atención',
      mensaje: '¿Está seguro de finalizar esta atención médica?',
      imagen: 'icono_de_aceptacion',
      texto_confirmar: 'Confirmar atención',
      texto_cancelar: 'Anular atención',
      color_confirmar: 'primary',
      color_cancelar: 'danger',
      variante_confirmar: 'solid',
      variante_cancelar: 'outline',
      mostrar_cancelar: true,
      cerrar_fuera: false,
      cerrar_escape: false,
      ancho: '400px'
    });

    if (!confirmado) {

    await this.alerta().open({
      tipo: 'error',
      diseno: 'centrado',
      variante: 'estandar',
      encabezado: 'SIGHO · CONFIRMACIÓN DEL SISTEMA',
      titulo: 'Atención anulada',
      mensaje: 'La atención fue cancelada.',
      imagen: 'icono_de_no_aceptacion',
      duracion: 2000,
      mostrar_confirmar: false,
      mostrar_cancelar: false,
      mostrar_progreso: true,
      cerrar_fuera: false,
      cerrar_escape: false
    });

    await this.router.navigate(
      ['../atencion-medico'],
      {
        relativeTo: this.route
      }
    );

    return;
  }

    // TEMPORAL: NAVEGACIÓN SIN VALIDACIONES CLÍNICAS

    await this.router.navigate(
      ['../atencion-medico'],
      {
        relativeTo: this.route
      }
    );

  }

    readonly edadPaciente = computed<number | undefined>(() => {
    const edad = this.paciente().edad;

    if (edad == null || String(edad).trim() === '') {
      return undefined;
    }

    const coincidencia = String(edad) .trim().match(/^(\d+)(?:\s*años?)?$/i);

    if (!coincidencia) {
      return undefined;
    }

    return Number(coincidencia[1]);

  });
}
