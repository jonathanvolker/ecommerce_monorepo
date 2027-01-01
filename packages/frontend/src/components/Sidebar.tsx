import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { useAuthStore } from '@/store/authStore';
import { useCartStore } from '@/store/cartStore';
import { useCategories } from '@/hooks/useCategories';
import { useLogout } from '@/hooks/useLogout';
import { privatePath, useActiveSection } from '@/hooks/useActiveSection';
import Logo from './Logo';
import {
  CartIcon,
  CatalogIcon,
  ChevronDownIcon,
  HomeIcon,
  LogoutIcon,
  OrdersIcon,
  SettingsIcon,
  UserIcon,
} from './Icons';

const itemClass = (active: boolean) =>
  clsx(
    'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
    active ? 'bg-primary/15 text-primary' : 'text-gray-300 hover:bg-dark-light hover:text-white'
  );

function SubLink({ to, active, children }: { to: string; active: boolean; children: ReactNode }) {
  return (
    <Link
      to={to}
      aria-current={active ? 'page' : undefined}
      className={clsx(
        'block px-3 py-1.5 rounded-lg text-sm transition-colors',
        active ? 'text-primary font-semibold' : 'text-gray-400 hover:text-white'
      )}
    >
      {children}
    </Link>
  );
}

/** Menú lateral fijo. Solo se muestra en pantallas grandes (lg en adelante). */
export default function Sidebar() {
  const user = useAuthStore((state) => state.user);
  const cartCount = useCartStore((state) => state.items.length);
  const categories = useCategories();
  const logout = useLogout();
  const section = useActiveSection();
  const [searchParams] = useSearchParams();
  const [catalogOpen, setCatalogOpen] = useState(true);

  const inCatalog = section === 'products';
  const category = inCatalog ? searchParams.get('category') : null;
  const onSale = inCatalog && searchParams.get('isOnSale') === 'true';
  const featured = inCatalog && searchParams.get('isFeatured') === 'true';

  return (
    <aside className="hidden lg:flex flex-col fixed inset-y-0 left-0 w-64 z-30 bg-dark-lighter border-r border-gray-800">
      <Link to="/" className="px-6 pt-6 pb-5 flex-shrink-0">
        <Logo height={46} />
      </Link>

      <nav aria-label="Principal" className="flex-1 overflow-y-auto px-3 pb-4 space-y-1">
        <Link to="/" className={itemClass(section === 'home')}>
          <HomeIcon /> Inicio
        </Link>

        <div>
          <div className={clsx(itemClass(inCatalog), '!p-0')}>
            <Link to="/products" className="flex flex-1 items-center gap-3 pl-3 py-2.5">
              <CatalogIcon /> Catálogo
            </Link>
            <button
              type="button"
              onClick={() => setCatalogOpen(!catalogOpen)}
              aria-expanded={catalogOpen}
              aria-label={catalogOpen ? 'Ocultar categorías' : 'Mostrar categorías'}
              className="p-2.5"
            >
              <ChevronDownIcon
                className={clsx('w-4 h-4 transition-transform', catalogOpen && 'rotate-180')}
              />
            </button>
          </div>

          {catalogOpen && (
            <div className="ml-5 mt-1 pl-2 border-l border-gray-700">
              <SubLink to="/products?isOnSale=true" active={onSale}>
                Ofertas
              </SubLink>
              <SubLink to="/products?isFeatured=true" active={featured}>
                Destacados
              </SubLink>
              {categories.map((cat) => (
                <SubLink
                  key={cat._id}
                  to={`/products?category=${encodeURIComponent(cat.name)}`}
                  active={category === cat.name}
                >
                  {cat.name}
                </SubLink>
              ))}
            </div>
          )}
        </div>

        <Link to="/cart" className={itemClass(section === 'cart')}>
          <CartIcon /> Carrito
          {cartCount > 0 && (
            <span className="ml-auto bg-primary text-white text-xs font-bold rounded-full min-w-5 h-5 px-1.5 flex items-center justify-center">
              {cartCount}
            </span>
          )}
        </Link>
        <Link to={privatePath('/profile#pedidos', !!user)} className={itemClass(section === 'orders')}>
          <OrdersIcon /> Pedidos
        </Link>
        {user && (
          <Link to="/profile" className={itemClass(section === 'profile')}>
            <UserIcon /> Perfil
          </Link>
        )}
      </nav>

      <div className="flex-shrink-0 border-t border-gray-800 p-3 space-y-1">
        {user ? (
          <>
            <div className="px-3 py-2">
              <p className="text-sm font-semibold truncate">{user.firstName}</p>
              <p className="text-xs text-gray-400 truncate">{user.email}</p>
            </div>
            {user.isAdmin && (
              <Link to="/admin" className={itemClass(section === 'admin')}>
                <SettingsIcon /> Panel Admin
              </Link>
            )}
            <button type="button" onClick={logout} className={clsx(itemClass(false), 'w-full')}>
              <LogoutIcon /> Cerrar sesión
            </button>
          </>
        ) : (
          <div className="space-y-2 p-1">
            <Link to="/login" className="btn-primary block text-center !py-2.5 text-sm">
              Ingresar
            </Link>
            <Link to="/register" className="btn-secondary block text-center !py-2.5 text-sm">
              Registrarse
            </Link>
          </div>
        )}
      </div>
    </aside>
  );
}
