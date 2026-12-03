import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OrdenesPacienteComponent } from './ordenes-paciente.component';

describe('OrdenesPacienteComponent', () => {
  let component: OrdenesPacienteComponent;
  let fixture: ComponentFixture<OrdenesPacienteComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OrdenesPacienteComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(OrdenesPacienteComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
