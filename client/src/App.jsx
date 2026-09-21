import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Scores from "./pages/Scores";
import Charities from "./pages/Charities";
import Subscription from "./pages/Subscription";
import Draw from "./pages/Draw";
import WinnerProof from "./pages/WinnerProof";
import AdminDashboard from "./pages/AdminDashboard";

import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";

import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Home */}
          <Route
            path="/"
            element={
              <>
                <Navbar />
                <Home />
              </>
            }
          />

          {/* Public Authentication */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected User Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <>
                  <Navbar />
                  <Dashboard />
                </>
              </ProtectedRoute>
            }
          />

          <Route
            path="/scores"
            element={
              <ProtectedRoute>
                <>
                  <Navbar />
                  <Scores />
                </>
              </ProtectedRoute>
            }
          />

          <Route
            path="/charities"
            element={
              <ProtectedRoute>
                <>
                  <Navbar />
                  <Charities />
                </>
              </ProtectedRoute>
            }
          />

          <Route
            path="/subscription"
            element={
              <ProtectedRoute>
                <>
                  <Navbar />
                  <Subscription />
                </>
              </ProtectedRoute>
            }
          />

          <Route
            path="/draw"
            element={
              <ProtectedRoute>
                <>
                  <Navbar />
                  <Draw />
                </>
              </ProtectedRoute>
            }
          />

          <Route
            path="/winner-proof"
            element={
              <ProtectedRoute>
                <>
                  <Navbar />
                  <WinnerProof />
                </>
              </ProtectedRoute>
            }
          />

          {/* Protected Admin Route */}
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
