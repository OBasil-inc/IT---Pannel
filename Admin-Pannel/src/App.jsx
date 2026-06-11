import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Dashboard from "./pages/index";
import List_problem from "./pages/list_problem";
import List_wm from "./pages/list_wm";
import Problem from "./pages/problem";
import TanggungJawabIT from "./pages/TanggungJawabIT";
import Weekly_chekc from "./pages/wekkly_mountly_check";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>

          {/* Halaman login — publik, tidak perlu login */}
          <Route path="/login" element={<Login />} />

          {/* Semua halaman di bawah ini butuh login */}
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/problem" element={<ProtectedRoute><Problem /></ProtectedRoute>} />
          <Route path="/list-problem" element={<ProtectedRoute><List_problem /></ProtectedRoute>} />
          <Route path="/list-wm" element={<ProtectedRoute><List_wm /></ProtectedRoute>} />
          <Route path="/tanggung-jawab-it" element={<ProtectedRoute><TanggungJawabIT /></ProtectedRoute>} />
          <Route path="/weekly-monthly" element={<ProtectedRoute><Weekly_chekc /></ProtectedRoute>} />

          {/* Route tidak dikenal → redirect ke login */}
          <Route path="*" element={<Navigate to="/login" replace />} />

        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}