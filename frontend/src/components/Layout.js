import React, { useContext } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../App';
import { LayoutDashboard, DoorOpen, Users, ShoppingCart, FileText, Sparkles, Settings, LogOut, CalendarCheck, UserCog, CreditCard, Menu, X } from 'lucide-react';

const Layout = () => {
  const { user, logout } = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const menuItems = [
    { path: '/', icon: LayoutDashboard, label: 'Dashboard', testId: 'nav-dashboard' },
    { path: '/rooms', icon: DoorOpen, label: 'Quartos', testId: 'nav-rooms' },
    { path: '/guests', icon: Users, label: 'Clientes', testId: 'nav-guests' },
    { path: '/checkin', icon: DoorOpen, label: 'Check-in', testId: 'nav-checkin' },
    { path: '/reservations', icon: CalendarCheck, label: 'Reservas', testId: 'nav-reservations' },
    { path: '/sales', icon: ShoppingCart, label: 'Vendas', testId: 'nav-sales' },
    { path: '/reports', icon: FileText, label: 'Relatórios', testId: 'nav-reports' },
    { path: '/cleaning', icon: Sparkles, label: 'Limpeza', testId: 'nav-cleaning' },
    ...(user?.role === 'manager' ? [{ path: '/users', icon: UserCog, label: 'Funcionários', testId: 'nav-users' }] : []),
    { path: '/billing', icon: CreditCard, label: 'Assinatura', testId: 'nav-billing' },
    { path: '/settings', icon: Settings, label: 'Configurações', testId: 'nav-settings' },
  ];

  return (
    <div className="flex h-screen bg-navy-50 overflow-hidden">
      {/* Mobile Menu Button */}
      <button
        className="md:hidden fixed top-4 right-4 z-50 bg-navy-500 text-white p-2 rounded-md shadow-lg"
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
      >
        {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Sidebar Overlay for Mobile */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed md:relative z-40 w-64 h-full bg-navy-500 text-white flex flex-col transition-transform duration-300 ease-in-out shadow-xl
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
        data-testid="sidebar"
      >
        <div className="p-6 border-b border-white/10 flex items-center justify-between">
          <h1 className="font-roboto-condensed text-2xl font-bold tracking-tight uppercase">
            HotelFlow <span className="text-gold-500">Pro</span>
          </h1>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                data-testid={item.testId}
                className={`sidebar-item flex items-center gap-3 px-4 py-3 rounded-md transition-colors ${isActive ? 'active' : 'hover:bg-white/5'
                  }`}
                onClick={() => setIsSidebarOpen(false)}
              >
                <Icon className="w-5 h-5" strokeWidth={1.5} />
                <span className="font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="flex items-center gap-3 px-4 py-2 mb-2">
            <div className="w-10 h-10 rounded-full bg-gold-500 flex items-center justify-center text-navy-500 font-bold">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1">
              <p className="font-medium text-sm">{user?.name}</p>
              <p className="text-xs text-white/60 capitalize">{user?.role === 'manager' ? 'Gerente' : 'Recepcionista'}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            data-testid="logout-btn"
            className="w-full flex items-center gap-3 px-4 py-3 rounded-md hover:bg-white/10 transition-all"
          >
            <LogOut className="w-5 h-5" strokeWidth={1.5} />
            <span className="font-medium">Sair</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;