import { CurrencyPipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { MercadoService } from './mercado.service';
import { AltaProducto, Producto } from './producto';
import { MercadoEdicion } from './mercado-edicion';

@Component({
  imports: [CurrencyPipe, FormsModule, RouterLink, MercadoEdicion],
  templateUrl: './mercado-listado.html',
})
export class MercadoListado {
  protected readonly mercado = inject(MercadoService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly listado = this.mercado.listado();

  protected consulta = '';
  protected orden: 'asc' | 'desc' = 'desc';
  protected limite = 3;
  protected readonly filtrando = signal(false);
  protected readonly errorFiltro = signal('');
  protected readonly filtro = signal<Producto[] | null>(null);
  private readonly criterio = signal<{ q: string } | { orden: 'asc' | 'desc'; limite: number } | null>(null);
  protected readonly guardando = signal(false);
  protected readonly mensajeAccion = signal('');
  protected readonly mensajeBaja = signal('');
  protected readonly errorAccion = signal('');
  protected nuevo: AltaProducto = { title: '', price: 0, stock: 0 };
  protected readonly productos = computed(() => {
    const base = this.listado.hasValue() ? this.listado.value().products : [];
    const criterio = this.criterio();
    const filtrados = this.filtro() ?? base;
    if (criterio && 'q' in criterio) {
      return this.mercado.agregarCambios(filtrados, p => p.title.toLowerCase().includes(criterio.q));
    }
    if (criterio) {
      const candidatos = new Map([...filtrados, ...base].map(p => [p.id, p]));
      const factor = criterio.orden === 'asc' ? 1 : -1;
      const ordenados = this.mercado.agregarCambios([...candidatos.values()])
        .sort((a, b) => (a.price - b.price) * factor);
      return criterio.limite ? ordenados.slice(0, criterio.limite) : ordenados;
    }
    return this.mercado.agregarCambios(base);
  });
  protected readonly reponer = computed(() => this.productos().filter(p => p.stock < 10).length);

  protected buscar() {
    const texto = this.consulta.trim();
    if (!texto) {
      this.restablecer();
      return;
    }
    this.consultar(this.mercado.buscar(texto), respuesta => {
      this.criterio.set({ q: texto.toLowerCase() });
      return respuesta.products.filter(producto => producto.category === 'groceries');
    });
  }

  protected ordenar() {
    const { orden, limite } = this;
    this.consultar(this.mercado.ordenar(orden, limite), respuesta => {
      this.criterio.set({ orden, limite });
      return respuesta.products;
    });
  }

  protected restablecer() {
    this.consulta = '';
    this.filtro.set(null);
    this.criterio.set(null);
    this.errorFiltro.set('');
  }

  protected crear() {
    const title = this.nuevo.title.trim();
    if (!title || !Number.isFinite(this.nuevo.price) || this.nuevo.price < 0 ||
        !Number.isInteger(this.nuevo.stock) || this.nuevo.stock < 0) return;

    this.guardando.set(true);
    this.mensajeAccion.set('');
    this.errorAccion.set('');
    this.mercado.crear({ ...this.nuevo, title }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: producto => {
        this.nuevo = { title: '', price: 0, stock: 0 };
        this.restablecer();
        this.mensajeAccion.set(producto.title + ' se agregó con ID ' + producto.id + '.');
        this.guardando.set(false);
      },
      error: error => {
        this.errorAccion.set(this.mercado.mensaje(error));
        this.guardando.set(false);
      },
    });
  }

  private consultar<T>(peticion: Observable<T>, obtenerProductos: (respuesta: T) => Producto[]) {
    this.filtrando.set(true);
    this.errorFiltro.set('');
    peticion.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: respuesta => {
        this.filtro.set(obtenerProductos(respuesta));
        this.filtrando.set(false);
      },
      error: error => {
        this.errorFiltro.set(this.mercado.mensaje(error));
        this.filtrando.set(false);
      },
    });
  }
}
