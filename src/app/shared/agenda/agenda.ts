// Las mismas reglas que aplica la API (helpers/agenda.ts del backend):
// lunes a sábado, a partir de mañana y entre las 8:00 y las 16:00.

const dos = (n: number) => String(n).padStart(2, '0');

export const aTextoFecha = (fecha: Date): string =>
    `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;

// Horas que se pueden elegir, cada 30 minutos.
export const HORAS_DISPONIBLES: string[] = Array.from(
    { length: 17 },
    (_, i) => `${dos(8 + Math.floor(i / 2))}:${i % 2 ? '30' : '00'}`
);

export const esDiaDisponible = (fecha: Date, ahora = new Date()): boolean => {
    const manana = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 1);

    return fecha >= manana && fecha.getDay() !== 0;
};

// Devuelve el problema de un valor "AAAA-MM-DDTHH:mm", o '' si es correcto.
export const errorAgenda = (valor: string, ahora = new Date()): string => {
    const [dia, hora] = (valor ?? '').split('T');

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dia ?? '') || !hora) {
        return 'Elige el día y la hora.';
    }

    if (!esDiaDisponible(new Date(`${dia}T00:00:00`), ahora)) {
        return 'Elige un día de lunes a sábado, a partir de mañana.';
    }

    if (!HORAS_DISPONIBLES.includes(hora)) {
        return 'La hora debe estar entre las 8:00 y las 16:00.';
    }

    return '';
};
