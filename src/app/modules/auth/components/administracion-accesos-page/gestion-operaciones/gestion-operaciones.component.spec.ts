import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GestionOperacionesComponent } from './gestion-operaciones.component';

describe('GestionOperacionesComponent', () => {
  let component: GestionOperacionesComponent;
  let fixture: ComponentFixture<GestionOperacionesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GestionOperacionesComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(GestionOperacionesComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
