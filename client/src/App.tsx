import { Routes, Route, Outlet } from "react-router-dom";

import Home from "./pages/Home";
import Movies from "./pages/Movies";
import MovieDetails from "./pages/MovieDetails";
import WatchMovie from "./pages/WatchMovie";
import Login from "./pages/Login";
import Register from "./pages/Register";
import MoviePayment from "./pages/MoviePayment";
import CustomerAccount from "./pages/CustomerAccount";
import CustomerDashboard from "./pages/CustomerDashboard";

import Footer from "./components/Footer";

import CustomerProtectedRoute from "./components/CustomerProtectedRoute";

import AdminLogin from "./pages/AdminLogin";
import AdminProtectedRoute from "./components/AdminProtectedRoute";
import AdminPayments from "./pages/AdminPayments";
import AdminDashboard from "./pages/AdminDashboard";
import AdminMovies from "./pages/AdminMovies";
import AdminCategories from "./pages/AdminCategories";
import AdminVideos from "./pages/AdminVideos";
import AdminCustomers from "./pages/AdminCustomers";

function PublicLayout() {
  return (
    <>
      <Outlet />
      <Footer />
    </>
  );
}

function App() {
  return (
    <Routes>
      {/* Public website pages */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/movies" element={<Movies />} />
        <Route path="/movies/:id" element={<MovieDetails />} />
        <Route path="/watch/:id" element={<WatchMovie />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/account" element={<CustomerAccount />} />
        <Route path="/movies/:id/payment" element={<MoviePayment />} />
      </Route>

      {/* Protected customer dashboard */}
      <Route element={<CustomerProtectedRoute />}>
        <Route path="/customer-dashboard" element={<CustomerDashboard />} />
      </Route>

      {/* Admin login */}
      <Route path="/admin/login" element={<AdminLogin />} />

      {/* Protected admin pages */}
      <Route element={<AdminProtectedRoute />}>
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/movies" element={<AdminMovies />} />
        <Route path="/admin/categories" element={<AdminCategories />} />
        <Route path="/admin/videos" element={<AdminVideos />} />
        <Route path="/admin/customers" element={<AdminCustomers />} />
        <Route path="/admin/payments" element={<AdminPayments />} />
      </Route>
    </Routes>
  );
}

export default App;
