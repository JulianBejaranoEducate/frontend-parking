import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { type BackendUser, UsersApiService } from '../../core/services/api/users-api.service';
import { SuperadminUsersService } from '../../core/services/superadmin/superadmin-users.service';
import { SuperadminDashboard } from './superadmin-dashboard';

/** Usuarios ficticios: uno por rol, como los devuelve `GET /users`. */
function testUsers(): BackendUser[] {
  const user = (id: string, name: string, roleId: number): BackendUser => ({
    id,
    name,
    email: `${id}@uniempresarial.edu.co`,
    roleId,
    status_user: true,
    createdAt: '2026-12-01T15:00:00.000Z',
  });

  return [
    user('nueva', 'José Pérez', 0),
    user('estudiante', 'Bruno Díaz', 1),
    user('vigilante', 'Carla Ruiz', 2),
    user('super', 'Superadministración', 4),
  ];
}

/** `UsersApiService` de mentira para el panel: lista y cambio de rol. */
class SuperadminUsersApiStub {
  rows = testUsers();
  listFails = false;
  /** Mensaje con el que el backend rechaza el cambio de rol; null si lo acepta. */
  rejectWith: string | null = null;
  changes: [string, number][] = [];

  list(): Promise<BackendUser[]> {
    return this.listFails ? Promise.reject(new HttpErrorResponse({ status: 0 })) : Promise.resolve(this.rows);
  }

  changeRole(id: string, roleId: number): Promise<BackendUser> {
    this.changes.push([id, roleId]);
    if (this.rejectWith) {
      return Promise.reject(new HttpErrorResponse({ status: 403, error: { error: this.rejectWith } }));
    }
    return Promise.resolve({ ...this.rows.find((row) => row.id === id)!, roleId });
  }
}

describe('SuperadminDashboard', () => {
  let fixture: ComponentFixture<SuperadminDashboard>;
  let api: SuperadminUsersApiStub;

  const create = async (prepare: (stub: SuperadminUsersApiStub) => void = () => {}) => {
    api = new SuperadminUsersApiStub();
    prepare(api);
    await TestBed.configureTestingModule({
      imports: [SuperadminDashboard],
      providers: [SuperadminUsersService, { provide: UsersApiService, useValue: api }],
    }).compileComponents();
    fixture = TestBed.createComponent(SuperadminDashboard);
    await fixture.whenStable();
  };

  const host = () => fixture.nativeElement as HTMLElement;
  const names = () => [...host().querySelectorAll('.sa-user__name')].map((item) => item.firstChild?.textContent?.trim());
  const row = (name: string) =>
    [...host().querySelectorAll<HTMLElement>('.sa-user')].find((item) => item.textContent?.includes(name))!;
  const clickIn = async (scope: HTMLElement, label: string) => {
    [...scope.querySelectorAll('button')].find((button) => button.textContent?.includes(label))!.click();
    await fixture.whenStable();
  };

  it('por defecto muestra solo las cuentas en revisión, con su contador', async () => {
    await create();

    expect(names()).toEqual(['José Pérez']);
    expect(host().querySelector('.tile__value')?.textContent?.trim()).toBe('1');
    expect(row('José Pérez').textContent).toContain('En revisión');
  });

  it('«Todos» muestra a todos, y al superadmin sin selector de rol', async () => {
    await create();

    await clickIn(host(), 'Todos');

    expect(names()).toEqual(['José Pérez', 'Bruno Díaz', 'Carla Ruiz', 'Superadministración']);
    expect(row('Superadministración').querySelector('select')).toBeNull();
    expect(row('Superadministración').textContent).toContain('no se puede cambiar');
  });

  it('el selector no ofrece el rol de superadministración', async () => {
    await create();

    const options = [...row('José Pérez').querySelectorAll('option')].map((option) => option.textContent?.trim());
    expect(options).toEqual(['Usuario institucional', 'Seguridad', 'Administración', 'En revisión']);
  });

  it('busca por nombre o correo sin importar tildes ni mayúsculas', async () => {
    await create();
    await clickIn(host(), 'Todos');

    const search = host().querySelector<HTMLInputElement>('#sa-query')!;
    search.value = 'JOSE';
    search.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(names()).toEqual(['José Pérez']);
  });

  it('asignar un rol pide confirmación, lo guarda y la cuenta sale de «En revisión»', async () => {
    await create();
    const select = row('José Pérez').querySelector('select')!;
    select.value = '2';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    await clickIn(row('José Pérez'), 'Asignar');
    expect(api.changes).toEqual([]);
    expect(row('José Pérez').textContent).toContain('¿Asignar Seguridad a José Pérez?');

    await clickIn(row('José Pérez'), 'Confirmar');

    expect(api.changes).toEqual([['nueva', 2]]);
    expect(host().querySelector('.sa-notice')?.textContent).toContain('ahora tiene el rol «Seguridad»');
    expect(names()).toEqual([]);
    expect(host().textContent).toContain('No hay cuentas en revisión.');
  });

  it('cancelar no cambia nada', async () => {
    await create();

    await clickIn(row('José Pérez'), 'Asignar');
    await clickIn(row('José Pérez'), 'Cancelar');

    expect(api.changes).toEqual([]);
    expect(names()).toEqual(['José Pérez']);
  });

  it('si el backend rechaza el cambio, muestra su motivo', async () => {
    await create((stub) => (stub.rejectWith = 'No puedes asignar ese rol ni cambiar el rol de ese usuario'));

    await clickIn(row('José Pérez'), 'Asignar');
    await clickIn(row('José Pérez'), 'Confirmar');

    expect(host().querySelector('[role="alert"]')?.textContent).toContain('No puedes asignar ese rol');
    expect(names()).toEqual(['José Pérez']);
  });

  it('si no carga la lista, avisa y permite reintentar', async () => {
    await create((stub) => (stub.listFails = true));

    expect(host().querySelector('[role="alert"]')?.textContent).toContain('No pudimos cargar los usuarios');

    api.listFails = false;
    await clickIn(host(), 'Reintentar');

    expect(names()).toEqual(['José Pérez']);
  });
});
