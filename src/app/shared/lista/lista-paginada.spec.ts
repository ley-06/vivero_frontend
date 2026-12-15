import { ListaPaginada } from './lista-paginada';

interface Fila {
    estado: string;
    nombre: string;
}

describe('ListaPaginada', () => {
    const crear = () => {
        const lista = new ListaPaginada<Fila>(f => f.nombre, 2);
        lista.items.set([
            { estado: 'pendiente', nombre: 'Poda de árboles' },
            { estado: 'pagada', nombre: 'Maceta' },
            { estado: 'pendiente', nombre: 'Palma' }
        ]);

        return lista;
    };

    it('pagina y filtra por estado', () => {
        const lista = crear();
        expect(lista.paginados().length).toBe(2);
        expect(lista.totalPaginas()).toBe(2);

        lista.mover(1);
        expect(lista.paginados().map(f => f.nombre)).toEqual(['Palma']);

        lista.filtrar('pagada');
        expect(lista.paginaActual()).toBe(1);
        expect(lista.visibles().length).toBe(1);
    });

    it('busca sin distinguir tildes ni mayúsculas', () => {
        const lista = crear();
        lista.texto.set('ARBOLES');
        lista.buscar();

        expect(lista.visibles().map(f => f.nombre)).toEqual(['Poda de árboles']);
    });
});
