import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AdministracionAccesosPageComponent } from './administracion-accesos-page.component';

describe('AdministracionAccesosPageComponent', () => {
  let component: AdministracionAccesosPageComponent;
  let fixture: ComponentFixture<AdministracionAccesosPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdministracionAccesosPageComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AdministracionAccesosPageComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
