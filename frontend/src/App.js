import React, { useState, useEffect, createContext } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import axios from "axios";
import { Toaster } from "sonner";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Onboarding from "./pages/Onboarding";
import Dashboard from "./pages/Dashboard";
import Rooms from "./pages/Rooms";
import Guests from "./pages/Guests";
import CheckIn from "./pages/CheckIn";
import Sales from "./pages/Sales";
import Reports from "./pages/ReportsNew";
import Pricing from './pages/Pricing';
import Billing from './pages/Billing';
import Cleaning from "./pages/Cleaning";
import Settings from "./pages/Settings";
import Reservations from "./pages/Reservations";
import Users from "./pages/Users";
import Layout from "./components/Layout";
import "@/App.css";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const AuthContext = createContext(null);

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(!!localStorage.getItem('token'));
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user') || 'null'));
  const [hotel, setHotel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(localStorage.getItem('token'));

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchUser();
    } else {
      setLoading(false);
    }
  }, [token]);

  const fetchUser = async () => {
    try {
      const response = await axios.get(`${API}/auth/me`);
      setUser(response.data);
      setIsAuthenticated(true); // Set isAuthenticated to true on successful fetch

      // Fetch hotel info
      try {
        const hotelResponse = await axios.get(`${API}/hotels/me`);
        setHotel(hotelResponse.data);
      } catch (err) {
        console.error('Erro ao buscar hotel:', err);
      }
    } catch (error) {
      console.error('Erro ao buscar usuário:', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = (newToken, userData) => {
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(userData)); // Store user data
    setToken(newToken);
    setUser(userData);
    setIsAuthenticated(true); // Set isAuthenticated to true on login
    axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user'); // Clear user data
    setToken(null);
    setUser(null);
    setHotel(null);
    setIsAuthenticated(false); // Set isAuthenticated to false on logout
    delete axios.defaults.headers.common['Authorization'];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-navy-50">
        <div className="text-navy-500 font-roboto-condensed text-xl">Carregando...</div>
      </div>
    );
  }

  // Check if user needs onboarding
  const needsOnboarding = user && hotel && !hotel.onboarding_completed;

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, login, logout, hotel, setHotel }}>
      <BrowserRouter>
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
          <Route path="/signup" element={user ? <Navigate to="/" /> : <Signup />} />

          {/* Onboarding route */}
          <Route
            path="/onboarding"
            element={
              user ? <Onboarding /> : <Navigate to="/signup" />
            }
          />

          {/* Protected routes */}
          <Route
            path="/"
            element={
              user ? (
                needsOnboarding ? <Navigate to="/onboarding" /> : <Layout />
              ) : (
                <Navigate to="/login" />
              )
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="rooms" element={<Rooms />} />
            <Route path="guests" element={<Guests />} />
            <Route path="checkin" element={<CheckIn />} />
            <Route path="sales" element={<Sales />} />
            <Route path="reports" element={<Reports />} />
            <Route path="cleaning" element={<Cleaning />} />
            <Route path="reservations" element={<Reservations />} />
            <Route path="users" element={<Users />} />
            <Route path="settings" element={<Settings />} />
            <Route path="pricing" element={<Pricing />} />
            <Route path="billing" element={<Billing />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" richColors />
    </AuthContext.Provider>
  );
}

export default App;