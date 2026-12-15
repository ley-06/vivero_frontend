import { nombreCompleto } from '../formatos';

export type EstadoCompra = 'pendiente' | 'confirmada' | 'pagada' | 'cancelada';

export interface Compra {
    id_compra: number;
    estado: EstadoCompra;
    total: number;
    fecha_gestion: string;
    usuario?: { nombre: string; apellidos: string; telefono: string | null } | null;
    detalles: {
        id_producto: number;
        cantidad: number;
        total: number;
        producto?: { nombre: string; tipo: string; imagen: string | null } | null;
    }[];
    solicitudes: {
        estado: string;
        fecha_programada: string | null;
        municipio: string | null;
        nombre_destinatario: string | null;
        ci_destinatario: string | null;
        telefono_destinatario: string | null;
        direccion_servicio: string | null;
        costo_servicio: number;
        servicio?: { tipo: string } | null;
    }[];
}

export const ESTADOS_COMPRA: { valor: EstadoCompra; texto: string; filtro: string }[] = [
    { valor: 'pendiente', texto: 'Pendiente', filtro: 'Pendientes' },
    { valor: 'confirmada', texto: 'Confirmada', filtro: 'Confirmadas' },
    { valor: 'pagada', texto: 'Pagada', filtro: 'Pagadas' },
    { valor: 'cancelada', texto: 'Cancelada', filtro: 'Canceladas' }
];

export const textoEstadoCompra = (estado: EstadoCompra): string =>
    ESTADOS_COMPRA.find(e => e.valor === estado)?.texto ?? estado;

export const entregaDe = (compra: Compra) =>
    compra.solicitudes.find(s => s.servicio?.tipo === 'entrega') ?? null;

export const busquedaCompra = (compra: Compra): string =>
    [
        compra.id_compra,
        nombreCompleto(compra.usuario),
        ...compra.detalles.map(d => d.producto?.nombre)
    ].join(' ');
