import { useLocation } from 'react-router-dom';

export type Section = 'home' | 'products' | 'cart' | 'orders' | 'profile' | 'admin' | null;

/** Sección del sitio en la que está el usuario, para marcarla en los menús. */
export function useActiveSection(): Section {
  const { pathname, hash } = useLocation();

  if (pathname === '/') return 'home';
  if (pathname.startsWith('/products')) return 'products';
  if (pathname === '/cart' || pathname === '/checkout') return 'cart';
  if (pathname === '/profile') return hash === '#pedidos' ? 'orders' : 'profile';
  if (['/login', '/register', '/change-password'].includes(pathname)) return 'profile';
  if (pathname.startsWith('/admin')) return 'admin';
  return null;
}

/** Destino para páginas privadas: si no hay sesión, pasa por el login y vuelve. */
export function privatePath(path: string, isLoggedIn: boolean) {
  return isLoggedIn ? path : `/login?redirect=${encodeURIComponent(path)}`;
}

/** El buscador de arriba va solo en Inicio y Catálogo. */
export function hidesSearch(pathname: string) {
  return !['/', '/products'].includes(pathname.replace(/(.)\/+$/, '$1'));
}
