import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Navbar } from './layouts/Navbar';
import { Footer } from './layouts/Footer';
import { DashboardLayout } from './layouts/DashboardLayout';

// Public pages
import { HomePage } from './pages/HomePage';
import { ServicesPage } from './pages/ServicesPage';
import { WorkersPage } from './pages/WorkersPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

// Customer pages
import { CustomerDashboardPage } from './pages/customer/CustomerDashboardPage';
import { CustomerOrdersPage } from './pages/customer/CustomerOrdersPage';
import { CustomerPaymentsPage } from './pages/customer/CustomerPaymentsPage';
import { CreateOrderPage } from './pages/customer/CreateOrderPage';
import { OrderDetailsPage } from './pages/customer/OrderDetailsPage';

// Worker pages
import { WorkerDashboardPage } from './pages/worker/WorkerDashboardPage';
import { WorkerAssignmentsPage } from './pages/worker/WorkerAssignmentsPage';
import { WorkerProfilePage } from './pages/worker/WorkerProfilePage';
import { WorkerServicesPage } from './pages/worker/WorkerServicesPage';

// Admin pages
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="flex flex-col min-h-screen">
          <Navbar />
          <div className="flex-1">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<HomePage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/workers" element={<WorkersPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Shared Authenticated Routes */}
              <Route element={<ProtectedRoute />}>
                <Route path="/orders/:id" element={<OrderDetailsPage />} />
              </Route>

              {/* Customer Portal */}
              <Route element={<ProtectedRoute allowedRoles={['CUSTOMER']} />}>
                <Route element={<DashboardLayout />}>
                  <Route path="/customer/dashboard" element={<CustomerDashboardPage />} />
                  <Route path="/customer/orders" element={<CustomerOrdersPage />} />
                  <Route path="/customer/payments" element={<CustomerPaymentsPage />} />
                </Route>
                <Route path="/customer/orders/create" element={<CreateOrderPage />} />
              </Route>

              {/* Worker Portal */}
              <Route element={<ProtectedRoute allowedRoles={['WORKER']} />}>
                <Route element={<DashboardLayout />}>
                  <Route path="/worker/dashboard" element={<WorkerDashboardPage />} />
                  <Route path="/worker/assignments" element={<WorkerAssignmentsPage />} />
                  <Route path="/worker/profile" element={<WorkerProfilePage />} />
                  <Route path="/worker/services" element={<WorkerServicesPage />} />
                </Route>
              </Route>

              {/* Admin Portal */}
              <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
                <Route element={<DashboardLayout />}>
                  <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
                  <Route path="/admin/workers" element={<AdminDashboardPage />} />
                  <Route path="/admin/categories" element={<AdminDashboardPage />} />
                  <Route path="/admin/services" element={<AdminDashboardPage />} />
                  <Route path="/admin/orders" element={<AdminDashboardPage />} />
                  <Route path="/admin/payments" element={<AdminDashboardPage />} />
                </Route>
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
