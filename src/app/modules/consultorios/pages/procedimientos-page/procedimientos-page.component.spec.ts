import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ProcedimientosPageComponent } from './procedimientos-page.component';

describe('ProcedimientosPageComponent', () => {
  let component: ProcedimientosPageComponent;
  let fixture: ComponentFixture<ProcedimientosPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProcedimientosPageComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ProcedimientosPageComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('actualiza el paciente consultado y conserva el cambio en la b?squeda', async () => {
    fixture.detectChanges();
    component.buscarPacientes('45678912').subscribe(pacientes => component.seleccionarPaciente(pacientes[0]));
    component.consultarPaciente();
    const alerta = component.alertDialog();
    expect(alerta).toBeDefined();
    vi.spyOn(alerta!, 'open').mockResolvedValue(true);

    await component.actualizarContacto({ persona_id: 2, tipo: 'correo', valor: 'otro@example.com' });
    expect(component.pacienteConsultado()?.email).toBe('juan.perez@example.com');
    await component.actualizarContacto({ persona_id: 1, tipo: 'correo', valor: 'nuevo@example.com' });
    expect(component.pacienteConsultado()?.email).toBe('nuevo@example.com');
    expect(component.pacienteSeleccionado()?.email).toBe('nuevo@example.com');
    expect(component.pacienteControl.value?.email).toBe('nuevo@example.com');
    component.buscarPacientes('45678912').subscribe(pacientes => expect(pacientes[0].email).toBe('nuevo@example.com'));
  });

});
