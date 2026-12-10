// Los accesos de demostración solo existen si la app está en modo demo
const DEMO = Cypress.expose('DEMO_MODE') === 'yes';
const describeDemo = DEMO ? describe : describe.skip;

describe('Acceso', () => {
  // TCF01
  describe('rutas protegidas sin sesión', () => {
    ['/', '/admin', '/seguridad', '/inicio'].forEach((ruta) => {
      it(`${ruta} lleva al login`, () => {
        cy.visit(ruta);
        cy.location('pathname').should('eq', '/login');
      });
    });
  });

  describe('pantalla de acceso', () => {
    beforeEach(() => cy.visit('/login'));

    it('muestra el acceso institucional y el de visitantes', () => {
      cy.get('h1.panel__title').should('be.visible');
      cy.contains('button', 'Iniciar sesión').should('be.visible').and('be.enabled');
      cy.contains('button', 'Visitantes').should('be.visible').and('be.enabled');
    });

    // TCF07
    it('"Visitantes" abre el registro de visitantes', () => {
      cy.contains('button', 'Visitantes').click();
      cy.location('pathname').should('eq', '/visitantes');
      cy.get('#visitor-title').should('contain.text', 'Registro de visitante');
    });
  });

  // TCF10
  describeDemo('modo demostración', () => {
    beforeEach(() => cy.visit('/login'));

    it('Administración entra al panel de administración', () => {
      cy.contains('button', 'Administración').click();
      cy.location('pathname').should('include', '/admin');
    });

    it('Guardia Carlos entra al panel de seguridad', () => {
      cy.contains('button', 'Guardia Carlos').click();
      cy.location('pathname').should('include', '/seguridad');
    });
  });
});