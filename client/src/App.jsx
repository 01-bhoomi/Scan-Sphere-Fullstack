import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Signup from "./pages/Signup.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import QrDetail from "./pages/QrDetail.jsx";
import LinkStatus from "./pages/LinkStatus.jsx";
import Unlock from "./pages/Unlock.jsx";

export default function App() {
  return (
    <>
      <div className="bg-orbs" aria-hidden="true" />
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/qr/:id"
            element={
              <ProtectedRoute>
                <QrDetail />
              </ProtectedRoute>
            }
          />
          <Route path="/link/not-found" element={<LinkStatus kind="not-found" />} />
          <Route path="/link/expired" element={<LinkStatus kind="expired" />} />
          <Route path="/link/unlock/:code" element={<Unlock />} />
          <Route path="*" element={<LinkStatus kind="not-found" />} />
        </Routes>
      </main>
    </>
  );
}