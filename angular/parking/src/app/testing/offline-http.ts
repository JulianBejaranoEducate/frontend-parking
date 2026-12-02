import { HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import type { EnvironmentProviders } from '@angular/core';
import { throwError } from 'rxjs';

/**
 * `HttpClient` para pruebas en las que **no hay backend**: toda petición falla
 * al instante con estado 0 (sin conexión) y nunca sale a la red.
 *
 * Existe porque las pruebas de rutas usaban un `HttpClient` real: con la
 * dirección de un backend remoto (Render) esperaban su respuesta y vencían por
 * tiempo, y con una local fallaban rápido y pasaban (PEN-034). Así el resultado
 * no depende de `environment.apiUrl` ni de la red.
 *
 * Cada pantalla recibe el error y muestra su aviso, que es lo mismo que haría
 * sin conexión real.
 */
export function provideOfflineHttp(): EnvironmentProviders {
  return provideHttpClient(
    withInterceptors([
      (request) =>
        throwError(
          () => new HttpErrorResponse({ status: 0, statusText: 'Sin backend en las pruebas', url: request.url }),
        ),
    ]),
  );
}
