import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthService } from '../../core/services/auth/auth.service';
import { TEST_ACCOUNTS, signInForTest } from '../../testing/test-session';
import { SuperadminLogin } from './superadmin-login';

describe('SuperadminLogin', () => {
  let fixture: ComponentFixture<SuperadminLogin>;
  let auth: AuthService;
  let navigate: ReturnType<typeof vi.spyOn>;

  const create = async (role: 'superadmin' | null = null) => {
    await TestBed.configureTestingModule({ imports: [SuperadminLogin], providers: [provideRouter([])] }).compileComponents();
    auth = signInForTest(role);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(SuperadminLogin);
    await fixture.whenStable();
  };

  const host = () => fixture.nativeElement as HTMLElement;
  const type = (id: string, value: string) => {
    const input = host().querySelector<HTMLInputElement>(`#${id}`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };
  const click = async (label: string) => {
    const button = [...host().querySelectorAll('button')].find((item) => item.textContent?.includes(label));
    button!.click();
    await fixture.whenStable();
  };

  it('con el formulario vacío no intenta entrar y explica qué falta', async () => {
    await create();
    const login = vi.spyOn(auth, 'loginWithEmail');

    await click('Entrar');

    expect(login).not.toHaveBeenCalled();
    expect(host().textContent).toContain('Escribe un correo válido.');
    expect(host().textContent).toContain('Escribe tu contraseña.');
  });

  it('con correo y contraseña entra con Firebase y va al panel', async () => {
    await create();
    const login = vi.spyOn(auth, 'loginWithEmail').mockResolvedValue(TEST_ACCOUNTS.superadmin);

    type('sa-email', '  superadmin.prueba@uniempresarial.edu.co ');
    type('sa-password', 'una-contraseña-larga');
    await click('Entrar');

    expect(login).toHaveBeenCalledWith('superadmin.prueba@uniempresarial.edu.co', 'una-contraseña-larga');
    expect(navigate).toHaveBeenCalledWith('/super-admin/usuarios');
  });

  it('para recuperar la contraseña pide primero un correo válido', async () => {
    await create();
    const reset = vi.spyOn(auth, 'sendPasswordReset');

    await click('¿Olvidaste tu contraseña?');

    expect(reset).not.toHaveBeenCalled();
    expect(host().textContent).toContain('Escribe un correo válido.');
  });

  it('pide el enlace de recuperación y avisa sin decir si el correo existe', async () => {
    await create();
    const reset = vi.spyOn(auth, 'sendPasswordReset').mockResolvedValue(true);

    type('sa-email', 'superadmin.prueba@uniempresarial.edu.co');
    await click('¿Olvidaste tu contraseña?');

    expect(reset).toHaveBeenCalledWith('superadmin.prueba@uniempresarial.edu.co');
    expect(host().querySelector('[role="status"]')?.textContent).toContain('Si el correo está registrado');
  });

  it('con la sesión ya abierta va directo al panel', async () => {
    await create('superadmin');

    expect(navigate).toHaveBeenCalledWith('/super-admin/usuarios');
  });
});
