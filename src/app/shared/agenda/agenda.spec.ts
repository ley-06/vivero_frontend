import { HORAS_DISPONIBLES, errorAgenda } from './agenda';

// Miércoles 2 de diciembre de 2026.
const ahora = new Date(2026, 11, 2, 10, 0);

describe('Agenda de servicios y entregas', () => {

    it('ofrece horas de 8:00 a 16:00 cada media hora', () => {
        expect(HORAS_DISPONIBLES[0]).toBe('08:00');
        expect(HORAS_DISPONIBLES[HORAS_DISPONIBLES.length - 1]).toBe('16:00');
        expect(HORAS_DISPONIBLES.length).toBe(17);
    });

    it('acepta de mañana en adelante, de lunes a sábado', () => {
        expect(errorAgenda('2026-12-03T08:00', ahora)).toBe('');
        expect(errorAgenda('2026-12-05T16:00', ahora)).toBe('');
    });

    it('rechaza hoy, domingos, fuera de hora e incompletas', () => {
        expect(errorAgenda('2026-12-02T15:00', ahora)).not.toBe('');
        expect(errorAgenda('2026-12-06T09:00', ahora)).not.toBe('');
        expect(errorAgenda('2026-12-03T16:30', ahora)).not.toBe('');
        expect(errorAgenda('2026-12-03', ahora)).not.toBe('');
        expect(errorAgenda('', ahora)).not.toBe('');
    });
});
