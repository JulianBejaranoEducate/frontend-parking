/**
 * Configuración web de Firebase (proyecto compartido con el backend).
 *
 * Estos valores no son secretos: Firebase los publica en el cliente a propósito,
 * y la seguridad real vive en el backend (token con rol y permisos) y en los
 * dominios autorizados del proyecto.
 */
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDHUfFcN_cgnAzQKp06zk9Z1zX-EsCUVYo",
  authDomain: "uniparking-ue.firebaseapp.com",
  projectId: "uniparking-ue",
  storageBucket: "uniparking-ue.firebasestorage.app",
  messagingSenderId: "164345105355",
  appId: "1:164345105355:web:00bccbac530d10a449c44e"
};

/**
 * Tenant de Azure AD de la universidad: con él, Microsoft solo deja entrar a
 * cuentas de ese directorio. Es un identificador público, no una credencial.
 */
export const MICROSOFT_TENANT_ID = '470219e7-5ba1-4435-84e0-186963d8e120';
