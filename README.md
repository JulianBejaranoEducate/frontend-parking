# Uni-parking · Frontend

Aplicación web progresiva (**PWA / SPA**) construida en **Angular 22** para el control y la gestión del parqueadero de **Uniempresarial**, orientada exclusivamente a vehículos de dos ruedas (**moto, bicicleta y scooter**; no admite automóviles).

El sistema centraliza la operación de parqueadero mediante paneles aislados por rol para usuarios institucionales, personal de seguridad en portería, administración y visitantes externos mediante pases con código QR. Además, incorpora configuración *white-label* centralizada para adaptar identidad visual, dominio institucional y capacidades operativas por sede.

- **Clasificación:** Frontend (Single Page Application / Progressive Web App).
- **Estado de integración:** El módulo de visitantes consume la API REST de `Backend_Uni-Parking` (`VisitorApiService`); el resto de los módulos opera con servicios locales en modo demostración mientras se completa la integración con backend y Firebase.

---

## Stack Tecnológico

| Categoría | Tecnología | Versión (`package.json`) | Propósito en el proyecto |
| --- | --- | --- | --- |
| Framework UI | Angular (`@angular/core`, `router`, `forms`, `common`) | `^22.0.0` | SPA con componentes *standalone*, Signals y enrutamiento por rol |
| CLI y Build | `@angular/cli` / `@angular/build` | `^22.0.7` | Servidor de desarrollo, compilación (`application`) y pruebas |
| Lenguaje | TypeScript | `~6.0.2` | Tipado estático estricto (`target: ES2022`) |
| PWA | `@angular/service-worker` | `^22.1.3` | Caché de recursos estáticos e instalabilidad (`ngsw-config.json`) |
| Estilos | Bootstrap + CSS Custom Properties | `^5.3.8` | Grilla/utilidades base y tematización dinámica por variables CSS |
| Autenticación | Firebase JS SDK (`firebase`) | `^12.18.0` | Inicio de sesión institucional con Microsoft OAuth (Azure AD) |
| Lectura QR | `@zxing/browser` / `@zxing/library` | `^0.2.1` / `^0.23.0` | Escaneo de códigos QR por cámara (`getUserMedia`) o imagen |
| Generación QR | `qrcode` | `^1.5.4` | Generación de códigos QR para pases de visitantes |
| Reactividad | RxJS | `~7.8.0` | Flujo HTTP (`HttpClient`) e interceptores |
| Pruebas Unitarias | Vitest + `jsdom` | `^4.0.8` / `^28.0.0` | Ejecución de pruebas unitarias vía `@angular/build:unit-test` |
| Formato de código | Prettier | `^3.8.1` | Formateo consistente (`.prettierrc`) |

---

## Arquitectura y Estructura del Proyecto

### Patrón arquitectónico y flujo de datos

La aplicación sigue una **arquitectura modular basada en componentes *standalone* y servicios singleton (`providedIn: 'root'`)** con aislamiento estricto por rol:

1. **Aislamiento de rutas con `canMatch`:** En `src/app/app.routes.ts`, cada rol (`admin`, `security`, `user`) se protege con `roleGuard(...)` usando `canMatch`. Si la sesión activa no coincide con el rol, Angular ni siquiera descarga ni evalúa el chunk del módulo correspondiente, redirigiendo al comodín `redirectToHome`.
2. **Estado reactivo con Signals:** Los servicios en `core/services/` exponen estado de solo lectura mediante `signal()` y `computed()`.
3. **Autenticación híbrida (Firebase + Modo Demostración):** `AuthService` verifica `isFirebaseConfigured()`. Si `FIREBASE_CONFIG` no tiene credenciales configuradas, habilita perfiles de demostración (`DEMO_ACCOUNTS`) persistidos en sesión de navegador (`core/demo/demo-storage.ts`). Con Firebase activo, `microsoft-auth.ts` realiza la autenticación con Microsoft y `authInterceptor` adjunta el header `Authorization: Bearer <token>` a las peticiones dirigidas a `environment.apiUrl`.
4. **Tematización *White-Label*:** Antes del primer render (`provideAppInitializer`), `applyBrandTheme()` inyecta las variables CSS de `BRAND` (`branding.config.ts`) sobre `:root`.

### Diagrama de arquitectura

```mermaid
flowchart TD
    User["Usuario / Navegador (PWA)"] --> Router["Angular Router (app.routes.ts)"]

    Router -->|"Ruta pública"| Login["/login (Login)"]
    Router -->|"Ruta pública"| Visitor["/visitantes (Visitor)"]
    Router -->|"canMatch: roleGuard('user')"| UserDash["/inicio y /vehiculos/registrar"]
    Router -->|"canMatch: roleGuard('admin')"| AdminDash["/admin/:section"]
    Router -->|"canMatch: roleGuard('security')"| SecDash["/seguridad/:section"]

    Login --> AuthSvc["AuthService"]
    AuthSvc -->|"Si Firebase configurado"| MSAuth["Firebase Auth (Microsoft OAuth)"]
    AuthSvc -->|"Si sin credenciales"| DemoStore["Demo Storage (Sesión local)"]

    UserDash --> CoreSvcs["Servicios Core (Parking, Registrations, Stays, Notifications)"]
    AdminDash --> CoreSvcs
    SecDash --> CoreSvcs
    SecDash --> Scanner["ScannerService (ZXing QR)"]

    Visitor --> VisitorApi["VisitorApiService"]
    SecDash --> VisitorApi
    VisitorApi --> HttpInt["HttpClient + authInterceptor"]
    HttpInt -->|"HTTP REST (apiUrl/visitors)"| Backend["Backend Express (Backend_Uni-Parking)"]
```

### Estructura de directorios

```text
frontend-parking/
├── .gitignore                        # Exclusiones de build, node_modules, caché Angular e IDEs
├── README.md                         # Documentación principal del repositorio
└── angular/
    └── parking/                      # Proyecto raíz de Angular CLI
        ├── angular.json              # Configuración de build, dev-server, test y Service Worker
        ├── ngsw-config.json          # Estrategia de caché PWA (app, assets y Google Fonts)
        ├── package.json              # Dependencias y scripts npm
        ├── planeacion-desarrollo.md  # Registro interno de fases, módulos y ADRs
        ├── tsconfig.json             # Configuración base de TypeScript
        ├── docs-claude/              # Notas de auditoría y planeación del proyecto
        ├── public/                   # Activos estáticos (manifest.webmanifest, íconos PWA, logos)
        └── src/
            ├── index.html            # Documento HTML raíz con metadatos PWA
            ├── main.ts               # Arranque de la aplicación (bootstrapApplication)
            ├── styles.css            # Estilos globales, Bootstrap y tokens CSS por defecto
            └── app/
                ├── app.config.ts     # Providers globales (Router, HttpClient, PWA, BrandTheme)
                ├── app.routes.ts     # Definición de rutas públicas y grupos protegidos por rol
                ├── environments/     # Configuración de entorno (environments.ts -> apiUrl)
                ├── testing/          # Utilidades de apoyo para pruebas (demo-session.ts)
                ├── components/       # Vistas y componentes standalone
                │   ├── login/              # Acceso institucional y accesos directos de demo
                │   ├── visitor/            # Registro de visitantes y generación de pase QR
                │   ├── dashboard-layout/   # Contenedor común (header, sidebar, router-outlet)
                │   ├── header/             # Barra superior, buscador contextual y notificaciones
                │   ├── sidebar/            # Menú lateral dinámico por rol
                │   ├── main-dashboard/     # Panel de usuario institucional y rutas de usuario
                │   ├── register-vehicle/   # Formulario de registro/actualización de vehículo
                │   ├── admin-dashboard/    # Panel administrativo (solicitudes, estadísticas, incidencias)
                │   ├── security-dashboard/ # Panel de portería (control de acceso, turnos, movimientos)
                │   ├── lector-codigo-qr/   # Lector QR con cámara (ZXing) o carga de imagen
                │   ├── access-result/      # Tarjeta de decisión de acceso en portería
                │   ├── zone-availability/  # Visualización de cupos disponibles por zona
                │   ├── notifications/      # Centro de notificaciones por rol
                │   ├── accessibility/      # Componente reservado (actualmente sin contenido)
                │   └── footer/             # Componente reservado (actualmente sin contenido)
                └── core/             # Lógica transversal y dominio
                    ├── config/       # branding.config.ts, firebase.config.ts, parking.config.ts
                    ├── demo/         # Semillas y almacenamiento local para modo demostración
                    ├── guards/       # roleGuard y redirectToHome
                    ├── interceptors/ # authInterceptor (inyección de Bearer token Firebase)
                    ├── layout/       # Estado del menú lateral (drawer-state.ts)
                    ├── models/       # Interfaces y tipos de dominio (vehículos, pases, turnos, estancias)
                    ├── navigation/   # Contrato e inyector de navegación por dashboard
                    ├── services/     # Lógica de negocio, Auth, QR, API de visitantes y estadísticas
                    └── utils/        # Utilidades de fechas e identificadores
```

---

## Requisitos Previos

- **Node.js:** `[Por confirmar]` versión mínima exacta requerida (no hay campo `engines` en `package.json`; el proyecto utiliza Angular 22 y fue verificado en un entorno con Node `v24.19.0`).
- **Gestor de paquetes:** `npm` (`package.json` declara `"packageManager": "npm@12.0.1"`; `[Por confirmar]` compatibilidad con versiones anteriores de npm).
- **Git** para clonar el repositorio.
- **Navegador web moderno** (para el lector QR por cámara mediante `navigator.mediaDevices.getUserMedia`, se requiere ejecutar en `http://localhost` o `HTTPS`).
- **Backend (`Backend_Uni-Parking`)** en ejecución en `http://localhost:3000` si se desea probar el flujo real del módulo de visitantes.
- **Proyecto Firebase y Tenant de Azure AD** *(opcional para desarrollo)*: necesarios solo si se desea habilitar la autenticación real con Microsoft; en su ausencia la aplicación arranca en modo demostración.

---

## Guía de Descarga e Instalación

1. **Clonar el repositorio:**

   ```bash
   git clone https://github.com/JulianBejaranoEducate/frontend-parking.git
   ```

2. **Ingresar al directorio de la aplicación Angular e instalar dependencias:**

   ```bash
   cd frontend-parking/angular/parking
   npm install
   ```

3. **Configuración de entorno y credenciales (sin archivos `.env`):**

   Este repositorio **no utiliza archivos `.env`**; la configuración reside en módulos TypeScript dentro de `angular/parking/src/app/`:

   - **URL del Backend (`src/app/environments/environments.ts`):**
     Ajusta `environment.apiUrl` (por defecto `'http://localhost:3000'`) y `production` (`false`). Para compilaciones de producción se contempla reemplazar este archivo mediante `fileReplacements` en `angular.json` (`[Por confirmar]` archivo `environment.prod.ts` aún no creado en el repositorio).
   - **Firebase y Microsoft OAuth (`src/app/core/config/firebase.config.ts`):**
     Completa las claves públicas del cliente en `FIREBASE_CONFIG` (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`) y `MICROSOFT_TENANT_ID`. Si permanecen vacías (`''`), la app funciona en modo demostración. *(Nota: estos valores corresponden a configuración pública de cliente Firebase; nunca guardes secretos privados de servidor en el frontend).*
   - **Identidad *White-Label* (`src/app/core/config/branding.config.ts`):**
     Define `BRAND` (nombre, logotipo, dominio institucional `uniempresarial.edu.co` y colores del tema).
   - **Cupos y alertas de parqueadero (`src/app/core/config/parking.config.ts`):**
     Define `PARKING` (`postName`, `longStayHours: 12`, y zonas `motos: 60`, `bicicletas: 30`, `scooters: 20` — cupos configurados como ejemplo `[Por confirmar]` con la institución).

---

## Manual de Ejecución

Todos los comandos siguientes deben ejecutarse desde `frontend-parking/angular/parking/`:

### Entorno de desarrollo local

*(El proyecto no cuenta con `Dockerfile` ni configuración de Docker).*

```bash
npm start
```

Ejecuta `ng serve` y expone la aplicación en `http://localhost:4200/` con recarga automática ante cambios. El Service Worker PWA permanece desactivado en modo desarrollo (`!isDevMode()`).

Para compilar continuamente en modo desarrollo sin servidor:

```bash
npm run watch
```

### Modo producción / Build

```bash
npm run build
```

Ejecuta `ng build` con la configuración `production` por defecto, generando los artefactos optimizados (con `outputHashing: "all"` y `ngsw-worker.js`) en `angular/parking/dist/`.

> **Nota PWA:** Para probar el Service Worker compilado localmente, sirve el contenido generado en `dist/` usando un servidor HTTP estático (`[Por confirmar]` herramienta de servido recomendada por el equipo, ya que no existe un script dedicado en `package.json`).

### Pruebas y formato de código

- **Ejecutar pruebas unitarias (Vitest):**

  ```bash
  npm test
  ```

- **Linters y formateo:**
  El proyecto incluye **Prettier** (`^3.8.1`) configurado en `.prettierrc`, pero no define un script `lint` ni configuración de ESLint en `package.json` (`[Por confirmar]` incorporación futura de linter). Puedes verificar el formato manualmente con:

  ```bash
  npx prettier --check .
  ```

---

## Endpoints y Módulos Principales (Resumen)

### Rutas principales de la aplicación (SPA)

| Ruta | Rol requerido | Descripción |
| --- | --- | --- |
| `/login` | Público | Inicio de sesión institucional con Microsoft (Firebase) o perfiles de demostración (`user`, `admin`, `security`, `security-relief`) |
| `/visitantes` | Público | Formulario de registro para visitantes y generación de pase con código QR |
| `/inicio` | `user` | Dashboard de usuario institucional: disponibilidad de zonas, vehículos registrados e historial de estancias |
| `/vehiculos/registrar` | `user` | Registro de nuevo vehículo o actualización documental (`?actualizar=<id>`) |
| `/admin/:section` | `admin` | Panel de administración: `resumen`, `pendientes`, `aprobados`, `rechazados`, `actualizaciones`, `estadisticas` e `incidencias` |
| `/seguridad/:section` | `security` | Panel de portería: `resumen`, `control` (búsqueda y lector QR), `dentro`, `movimientos` y `turno` |

### Endpoints REST consumidos del Backend

Actualmente `VisitorApiService` (`src/app/core/services/visitor-api.service.ts`) consume los siguientes endpoints bajo `${environment.apiUrl}/visitors`:

| Método | Endpoint | Uso en el frontend |
| --- | --- | --- |
| `POST` | `/visitors` | Registra un visitante y su vehículo; el `id` retornado se codifica en el código QR |
| `GET` | `/visitors/:id` | Consulta los datos del visitante al escanear su pase QR en portería |
| `PATCH` | `/visitors/:id/authorize` | Autoriza y registra el ingreso del visitante en portería |
| `PATCH` | `/visitors/:id/exit` | Registra la salida del visitante |

> El resto de los módulos (gestión de vehículos institucionales, turnos de guardia, estancias y estadísticas) utiliza servicios locales de demostración; sus endpoints definitivos de backend están `[Por confirmar]`.
