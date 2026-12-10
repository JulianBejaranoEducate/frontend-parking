const ESCRIBE = Cypress.expose('ALLOW_WRITES') === 'yes';
const itWrites = ESCRIBE ? it : it.skip;

// Texto de las opciones del <select>: ajústalo al de tu formulario
const TIPO_MOTO = 'moto';
const TIPO_BICI = 'Bicicleta';

describe('Registro de visitantes', () => {
  beforeEach(() => cy.visit('/visitantes'));

    it('muestra el formulario', () => {
    cy.get('form').should('be.visible');

    cy.get('form button[type="submit"]')
        .should('be.visible')
        .and('be.enabled');
    });

  // TCF05
    it('enviar vacío muestra errores y no avanza', () => {
    cy.contains('button', 'Registrar visita').click();

    cy.get('.field__error').should('have.length.greaterThan', 0);
    cy.get('#firstName').should('have.attr', 'aria-invalid', 'true');
    cy.get('#visitor-title').should('contain.text', 'Registro de visitante');
    });

  // TCF09
  it('el documento solo acepta dígitos', () => {
    cy.get('#documentNumber').type('abc123def').should('have.value', '123');
  });

  it('el documento admite máximo 11 dígitos', () => {
    cy.get('#documentNumber').type('123456789012').should('have.value', '12345678901');
  });

  it('la placa se escribe en mayúsculas', () => {
    cy.get('#vehicleType').select(TIPO_MOTO);
    cy.get('#plate').type('abc12d').should('have.value', 'ABC12D');
  });

  // TCF08
    it('los campos cambian según el tipo de vehículo', () => {
    cy.get('#vehicleType').select('moto');

    cy.get('#plate').should('exist');
    cy.get('#vehicleBrand').should('exist');
    cy.get('#vehicleColor').should('exist');

    cy.get('#vehicleType').select(TIPO_BICI);

    cy.get('#plate').should('not.exist');
    cy.get('#vehicleBrand').should('exist');
    cy.get('#vehicleColor').should('exist');
    });

  it('"Volver al acceso" y "Cancelar" regresan al login', () => {
    cy.contains('a', 'Volver al acceso').click();
    cy.location('pathname').should('eq', '/login');

    cy.visit('/visitantes');
    cy.contains('a', 'Cancelar').click();
    cy.location('pathname').should('eq', '/login');
  });

  // TCF04: crea un visitante de verdad en la base que use el backend
  itWrites('un visitante válido recibe su pase con QR', () => {
    cy.get('#firstName').type('Prueba');
    cy.get('#lastName').type('Cypress');
    cy.get('#documentType').select(1); // primera opción real, después del placeholder
    cy.get('#documentNumber').type('1012345678');
    cy.get('#vehicleType').select(TIPO_MOTO);
    cy.get('#vehicleBrand').type('Yamaha');
    cy.get('#vehicleColor').type('Negro');
    cy.get('#plate').type('ABC12D');
    cy.get('#reason').type('Prueba automatizada');
    cy.contains('button', 'Registrar visita').click();

    cy.contains('h1', 'Tu visita quedó registrada', {
    timeout: 10000
    }).should('be.visible');
    cy.get('img.qr__image').should('exist'); // puede estar tapado hasta tocar "mostrar"
    cy.contains('Válido por').should('be.visible');
    cy.contains('button', 'Registrar otro visitante').should('be.visible');
    cy.screenshot('visitante-pase-generado');
  });
});