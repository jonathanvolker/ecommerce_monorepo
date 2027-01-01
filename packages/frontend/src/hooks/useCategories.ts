import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/axios';
import { cacheService } from '@/lib/cache';
import type { ICategory } from '@sexshop/shared';

/** Categorías activas. Comparte la clave de cache con la página de catálogo. */
export function useCategories() {
  const [categories, setCategories] = useState<ICategory[]>(
    () => cacheService.get<ICategory[]>('categories') || []
  );

  useEffect(() => {
    if (cacheService.get<ICategory[]>('categories')) return;

    let active = true;
    apiClient
      .get('/categories/list')
      .then((response) => {
        const data: ICategory[] = response.data?.data || [];
        cacheService.set('categories', data, 10 * 60 * 1000);
        if (active) setCategories(data);
      })
      .catch(() => console.error('Error al cargar categorías'));

    return () => {
      active = false;
    };
  }, []);

  return categories;
}
