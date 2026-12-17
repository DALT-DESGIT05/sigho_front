import { ChangeDetectionStrategy,Component,computed,input, output,viewChild} from '@angular/core';
import { PatientSummaryComponent,PatientSummaryData} from '../../../../../components/patient-summary/patient-summary.component';
import { FichaAfiliadoComponent} from '../../../../../components/ficha-afiliado/ficha-afiliado.component';
import { ModalActualizarContactoComponent,TipoContacto,ContactoActualizado} from '../../../../../components/modal-actualizar-contacto/modal-actualizar-contacto.component';
import { Ficha_afiliado} from '../../../../../interfaces/citas/afiliado.interface';

@Component({
  selector: 'app-datos-paciente',
  standalone: true,
  imports:[
            PatientSummaryComponent,
            FichaAfiliadoComponent,
            ModalActualizarContactoComponent
          ],
  templateUrl: './datos-paciente.component.html',
  styleUrl: './datos-paciente.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DatosPacienteComponent {


  readonly paciente = input.required<PatientSummaryData>();
  readonly personaId = input.required<number>();
  readonly contactoActualizado = output<ContactoActualizado>();
  private readonly modalContacto =viewChild.required(ModalActualizarContactoComponent);
  private readonly modalFichaAfiliado =viewChild.required(FichaAfiliadoComponent);
  readonly datosAfiliado = computed<Ficha_afiliado>(() => {

    const paciente = this.paciente();

    return {
      cod_afiliado: '1001001',
      nombres: 'MARÍA ELENA',
      apellido_paterno: 'RAMÍREZ',
      apellido_materno: 'LÓPEZ',
      historia: String(paciente.historia ?? ''),
      dni: String(paciente.dni ?? ''),
      sexo: paciente.sexo || null,
      edad: 74,
      fecha_nacimiento: '15/06/1952',
      grupo_sanquineo:paciente.grupo_sanguineo || paciente.grupo_sanquineo ||null,
      telefono: paciente.celular || paciente.telefono || null,
      telefonos: [],
      correo: paciente.email || null,
      situacion: paciente.situacion || '',
      condicion_especial: paciente.condicion_especial || null,
      parentesco: paciente.es_titular ? 'TITULAR': 'DEPENDIENTE',
      tipo_asegurado: paciente.tipo_asegurado || null,
      plan_salud: paciente.plan || null,
      upss_atencion: paciente.upss_atencion || null,
      es_titular: paciente.es_titular ?? false,
      nombre_titular: paciente.nombre_titular || null,
      grado_titular: 'TSP',
      unidad: 'MIDEF'
    };
  });

  // ==========================================
  // CONSULTAR DATOS DEL AFILIADO
  // ==========================================

  abrirFichaAfiliado(): void {
    this.modalFichaAfiliado().abrir();
  }

  // ==========================================
  // ACTUALIZAR DATOS DE CONTACTO
  // ==========================================

  abrirModalContacto(tipo: TipoContacto): void {

    const paciente = this.paciente();
    const valorActual = tipo === 'celular' ? paciente.celular || paciente.telefono || null: paciente.email || null;
    this.modalContacto().abrir(tipo,this.personaId(), valorActual);
  }

  actualizarContacto(datos: ContactoActualizado): void {

    if (datos.persona_id !== this.personaId()) {
      return;
    }

    this.contactoActualizado.emit(datos);
  }
}
