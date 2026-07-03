import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { manager } = useAuth();
  if (!manager) return <Navigate to="/login" replace />;
  return children;
}
