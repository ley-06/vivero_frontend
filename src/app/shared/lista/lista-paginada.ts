import { computed, signal } from '@angular/core';

import { sinTildes } from '../formatos';

// Filtro por estado, búsqueda (al pulsar Enter) y paginación de una gestión.
export class ListaPaginada<T extends { estado: string }> {

    readonly items = signal<T[]>([]);
    readonly estado = signal('');
    readonly texto = signal('');
    private readonly buscado = signal('');
    private readonly pagina = signal(1);

    constructor(
        private readonly contenido: (item: T) => string,
        readonly porPagina = 8
    ) {}

    readonly visibles = computed(() => {
        const texto = sinTildes(this.buscado());
        const estado = this.estado();

        return this.items().filter(item =>
            (!estado || item.estado === estado) &&
            (!texto || sinTildes(this.contenido(item)).includes(texto))
        );
    });

    readonly totalPaginas = computed(() =>
        Math.max(1, Math.ceil(this.visibles().length / this.porPagina))
    );

    readonly paginaActual = computed(() => Math.min(this.pagina(), this.totalPaginas()));

    readonly paginados = computed(() => {
        const inicio = (this.paginaActual() - 1) * this.porPagina;

        return this.visibles().slice(inicio, inicio + this.porPagina);
    });

    readonly desde = computed(() => (this.paginaActual() - 1) * this.porPagina + 1);

    readonly hasta = computed(() =>
        Math.min(this.paginaActual() * this.porPagina, this.visibles().length)
    );

    filtrar(estado: string): void {
        this.estado.set(estado);
        this.pagina.set(1);
    }

    buscar(evento?: Event): void {
        evento?.preventDefault();
        this.buscado.set(this.texto());
        this.pagina.set(1);
    }

    escribir(evento: Event): void {
        this.texto.set((evento.target as HTMLInputElement).value);
    }

    mover(paso: number): void {
        this.pagina.set(this.paginaActual() + paso);
    }
}
