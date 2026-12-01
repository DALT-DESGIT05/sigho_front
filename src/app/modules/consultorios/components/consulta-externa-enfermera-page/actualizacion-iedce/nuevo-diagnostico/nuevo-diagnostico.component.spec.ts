import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NuevoDiagnosticoComponent } from './nuevo-diagnostico.component';

describe('NuevoDiagnosticoComponent', () => {
  let component: NuevoDiagnosticoComponent;
  let fixture: ComponentFixture<NuevoDiagnosticoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NuevoDiagnosticoComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(NuevoDiagnosticoComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
