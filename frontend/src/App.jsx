import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';

import { AuthProvider } from './context/AuthContext';

import HomePage from './pages/HomePage';
import CategoryPage from './pages/CategoryPage';
import CollectionPage from './pages/CollectionPage';
import ProductDetailPage from './pages/ProductDetailPage';
import SearchPage from './pages/SearchPage';

import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-4">
          <h2 className="font-serif text-2xl text-charcoal">Unable to Display Page</h2>
          <p className="text-xs text-subText">
            An unexpected error occurred while rendering this creation.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <button
              onClick={() => window.location.reload()}
              className="btn-gold px-6 py-2.5 text-xs uppercase tracking-widest font-semibold"
            >
              Reload
            </button>
            <a
              href="/"
              className="btn-outline-charcoal px-6 py-2.5 text-xs uppercase tracking-widest font-semibold"
            >
              Return Home
            </a>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function CategoryDirectRoute({ slug }) {
  return <Navigate to={`/category/${slug}`} replace />;
}

function AppShell() {
  return (
    <div className="flex flex-col min-h-screen bg-ivory text-mainText font-sans selection:bg-gold selection:text-white">
      <Navbar />

      <main className="flex-1">
        <ErrorBoundary>
          <Routes>
            {/* Public Storefront Routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/category/:slug" element={<CategoryPage />} />
            <Route path="/collections/:slug" element={<CollectionPage />} />
            <Route path="/product/:slug" element={<ProductDetailPage />} />

            {/* Direct category shortcuts for all 9 categories */}
            <Route path="/rings" element={<CategoryDirectRoute slug="rings" />} />
            <Route path="/bracelets" element={<CategoryDirectRoute slug="bracelets" />} />
            <Route path="/necklace" element={<CategoryDirectRoute slug="necklace" />} />
            <Route path="/necklaces" element={<CategoryDirectRoute slug="necklace" />} />
            <Route path="/earrings" element={<CategoryDirectRoute slug="earrings" />} />
            <Route path="/bangles" element={<CategoryDirectRoute slug="bangles" />} />
            <Route path="/nosepin" element={<CategoryDirectRoute slug="nosepin" />} />
            <Route path="/nosepins" element={<CategoryDirectRoute slug="nosepin" />} />
            <Route path="/chain" element={<CategoryDirectRoute slug="chain" />} />
            <Route path="/chains" element={<CategoryDirectRoute slug="chain" />} />
            <Route path="/mangalsutra" element={<CategoryDirectRoute slug="mangalsutra" />} />
            <Route path="/mangalsutras" element={<CategoryDirectRoute slug="mangalsutra" />} />
            <Route path="/brooches" element={<CategoryDirectRoute slug="brooches" />} />

            {/* Admin Protected Routes */}
            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin/forgot-password" element={<AdminLogin initialStep="request" />} />
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            {/* Fallback to Home */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ErrorBoundary>
      </main>

      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </BrowserRouter>
  );
}
