import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PesoTallaComponent } from './peso-talla.component';

describe('PesoTallaComponent', () => {
  let component: PesoTallaComponent;
  let fixture: ComponentFixture<PesoTallaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PesoTallaComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PesoTallaComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('actualiza los colores y el IMC al cambiar las mediciones', () => {
    component.paciente.set({ historia_clinica: '1', apellidos_nombres: 'Paciente', situacion: 'Activo', edad: 45 });
    expect(component.colorTemperatura()).toBe('secondary');
    component.formulario.patchValue({ temperatura: 37, presion_sistolica: 120, frecuencia_cardiaca: 75, peso: 70, talla: 170 });
    expect(component.colorTemperatura()).toBe('success');
    expect(component.colorSistolica()).toBe('success');
    expect(component.imc()).toBe(24.22);
    expect(component.colorImc()).toBe('success');
    component.formulario.patchValue({ temperatura: 38.5, presion_sistolica: 190, peso: 90 });
    expect(component.colorTemperatura()).toBe('warning');
    expect(component.colorSistolica()).toBe('danger');
    expect(component.colorImc()).toBe('danger');
    component.formulario.reset();
    expect(component.colorTemperatura()).toBe('secondary');
    expect(component.colorImc()).toBe('secondary');
  });

  it('no aplica rangos por edad cuando se desconoce la edad', () => {
    component.paciente.set({ historia_clinica: '1', apellidos_nombres: 'Paciente', situacion: 'Activo' });
    component.formulario.patchValue({ temperatura: 37, frecuencia_cardiaca: 75, peso: 70, talla: 170 });
    expect(component.colorTemperatura()).toBe('secondary');
    expect(component.colorFrecuenciaCardiaca()).toBe('secondary');
    expect(component.colorImc()).toBe('secondary');
  });
});
