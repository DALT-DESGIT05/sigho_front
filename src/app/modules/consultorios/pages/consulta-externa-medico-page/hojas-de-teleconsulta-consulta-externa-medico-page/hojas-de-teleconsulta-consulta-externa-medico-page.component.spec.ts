import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { AccionesPacienteCitadoComponent } from '../../../components/consulta-externa-enfermera-page/acciones_paciente_citado/acciones-paciente-citado.component';
import { HojasDeTeleconsultaConsultaExternaMedicoPageComponent } from './hojas-de-teleconsulta-consulta-externa-medico-page.component';

describe('HojasDeTeleconsultaConsultaExternaMedicoPageComponent', () => {
  let component: HojasDeTeleconsultaConsultaExternaMedicoPageComponent;
  let fixture: ComponentFixture<HojasDeTeleconsultaConsultaExternaMedicoPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HojasDeTeleconsultaConsultaExternaMedicoPageComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(HojasDeTeleconsultaConsultaExternaMedicoPageComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('reuses the medical teleconsultation actions without delegating pending actions to the page', async () => {
    const paciente = {
      id: 1,
      hora: '08:00',
      numero_registro: '1',
      tipo: 'N',
      historia_clinica: 'HC1',
      apellidos_nombres: 'Paciente de prueba',
      situacion: 'Reservada',
      pago: 'Pagado',
      asistio: null,
      mostrar_acciones: true,
    };
    component.pacientes.set([paciente, { ...paciente, id: 2, mostrar_acciones: false }]);
    await fixture.whenStable();
    const hijos = fixture.debugElement.queryAll(By.directive(AccionesPacienteCitadoComponent));
    expect(hijos.length).toBe(1);
    const hijo = hijos[0].componentInstance as AccionesPacienteCitadoComponent;
    expect(hijo.paciente()).toBe(paciente);
    expect(hijo.perfil()).toBe('medico');
    expect(hijo.modalidad()).toBe('teleconsulta');
    expect(hijo.acciones().map((accion) => accion.id)).toEqual([
      'ordenes', 'receta', 'laboratorio', 'hoja_atencion', 'subir_hoja_atencion',
    ]);
    const emitir_accion = vi.spyOn(hijo.action, 'emit');
    for (const accion of hijo.acciones().filter((item) => item.id !== 'ordenes')) {
      hijo.seleccionarAccion(accion);
    }
    expect(emitir_accion).not.toHaveBeenCalled();
  });
});
