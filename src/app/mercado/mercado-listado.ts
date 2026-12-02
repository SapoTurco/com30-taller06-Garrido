import { CurrencyPipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { MercadoService } from './mercado.service';
import { Producto } from './producto';

@Component({
  imports: [CurrencyPipe, FormsModule, RouterLink],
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
  protected readonly productos = computed(() =>
    this.filtro() ?? (this.listado.hasValue() ? this.listado.value().products : []),
  );
  protected readonly reponer = computed(() => this.productos().filter(p => p.stock < 10).length);

  protected buscar() {
    const texto = this.consulta.trim();
    if (!texto) {
      this.restablecer();
      return;
    }
    this.consultar(this.mercado.buscar(texto), respuesta =>
      respuesta.products.filter(producto => producto.category === 'groceries'),
    );
  }

  protected ordenar() {
    this.consultar(this.mercado.ordenar(this.orden, this.limite), respuesta => respuesta.products);
  }

  protected restablecer() {
    this.consulta = '';
    this.filtro.set(null);
    this.errorFiltro.set('');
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
