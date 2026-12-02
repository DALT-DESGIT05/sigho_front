import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AccionesPacienteCitadoComponent } from './acciones-paciente-citado.component';

describe('AccionesPacienteCitadoComponent', () => {
  let component: AccionesPacienteCitadoComponent;
  let fixture: ComponentFixture<AccionesPacienteCitadoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AccionesPacienteCitadoComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AccionesPacienteCitadoComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('paciente', {
      historia_clinica: 'HC1',
      apellidos_nombres: 'Paciente de prueba',
      situacion: 'Reservada',
    });
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('handles pending nursing teleconsultation actions inside the child', () => {
    fixture.componentRef.setInput('modalidad', 'teleconsulta');
    fixture.detectChanges();
    const emitir_accion = vi.spyOn(component.action, 'emit');
    for (const accion of component.acciones().filter((item) => ['historia', 'receta'].includes(item.id))) {
      component.seleccionarAccion(accion);
    }
    expect(emitir_accion).not.toHaveBeenCalled();
  });
});
