import { useState, useEffect, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getForms, getDashboardStats, deleteForm, updateForm } from '../services/api';
import { FileText, ExternalLink, Database, Activity, BarChart3, CheckCircle2, Trash2, Edit3, Search, ListFilter, FilePlus2, X } from 'lucide-react';
import ConfirmModal from '../components/common/ConfirmModal';
import Toast from '../components/common/Toast';


const Dashboard = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [forms, setForms] = useState([]);
  const [averageResponses, setAverageResponses] = useState(0);
  const [loading, setLoading] = useState(true);
  const [formSearch, setFormSearch] = useState('');
  const [formStatusFilter, setFormStatusFilter] = useState('all');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [formToDelete, setFormToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState(() => location.state?.toast ?? null);
  const closeToast = useCallback(() => setToast(null), []);
  const normalizedFormSearch = formSearch.trim().toLowerCase();
  const filteredForms = forms.filter((form) => {
    const status = form.isActive === false ? 'inactive' : 'active';
    const matchesSearch = `${form.title || ''} ${status}`.toLowerCase().includes(normalizedFormSearch);
    const matchesStatus = formStatusFilter === 'all' || status === formStatusFilter;
    return matchesSearch && matchesStatus;
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('hide-scrollbar');
    return () => root.classList.remove('hide-scrollbar');
  }, []);

  useEffect(() => {
    const fetchMyForms = async () => {
      try {
        const [formsResponse, statsResponse] = await Promise.all([
          getForms(),
          getDashboardStats()
        ]);
        setForms(formsResponse.data);
        setAverageResponses(statsResponse.data.averageResponses);
      } catch (error) {
        console.error('Error fetching forms:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchMyForms();
  }, []);

  useEffect(() => {
    if (location.state?.toast) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const handleDelete = async () => {
    if (!formToDelete || isDeleting) return;

    setIsDeleting(true);
    try {
      await deleteForm(formToDelete._id);
      setForms(currentForms => currentForms.filter(form => form._id !== formToDelete._id));
      setFormToDelete(null);

      try {
        const statsResponse = await getDashboardStats();
        setAverageResponses(statsResponse.data.averageResponses);
      } catch (error) {
        console.error('Error refreshing dashboard stats:', error);
      }
    } catch (error) {
      console.error("Failed to delete form:", error);
      alert("Failed to delete form.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleActive = async (form) => {
    const isActive = form.isActive !== false;

    try {
      const response = await updateForm(form._id, { isActive: !isActive });
      setForms(currentForms => currentForms.map(currentForm => (
        currentForm._id === form._id
          ? { ...currentForm, isActive: response.data.form.isActive }
          : currentForm
      )));
    } catch (error) {
      console.error('Failed to update form status:', error);
      alert('Failed to update form status.');
    }
  };

  return (
    // Updated: Changed bg-slate-50 to also have dark:bg-slate-900
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 py-10 px-4 sm:px-6 lg:px-8 transition-colors duration-300">
      <Toast
        message={toast?.message}
        type={toast?.type}
        onClose={closeToast}
      />
      <ConfirmModal
        isOpen={Boolean(formToDelete)}
        title="Delete this form?"
        message={`Are you sure you want to delete "${formToDelete?.title}"? This cannot be undone.`}
        confirmText="Delete Form"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setFormToDelete(null)}
      />
      <div className="max-w-6xl mx-auto">
        
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 sm:mb-10">
          <div>
            {/* Updated: dark:text-white */}
            <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">My Workspace</h1>
            <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">Manage your forms and view responses.</p>
          </div>
          <Link 
            to="/builder" 
            className="hidden lg:flex w-full sm:w-auto justify-center bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-6 rounded-lg transition-all shadow-sm hover:shadow items-center"
          >
            + Create New Form
          </Link>
        </div>

        {/* Quick Stats Banner */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4 lg:gap-6 mb-6 sm:mb-10">
          {/* Stat Card 1 */}
          <div className="bg-white dark:bg-slate-800 rounded-xl p-2 sm:p-4 lg:p-6 shadow-sm border border-gray-100 dark:border-slate-700 flex flex-col sm:flex-row items-center transition-colors">
            <div className="p-1.5 sm:p-2.5 lg:p-3 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 mb-1.5 sm:mb-0 sm:mr-3 lg:mr-4">
              <FileText className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
            </div>
            <div className="min-w-0 text-center sm:text-left">
              <p className="text-[10px] leading-tight sm:text-xs lg:text-sm font-medium text-gray-500 dark:text-gray-400">Total Forms</p>
              <p className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800 dark:text-white">{loading ? '-' : forms.length}</p>
            </div>
          </div>

          {/* Stat Card 2 */}
          <div className="bg-white dark:bg-slate-800 rounded-xl p-2 sm:p-4 lg:p-6 shadow-sm border border-gray-100 dark:border-slate-700 flex flex-col sm:flex-row items-center transition-colors">
            <div className="p-1.5 sm:p-2.5 lg:p-3 rounded-full bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 mb-1.5 sm:mb-0 sm:mr-3 lg:mr-4">
              <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
            </div>
            <div className="min-w-0 text-center sm:text-left">
              <p className="text-[10px] leading-tight sm:text-xs lg:text-sm font-medium text-gray-500 dark:text-gray-400">Active Forms</p>
              <p className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800 dark:text-white">{loading ? '-' : forms.filter(form => form.isActive !== false).length}</p>
            </div>
          </div>

          {/* Stat Card 3 */}
          <div className="bg-white dark:bg-slate-800 rounded-xl p-2 sm:p-4 lg:p-6 shadow-sm border border-gray-100 dark:border-slate-700 flex flex-col sm:flex-row items-center transition-colors">
            <div className="p-1.5 sm:p-2.5 lg:p-3 rounded-full bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 mb-1.5 sm:mb-0 sm:mr-3 lg:mr-4">
              <BarChart3 className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
            </div>
            <div className="min-w-0 text-center sm:text-left">
              <p className="text-[10px] leading-tight sm:text-xs lg:text-sm font-medium text-gray-500 dark:text-gray-400">
                <span className="sm:hidden">Avg. Responses</span>
                <span className="hidden sm:inline">Average Responses per Form</span>
              </p>
              <p className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800 dark:text-white">{loading ? '-' : averageResponses.toFixed(1)}</p>
            </div>
          </div>
        </div>
        
        {/* Forms Grid Section Title */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <h2 className="text-xl font-bold text-gray-800 dark:text-white">Recent Forms</h2>
          <div className="flex w-full sm:w-auto gap-2">
            <div className="relative min-w-0 flex-1 sm:w-72">
              <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                aria-label="Search forms by title or status"
                placeholder="Search forms..."
                value={formSearch}
                onChange={(event) => setFormSearch(event.target.value)}
                className="w-full pl-10 pr-20 py-2 rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-gray-800 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="absolute inset-y-0 right-1 flex items-center">
                {formSearch && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    title="Clear search"
                    onClick={() => setFormSearch('')}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-300 dark:hover:bg-slate-700 dark:hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <X aria-hidden="true" className="w-4 h-4" />
                  </button>
                )}
                <div className="relative">
                  <button
                    type="button"
                    aria-label="Filter forms by status"
                    aria-expanded={isFilterOpen}
                    onClick={() => setIsFilterOpen((isOpen) => !isOpen)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-md text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <ListFilter aria-hidden="true" className="w-4 h-4" />
                  </button>
                  {isFilterOpen && (
                    <div className="absolute right-0 z-10 mt-2 w-40 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-1 shadow-lg">
                      {[
                        { value: 'all', label: 'All forms' },
                        { value: 'active', label: 'Active' },
                        { value: 'inactive', label: 'Inactive' }
                      ].map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => {
                            setFormStatusFilter(option.value);
                            setIsFilterOpen(false);
                          }}
                          className={`w-full rounded-md px-3 py-2 text-left text-sm ${
                            formStatusFilter === option.value
                              ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                              : 'text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
            <Link
              to="/builder"
              aria-label="Create new form"
              title="Create new form"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm transition-colors hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 lg:hidden"
            >
              <FilePlus2 aria-hidden="true" className="h-5 w-5" />
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Activity className="w-10 h-10 text-blue-500 animate-spin mb-4" />
            <p className="text-gray-500 dark:text-gray-400 font-medium">Loading your workspace...</p>
          </div>
        ) : forms.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 p-12 text-center rounded-xl shadow-sm border border-gray-100 dark:border-slate-700 flex flex-col items-center transition-colors">
            <div className="bg-gray-50 dark:bg-slate-700 p-4 rounded-full mb-4">
              <FileText className="w-12 h-12 text-gray-400 dark:text-gray-500" />
            </div>
            <h2 className="text-xl font-bold text-gray-700 dark:text-white mb-2">No forms created yet</h2>
            <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-md">Your workspace is empty. Create your first dynamic form to start collecting responses.</p>
            <Link to="/builder" className="text-blue-600 dark:text-blue-400 font-medium hover:text-blue-800 dark:hover:text-blue-300 bg-blue-50 dark:bg-blue-900/20 px-4 py-2 rounded-md transition-colors">
              Get Started →
            </Link>
          </div>
        ) : filteredForms.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 p-8 text-center rounded-xl shadow-sm border border-gray-100 dark:border-slate-700">
            <p className="text-gray-500 dark:text-gray-400">No forms match “{formSearch}”.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredForms.map((form) => (
              <div 
                key={form._id} 
                className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 hover:-translate-y-1 hover:shadow-lg transition-all duration-300 relative overflow-hidden group"
              >
                <div className="absolute top-0 left-0 w-full h-1 bg-blue-500 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <h3 className="font-bold text-lg text-gray-800 dark:text-white truncate pr-4">{form.title}</h3>
                    <div className="flex space-x-2">
                      <Link 
                        to={`/builder/${form._id}`} 
                        className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-slate-700 rounded transition-colors"
                        title="Edit Form"
                      >
                        <Edit3 className="w-4 h-4" />
                      </Link>
                      <button 
                        onClick={() => setFormToDelete(form)}
                        className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-slate-700 rounded transition-colors"
                        title="Delete Form"
                        aria-label={`Delete ${form.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(form)}
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          form.isActive === false
                            ? 'bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300'
                            : 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400'
                        }`}
                        title={form.isActive === false ? 'Activate form' : 'Deactivate form'}
                      >
                        {form.isActive === false ? 'Inactive' : 'Active'}
                      </button>
                    </div>
                  </div>
                  
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 flex items-center">
                    Created {new Date(form.createdAt).toLocaleDateString()}
                  </p>
                  
                  <div className="flex flex-col space-y-3 pt-4 border-t border-gray-100 dark:border-slate-700">
                    <Link 
                      to={`/form/${form._id}`} 
                      target="_blank" 
                      className="flex items-center text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                    >
                      <ExternalLink className="w-4 h-4 mr-2" /> View Live Form
                    </Link>
                    
                    <Link 
                      to={`/responses/${form._id}`} 
                      className="flex items-center text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                    >
                      <Database className="w-4 h-4 mr-2" /> View Responses
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;