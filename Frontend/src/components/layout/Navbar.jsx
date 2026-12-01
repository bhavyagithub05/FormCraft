import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Layout, LogOut, Menu, X } from 'lucide-react';
import ThemeBtn from './ThemeBtn'; 
import { useAuth } from '../../context/AuthContext'; 

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const userInitial = user?.name?.trim()?.charAt(0).toUpperCase() || '?';

  const handleLogout = () => {
    logout();
    setIsMenuOpen(false);
    setIsProfileOpen(false);
    navigate('/login');
  };

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);

  useEffect(() => {
    if (!isProfileOpen) return undefined;

    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setIsProfileOpen(false);
      }
    };

    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isProfileOpen]);

  // Define paths where the Navbar should be hidden
  const hideNavbarPaths = ['/login', '/signup'];
  const isAuthPage = hideNavbarPaths.includes(location.pathname);
  const isFormPage = location.pathname.startsWith('/form/');
  const isBuilderPage = location.pathname === '/builder' || location.pathname.startsWith('/builder/');
  const isResponsesPage = location.pathname.startsWith('/responses/');

  // The form builder and responses page use their own page-level navigation.
  if (isAuthPage || isFormPage || isBuilderPage || isResponsesPage) {
    return null;
  }

  return (
    <nav className="bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800 shadow-sm sticky top-0 z-50 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo Section */}
          <div className="flex items-center gap-1">
            {isBuilderPage && (
              <Link
                to="/"
                aria-label="Back to dashboard"
                title="Back to dashboard"
                className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </Link>
            )}
            <Link to="/" className="flex items-center group">
              <div className="p-2 bg-blue-600 rounded-xl mr-2.5 group-hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20">
                <Layout className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                Form<span className="text-blue-600">Craft</span>
              </span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-3">
            <ThemeBtn />
            
            {user ? (
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => setIsProfileOpen(true)}
                  aria-label="Open profile menu"
                  aria-haspopup="dialog"
                  aria-expanded={isProfileOpen}
                  className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md hover:ring-4 hover:ring-blue-100 dark:hover:ring-slate-700 transition"
                >
                  <span className="text-sm font-bold">{userInitial}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <Link 
                  to="/login" 
                  className="px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-blue-600 transition-colors"
                >
                  Sign In
                </Link>
                <Link 
                  to="/signup" 
                  className="px-5 py-2.5 bg-slate-900 dark:bg-blue-600 text-white text-sm font-bold rounded-xl hover:bg-slate-800 dark:hover:bg-blue-700 transition-all shadow-md active:scale-95"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Toggle & Theme */}
          <div className="md:hidden flex items-center space-x-3">
            <ThemeBtn />
            {user ? (
              <button
                type="button"
                onClick={() => setIsProfileOpen(true)}
                aria-label="Open profile menu"
                aria-haspopup="dialog"
                aria-expanded={isProfileOpen}
                className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md"
              >
                <span className="text-sm font-bold">{userInitial}</span>
              </button>
            ) : (
              <button 
                onClick={toggleMenu}
                aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
                className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {isMenuOpen && !user && (
        <div className="md:hidden bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 px-4 pt-2 pb-6 space-y-3 shadow-2xl animate-in slide-in-from-top-2 duration-200">
          <div className="space-y-1">
            <div className="grid grid-cols-1 gap-2 pt-2">
              <Link 
                to="/login" 
                onClick={() => setIsMenuOpen(false)}
                className="w-full text-center px-4 py-3 text-slate-700 dark:text-slate-200 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
              >
                Sign In
              </Link>
              <Link 
                to="/signup" 
                onClick={() => setIsMenuOpen(false)}
                className="w-full text-center px-4 py-3 bg-blue-600 text-white font-bold rounded-xl shadow-lg"
              >
                Sign Up Free
              </Link>
            </div>
          </div>
        </div>
      )}

      {isProfileOpen && user && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 px-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setIsProfileOpen(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-dialog-title"
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 id="profile-dialog-title" className="text-lg font-bold text-slate-900 dark:text-white">
                Your account
              </h2>
              <button
                type="button"
                onClick={() => setIsProfileOpen(false)}
                aria-label="Close profile dialog"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white">
                <span className="text-xl font-bold">{userInitial}</span>
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 dark:text-white truncate">{user.name}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center justify-center w-full px-4 py-3 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 font-semibold hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors"
            >
              <LogOut className="w-5 h-5 mr-2" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;