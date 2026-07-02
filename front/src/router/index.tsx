import { BrowserRouter, Routes, Route } from "react-router-dom";

import RolePage from "@/pages/RolePage";
import LoginPage from "@/pages/LoginPage";
import SignupPage from "@/pages/SignupPage";
import Home from "@/pages/Home";
import AdminPage from "@/pages/AdminPage";
import MyPage from "@/pages/MyPage";
import ProtectedRoute from "@/components/auth/ProtectedRoute";

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RolePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/staff-login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route
          path="/home"
          element={
            <ProtectedRoute allow={["guest", "student"]} redirectTo="/admin">
              <Home />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute allow={["admin"]} redirectTo="/login">
              <AdminPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/mypage"
          element={
            <ProtectedRoute allow={["student", "admin"]} redirectTo="/login">
              <MyPage />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
