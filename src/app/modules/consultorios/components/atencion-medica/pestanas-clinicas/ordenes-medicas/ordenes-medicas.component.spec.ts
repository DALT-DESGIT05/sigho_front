import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OrdenesMedicasComponent } from './ordenes-medicas.component';

describe('OrdenesMedicasComponent', () => {
  let component: OrdenesMedicasComponent;
  let fixture: ComponentFixture<OrdenesMedicasComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OrdenesMedicasComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(OrdenesMedicasComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
