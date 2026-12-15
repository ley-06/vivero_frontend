// Formatos comunes de las gestiones (mismos que ya usaban las listas).

export const dinero = (valor: number | string | null | undefined): string =>
    `$${new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number(valor) || 0)}`;

const dos = (n: number) => String(n).padStart(2, '0');

export const fecha = (valor: string | null | undefined): string => {
    if (!valor) {
        return '—';
    }

    const d = new Date(valor);

    return `${dos(d.getDate())}/${dos(d.getMonth() + 1)}/${d.getFullYear()}`;
};

// Los registros antiguos se guardaron sin hora (00:00): no se muestra.
export const hora = (valor: string | null | undefined): string => {
    if (!valor) {
        return '';
    }

    const d = new Date(valor);

    return d.getHours() === 0 && d.getMinutes() === 0
        ? ''
        : `${dos(d.getHours())}:${dos(d.getMinutes())}`;
};

export const fechaHora = (valor: string | null | undefined): string =>
    `${fecha(valor)} ${hora(valor)}`.trim();

export const nombreCompleto = (
    persona: { nombre?: string; apellidos?: string } | null | undefined
): string => `${persona?.nombre ?? ''} ${persona?.apellidos ?? ''}`.replace(/\s+/g, ' ').trim();

export const sinTildes = (texto: string): string =>
    texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

// Ruta pública de una imagen de producto servida por la API.
export const urlImagen = (apiUrl: string, imagen: string | null | undefined): string | null => {
    if (!imagen) {
        return null;
    }

    if (/^https?:\/\//.test(imagen)) {
        return imagen;
    }

    return `${apiUrl.replace(/\/api\/?$/, '')}${imagen.startsWith('/') ? '' : '/'}${imagen}`;
};
