import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  ShoppingBag,
  ListOrdered,
  CreditCard,
  User,
  ShieldCheck,
  FolderTree,
  Hammer,
  CheckCircle,
  Clock,
  Sparkles
} from 'lucide-react';

export const DashboardLayout: React.FC = () => {
  const { user } = useAuth();

  const getLinks = () => {
    if (user?.role === 'CUSTOMER') {
      return [
        { to: '/customer/dashboard', label: 'Overview', icon: Clock },
        { to: '/services', label: 'Browse Services', icon: ShoppingBag },
        { to: '/customer/orders', label: 'My Orders', icon: ListOrdered },
        { to: '/customer/payments', label: 'Payment History', icon: CreditCard },
      ];
    }
    if (user?.role === 'WORKER') {
      return [
        { to: '/worker/dashboard', label: 'Overview', icon: Clock },
        { to: '/worker/assignments', label: 'Order Assignments', icon: ListOrdered },
        { to: '/worker/services', label: 'My Services & Pricing', icon: Hammer },
        { to: '/worker/profile', label: 'Edit Profile & Skills', icon: User },
      ];
    }
    if (user?.role === 'ADMIN') {
      return [
        { to: '/admin/dashboard', label: 'Platform Overview', icon: Sparkles },
        { to: '/admin/workers', label: 'Worker Approvals', icon: ShieldCheck },
        { to: '/admin/categories', label: 'Categories', icon: FolderTree },
        { to: '/admin/services', label: 'Services Catalog', icon: Hammer },
        { to: '/admin/orders', label: 'All Orders', icon: ListOrdered },
        { to: '/admin/payments', label: 'Payments & Refunds', icon: CreditCard },
      ];
    }
    return [];
  };

  const links = getLinks();

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gray-50 flex flex-col md:flex-row">
      {/* Mobile Navigation */}
      <div className="md:hidden bg-white border-b border-gray-200 px-4 py-2.5 flex items-center gap-2 overflow-x-auto">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`
              }
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{link.label}</span>
            </NavLink>
          );
        })}
      </div>

      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 hidden md:block py-6 px-4">
        <div className="mb-6 px-3">
          <span className="text-xs uppercase tracking-wider font-bold text-gray-600">
            {user?.role} PORTAL
          </span>
          <h2 className="text-lg font-bold text-gray-900 mt-1 truncate">{user?.fullName}</h2>
          <p className="text-xs text-gray-600 truncate">{user?.email}</p>
        </div>

        <nav className="space-y-1">
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                      : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                <span>{link.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
        <Outlet />
      </main>
    </div>
  );
};
