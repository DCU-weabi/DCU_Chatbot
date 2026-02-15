import { BrowserRouter, Routes, Route } from "react-router-dom";

import RolePage from "@/pages/RolePage";
import LoginPage from "@/pages/LoginPage";
import Home from "@/pages/Home";

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RolePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/home" element={<Home />} />
      </Routes>
    </BrowserRouter>
  );
}
