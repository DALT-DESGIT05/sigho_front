import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AsignacionMedicosComponent } from './asignacion-medicos.component';

describe('AsignacionMedicosComponent', () => {
  let component: AsignacionMedicosComponent;
  let fixture: ComponentFixture<AsignacionMedicosComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AsignacionMedicosComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AsignacionMedicosComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
