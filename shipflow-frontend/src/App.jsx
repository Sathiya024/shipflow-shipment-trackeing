
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import MyShipments from "./pages/MyShipments";
import CreateShipment from "./pages/CreateShipment";
import TrackShipment from "./pages/TrackShipment";
import Profile from "./pages/Profile";

import DeliveryStaffDashboard from "./pages/DeliveryStaffDashboard";
import AdminDashboard from "./pages/AdminDashboard";

import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Public pages */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/track" element={<TrackShipment />} />

        {/* Customer dashboard */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        {/* Customer shipments */}
        <Route
          path="/my-shipments"
          element={
            <ProtectedRoute>
              <MyShipments />
            </ProtectedRoute>
          }
        />

        {/* Create shipment */}
        <Route
          path="/create-shipment"
          element={
            <ProtectedRoute>
              <CreateShipment />
            </ProtectedRoute>
          }
        />

        {/* User profile */}
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />

        {/* Delivery staff dashboard */}
        <Route
          path="/delivery-dashboard"
          element={
            <ProtectedRoute>
              <DeliveryStaffDashboard />
            </ProtectedRoute>
          }
        />

        {/* Admin dashboard */}
        <Route
          path="/admin-dashboard"
          element={
            <ProtectedRoute>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
