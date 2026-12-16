import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { Cart, CustomerAccount, CustomerLogin, StaffOrders } from './pages/Shop.jsx';
import Catalog from './pages/Catalog.jsx';
import Login from './pages/Login.jsx';
import Home from './pages/Home.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Products from './pages/Products.jsx';
import Sales from './pages/Sales.jsx';
import Customers from './pages/Customers.jsx';
import AdminLayout from './components/AdminLayout.jsx';

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="center-note">Cargando…</p>;
  if (!user) return <Navigate to="/admin/login" replace />;
  return children;
}

function AdminOnly({ children }) {
  const { user } = useAuth();
  return user.role === 'admin' ? children : <Navigate to="/admin" replace />;
}

export default function App() {
  const { state } = useLocation();
  return (
    <Routes>
      <Route path="/" element={<Catalog />} />
      <Route path="/catalogo" element={<Catalog />} />
      <Route path="/clientes/acceso" element={<CustomerLogin />} />
      <Route path="/carrito" element={<Cart />} />
      <Route path="/mi-cuenta" element={<CustomerAccount confirmedOrder={state?.confirmedOrder} />} />
      <Route path="/admin/login" element={<Login />} />
      <Route
        path="/admin"
        element={
          <RequireAuth>
            <AdminLayout />
          </RequireAuth>
        }
      >
        <Route index element={<Home />} />
        <Route path="panel" element={<AdminOnly><Dashboard /></AdminOnly>} />
        <Route path="productos" element={<Products />} />
        <Route path="pedidos" element={<StaffOrders />} />
        <Route path="ventas" element={<Sales />} />
        <Route path="clientes" element={<Customers />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
