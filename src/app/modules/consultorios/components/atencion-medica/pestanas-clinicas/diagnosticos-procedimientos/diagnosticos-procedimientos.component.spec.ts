import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DiagnosticosProcedimientosComponent } from './diagnosticos-procedimientos.component';

describe('DiagnosticosProcedimientosComponent', () => {
  let component: DiagnosticosProcedimientosComponent;
  let fixture: ComponentFixture<DiagnosticosProcedimientosComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DiagnosticosProcedimientosComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(DiagnosticosProcedimientosComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
