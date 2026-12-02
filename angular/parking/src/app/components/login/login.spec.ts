import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { BRAND } from '../../core/config/branding.config';
import { DEMO_ACCESS, type DemoAccess } from '../../core/config/demo.config';
import { provideFirebaseWithoutSession, signInForTest } from '../../testing/test-session';
import { Login } from './login';

/** Modo demostración apagado, como en el código compartido (ADR-025). */
const DEMO_OFF: DemoAccess = { enabled: false, accounts: [] };

/** Dos cuentas ficticias: solo importa cuántos botones aparecen. */
const DEMO_ON: DemoAccess = {
  enabled: true,
  accounts: [
    { label: 'Estudiante', description: 'Prueba', email: 'demo.e@uniempresarial.edu.co', password: 'x' },
    { label: 'Vigilante', description: 'Prueba', email: 'demo.v@uniempresarial.edu.co', password: 'x' },
  ],
};

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;

  const create = async () => {
    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    await fixture.whenStable();
  };

  /**
   * Cada prueba elige si el modo demostración está encendido: así el resultado
   * no depende de cómo tenga cada quien `demo.config.ts` en su equipo.
   */
  const configure = async (demo: DemoAccess = DEMO_OFF) => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([]), provideFirebaseWithoutSession(), { provide: DEMO_ACCESS, useValue: demo }],
    }).compileComponents();
  };

  const host = () => fixture.nativeElement as HTMLElement;

  it('should create', async () => {
    await configure();
    await create();
    expect(component).toBeTruthy();
  });

  it('muestra el nombre del producto y la organización de la marca activa', async () => {
    await configure();
    await create();
    const text = host().textContent ?? '';

    expect(text).toContain(BRAND.productName);
    expect(text).toContain(BRAND.organizationName);
  });

  it('expone las dos acciones de acceso', async () => {
    await configure();
    await create();

    expect(host().querySelector('.btn--primary')?.textContent).toContain('Iniciar sesión');
    expect(host().querySelector('.btn--secondary')?.textContent).toContain('Visitantes');
  });

  it('con el modo demostración apagado solo ofrece Microsoft y visitantes', async () => {
    await configure();
    await create();

    expect(host().querySelectorAll('button, a')).toHaveLength(2);
    expect(host().textContent).not.toContain('Entrar como');
  });

  it('con el modo demostración encendido agrega un botón por cuenta demo', async () => {
    await configure(DEMO_ON);
    await create();

    const labels = [...host().querySelectorAll('button')].map((button) => button.textContent?.trim() ?? '');
    expect(labels.filter((label) => label.startsWith('Entrar como'))).toEqual([
      'Entrar como Estudiante',
      'Entrar como Vigilante',
    ]);
    expect(labels.some((label) => label.includes('Iniciar sesión'))).toBe(true);
  });

  it('con la sesión abierta lleva directo al inicio del rol', async () => {
    await configure();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    signInForTest('security');

    await create();

    expect(navigate).toHaveBeenCalledWith('/seguridad/resumen');
  });
});
