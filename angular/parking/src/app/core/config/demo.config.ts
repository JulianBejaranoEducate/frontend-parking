import { InjectionToken } from '@angular/core';

/**
 * Modo demostración: botones del login que entran con cuentas de prueba de
 * Firebase (correo y contraseña), una por rol (ADR-025).
 *
 * En el código compartido queda **apagado y sin contraseña**: el repositorio es
 * público y una contraseña escrita aquí deja de ser secreta. Para usarlo en tu
 * equipo, pon `DEMO_MODE = true` y en `DEMO_PASSWORD` la misma contraseña con la
 * que el backend creó las cuentas (`DEMO_PASSWORD` del `.env` del backend y
 * `src/scripts/seeddemousers.ts`). **No subas ese cambio.**
 */
export const DEMO_MODE = false;

/** Contraseña de las cuentas demo. Vacía en el código compartido (ver arriba). */
const DEMO_PASSWORD = '';

/** Una cuenta de demostración, tal como la muestra el login. */
export interface DemoAccount {
  /** Rol que se ve en el botón: «Entrar como …». */
  label: string;
  /** Qué puede hacer ese rol; se muestra como ayuda del botón. */
  description: string;
  email: string;
  password: string;
}

/** Las tres cuentas que crea `seeddemousers.ts` en el backend. */
export const DEMO_ACCOUNTS: readonly DemoAccount[] = [
  {
    label: 'Estudiante',
    description: 'Registra vehículos y consulta su historial',
    email: 'demo.estudiante@uniempresarial.edu.co',
    password: DEMO_PASSWORD,
  },
  {
    label: 'Vigilante',
    description: 'Controla accesos, escanea QR y reporta novedades',
    email: 'demo.vigilante@uniempresarial.edu.co',
    password: DEMO_PASSWORD,
  },
  {
    label: 'Administrador',
    description: 'Aprueba registros, ve estadísticas e incidencias',
    email: 'demo.admin@uniempresarial.edu.co',
    password: DEMO_PASSWORD,
  },
];

/** Si el login muestra los accesos de demostración y con qué cuentas. */
export interface DemoAccess {
  enabled: boolean;
  accounts: readonly DemoAccount[];
}

/**
 * Configuración del modo demostración que recibe el login. Es un token para que
 * las pruebas elijan si está encendido sin depender de este archivo, que cada
 * quien puede tener distinto en su equipo.
 *
 * Solo se enciende si `DEMO_MODE` es true **y** hay contraseña: así un
 * `DEMO_MODE = true` subido por error no muestra botones que no sirven.
 */
export const DEMO_ACCESS = new InjectionToken<DemoAccess>('DEMO_ACCESS', {
  providedIn: 'root',
  factory: () => ({ enabled: DEMO_MODE && DEMO_PASSWORD !== '', accounts: DEMO_ACCOUNTS }),
});
