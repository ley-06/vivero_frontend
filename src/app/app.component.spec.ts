import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AppComponent } from './app.component';
import { AuthService } from './core/auth/auth.service';

describe('AppComponent', () => {

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [AppComponent],
            providers: [
                provideRouter([]),
                {
                    provide: AuthService,
                    useValue: {
                        estaAutenticado: () => false,
                        obtenerUsuario: () => null,
                        cerrarSesion: () => {}
                    }
                }
            ]
        }).compileComponents();
    });

    it('debe crear el componente principal', () => {
        const fixture = TestBed.createComponent(AppComponent);
        const app = fixture.componentInstance;

        expect(app).toBeTruthy();
    });

    it('debe mostrar el contenido de las rutas', () => {
        const fixture = TestBed.createComponent(AppComponent);
        fixture.detectChanges();

        const compiled = fixture.nativeElement as HTMLElement;

        expect(compiled.querySelector('router-outlet')).toBeTruthy();
    });

});