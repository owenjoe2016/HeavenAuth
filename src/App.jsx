import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import RegisterKey from './pages/RegisterKey';
import SystemManagement from './pages/SystemManagement';
import GameManagement from './pages/GameManagement';
import Statistics from './pages/Statistics';
import KeyHistory from './pages/KeyHistory';
import FileManagement from './pages/FileManagement';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/system" element={<SystemManagement />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/games" element={<ProtectedRoute><GameManagement /></ProtectedRoute>} />
        <Route path="/files" element={<ProtectedRoute><FileManagement /></ProtectedRoute>} />
        <Route path="/statistics" element={<ProtectedRoute><Statistics /></ProtectedRoute>} />
        <Route path="/key-history/:keyID" element={<ProtectedRoute><KeyHistory /></ProtectedRoute>} />
        <Route path="/register" element={<ProtectedRoute><RegisterKey /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </Router>
  );
}

const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('adminToken');
  return token ? children : <Navigate to="/login" />;
};

export default App;
