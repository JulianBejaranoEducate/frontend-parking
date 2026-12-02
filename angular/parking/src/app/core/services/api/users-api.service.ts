/**
 * Módulo de usuarios del backend (`/users`).
 *
 * Todas las rutas piden un token de Firebase con permiso (lo agrega
 * `authInterceptor`), salvo `POST /users`, que solo pide el token: es el
 * registro de quien inicia sesión por primera vez y todavía no tiene rol.
 */
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environments';

/**
 * Vehículo tal como viaja anidado en `GET /users/:id`: el dueño llega como
 * `id_owner` (el uid), no como objeto.
 */
export interface BackendUserVehicle {
  plate: string;
  brand: string;
  model: number;
  color: string;
  type: string;
  /** Permiso para entrar al parqueadero; no dice si el vehículo está dentro. */
  is_authorized: boolean;
  id_owner: string;
}

/** Usuario tal como lo devuelve el backend (el `User` de dominio). */
export interface BackendUser {
  id: string;
  name: string;
  email: string;
  /** 0 pendiente · 1 userEstandar · 2 vigilante · 3 administrador · 4 superadmin. */
  roleId: number;
  status_user: boolean;
  /** Fecha de registro (ISO); null en usuarios guardados antes de que existiera. */
  createdAt?: string | null;
  /** Solo viene en `GET /users/:id`. */
  vehicles?: BackendUserVehicle[];
}

@Injectable({ providedIn: 'root' })
export class UsersApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/users`;

  /**
   * Registra a quien acaba de iniciar sesión o, si ya estaba registrado, solo le
   * sincroniza el rol en Firebase (el backend responde 201 o 200). Exige correo
   * institucional.
   *
   * @param name Nombre del perfil, tal como lo trae la cuenta de Microsoft.
   */
  register(name: string): Promise<BackendUser> {
    return firstValueFrom(this.http.post<BackendUser>(this.baseUrl, { name }));
  }

  /** Un usuario con sus vehículos: de aquí sale «Mis vehículos». */
  findById(id: string): Promise<BackendUser> {
    return firstValueFrom(this.http.get<BackendUser>(`${this.baseUrl}/${id}`));
  }

  /**
   * Usuarios activos, del más reciente al más antiguo (`GET /users`). Panel del
   * superadmin (ADR-026).
   *
   * @param roleId Si viene, solo los de ese rol; 0 trae las cuentas en revisión.
   */
  list(roleId?: number): Promise<BackendUser[]> {
    const options = roleId === undefined ? {} : { params: { roleId } };
    return firstValueFrom(this.http.get<BackendUser[]>(this.baseUrl, options));
  }

  /**
   * Asigna un rol (`PATCH /users/:id/role`). El backend solo se lo permite al
   * superadmin, y nunca el rol 4 (ADR-026).
   *
   * @param id uid del usuario.
   * @param roleId Rol nuevo: 0, 1, 2 o 3.
   * @returns El usuario con su rol nuevo.
   * @throws HttpErrorResponse si el backend lo rechaza (400, 403 o 404).
   */
  changeRole(id: string, roleId: number): Promise<BackendUser> {
    return firstValueFrom(this.http.patch<BackendUser>(`${this.baseUrl}/${id}/role`, { roleId }));
  }

  /** Usuarios dados de baja. */
  listInactive(): Promise<BackendUser[]> {
    return firstValueFrom(this.http.get<BackendUser[]>(`${this.baseUrl}/unactive`));
  }

  /** Reactiva a un usuario dado de baja (`PUT /users/:id`). */
  restore(id: string): Promise<void> {
    return firstValueFrom(this.http.put<void>(`${this.baseUrl}/${id}`, {}));
  }
}
