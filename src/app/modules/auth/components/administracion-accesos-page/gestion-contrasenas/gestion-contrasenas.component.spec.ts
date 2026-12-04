import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GestionContrasenasComponent } from './gestion-contrasenas.component';

describe('GestionContrasenasComponent', () => {
  let component: GestionContrasenasComponent;
  let fixture: ComponentFixture<GestionContrasenasComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GestionContrasenasComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(GestionContrasenasComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
