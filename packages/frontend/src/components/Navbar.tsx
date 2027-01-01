import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { useCartStore } from '@/store/cartStore';
import Logo from './Logo';
import { hidesSearch } from '@/hooks/useActiveSection';
import { CartIcon, SearchIcon } from './Icons';

interface NavbarProps {
  /** Muestra el carrito arriba cuando la barra inferior está oculta */
  showCart?: boolean;
}

/** Barra superior: en celular, logo y buscador en una sola línea. */
export default function Navbar({ showCart = false }: NavbarProps) {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const cartCount = useCartStore((state) => state.items.length);
  const [query, setQuery] = useState('');
  const [hidden, setHidden] = useState(false);
  const lastScrollY = useRef(0);
  const noSearch = hidesSearch(pathname);
  const typingTimer = useRef<number>();

  // El buscador refleja la búsqueda activa del catálogo
  useEffect(() => {
    window.clearTimeout(typingTimer.current); // si se cambió de página, no volver al catálogo
    const applied = pathname === '/products' ? new URLSearchParams(search).get('search') || '' : '';
    // No pisar lo que se está escribiendo (p. ej. un espacio al final)
    setQuery((current) => (current.trim() === applied ? current : applied));
    setHidden(false);
  }, [pathname, search]);

  useEffect(() => () => window.clearTimeout(typingTimer.current), []);

  // En celular se esconde al bajar y reaparece al subir
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (window.innerWidth >= 1024 || currentScrollY < 50) {
        setHidden(false);
      } else if (currentScrollY !== lastScrollY.current) {
        setHidden(currentScrollY > lastScrollY.current);
      }
      lastScrollY.current = currentScrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Lleva al catálogo con la búsqueda. Una búsqueda nueva arranca sin filtros
  const applySearch = (value: string) => {
    window.clearTimeout(typingTimer.current);
    const onCatalog = window.location.pathname === '/products';
    const current = new URLSearchParams(onCatalog ? window.location.search : '');
    const text = value.trim();
    if (onCatalog && text === (current.get('search') || '')) return;

    // Al borrar el texto, en cambio, los filtros se mantienen
    const params = text ? new URLSearchParams({ search: text }) : current;
    if (!text) {
      params.delete('search');
      params.delete('page');
    }
    const paramsText = params.toString();
    navigate(paramsText ? `/products?${paramsText}` : '/products', { replace: onCatalog });
  };

  // Busca solo mientras se escribe, tras una pausa corta
  const handleChange = (value: string) => {
    setQuery(value);
    window.clearTimeout(typingTimer.current);
    if (!value.trim() && pathname !== '/products') return;
    typingTimer.current = window.setTimeout(() => applySearch(value), 400);
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    applySearch(query);
    (document.activeElement as HTMLElement | null)?.blur(); // cierra el teclado del celular
  };

  return (
    <header
      className={clsx(
        'fixed top-0 left-0 lg:left-64 right-0 z-30 bg-dark-lighter border-b border-gray-800 transition-transform duration-300 focus-within:translate-y-0',
        hidden ? '-translate-y-full' : 'translate-y-0',
        noSearch && 'lg:hidden'
      )}
    >
      <div className="max-w-7xl mx-auto px-4 lg:px-8 py-3 flex items-center gap-3 lg:block">
        <div className={clsx('flex lg:hidden items-center justify-between', noSearch ? 'flex-1' : 'shrink-0')}>
          <Link to="/">
            <Logo height={40} />
          </Link>
          {showCart && (
            <Link to="/cart" aria-label="Ver carrito" className="relative p-1">
              <CartIcon className="w-6 h-6" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1.5 bg-primary text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>
          )}
        </div>

        {!noSearch && (
          <form onSubmit={handleSearch} role="search" className="relative flex-1 min-w-0">
            <input
              type="search"
              value={query}
              onChange={(e) => handleChange(e.target.value)}
              placeholder={window.innerWidth >= 1024 ? 'Buscar productos...' : 'Buscar...'}
              aria-label="Buscar productos"
              className="block w-full h-10 lg:h-11 pl-3 lg:pl-4 pr-[4.25rem] lg:pr-20 bg-dark-light border border-gray-700 rounded-lg lg:rounded-xl text-base lg:text-sm text-white placeholder-gray-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  if (pathname === '/products') applySearch('');
                  else window.clearTimeout(typingTimer.current);
                }}
                aria-label="Borrar búsqueda"
                className="absolute right-9 lg:right-11 top-0 h-10 w-8 lg:h-11 flex items-center justify-center text-xl text-gray-400 hover:text-white"
              >
                ×
              </button>
            )}
            <button
              type="submit"
              aria-label="Buscar"
              className="absolute right-0 top-0 h-10 w-10 lg:h-11 lg:w-11 flex items-center justify-center text-gray-400 hover:text-primary transition-colors"
            >
              <SearchIcon />
            </button>
          </form>
        )}
      </div>
    </header>
  );
}
