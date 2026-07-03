import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Queues from './pages/Queues';
import QueueDetail from './pages/QueueDetail';
import Dashboard from './pages/Dashboard';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/queues" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/queues"
            element={
              <ProtectedRoute>
                <Queues />
              </ProtectedRoute>
            }
          />
          <Route
            path="/queues/:id"
            element={
              <ProtectedRoute>
                <QueueDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/queues" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
