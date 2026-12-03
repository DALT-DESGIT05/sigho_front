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
});
