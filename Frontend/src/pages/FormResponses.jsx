import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getFormById, getResponses } from '../services/api';
import { ArrowLeft, Download, Search, Table as TableIcon, ListFilter } from 'lucide-react';

const FormResponses = () => {
  const { formId } = useParams();
  const [form, setForm] = useState(null);
  const [responses, setResponses] = useState([]);
  const [searchState, setSearchState] = useState({ formId, query: '' });
  const [dateFilter, setDateFilter] = useState({ range: 'all', asOf: 0 });
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const searchQuery = searchState.formId === formId ? searchState.query : '';

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [formRes, responsesRes] = await Promise.all([
          getFormById(formId),
          getResponses(formId)
        ]);
        setForm(formRes.data);
        setResponses(responsesRes.data);
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [formId]);

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredResponses = responses.filter((response) => {
    const submittedAtDate = new Date(response.submittedAt);
    if (dateFilter.range !== 'all') {
      const submittedAt = submittedAtDate.getTime();
      const cutoff = dateFilter.asOf - Number(dateFilter.range) * 24 * 60 * 60 * 1000;
      if (!Number.isFinite(submittedAt) || submittedAt < cutoff || submittedAt > dateFilter.asOf) return false;
    }
    if (!normalizedSearch) return true;

    const submittedAt = submittedAtDate.toLocaleString().toLowerCase();
    const answerText = Object.values(response.answers || {})
      .flatMap((answer) => Array.isArray(answer) ? answer : [answer])
      .map((answer) => (
        answer && typeof answer === 'object'
          ? answer.fileName || ''
          : String(answer ?? '')
      ))
      .join(' ')
      .toLowerCase();

    return submittedAt.includes(normalizedSearch) || answerText.includes(normalizedSearch);
  });

  const downloadCSV = () => {
    if (!form || filteredResponses.length === 0) return;

    const headers = ['Date Submitted', ...form.fields.map(f => f.label)];
    const rows = filteredResponses.map(response => {
      const date = new Date(response.submittedAt).toLocaleDateString();
      const answers = form.fields.map(field => {
        const value = response.answers[field.id];
        const answer = value && typeof value === 'object'
          ? value.fileName || 'File'
          : value || 'N/A';
        return `"${String(answer).replace(/"/g, '""')}"`;
      });
      return [date, ...answers].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `${form.title}_responses.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) return <div className="text-center py-20 dark:text-white">Loading responses...</div>;
  if (!form) return <div className="text-center py-20 text-red-500">Form not found.</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header Section - Responsive Flex */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-8 gap-4">
        <div>
          <Link to="/" className="flex items-center text-sm text-blue-600 hover:text-blue-800 mb-2 font-medium">
            <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 dark:text-white">
            Results: {form.title}
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Showing {filteredResponses.length} of {responses.length} responses
          </p>
        </div>

        <div className="flex flex-row gap-2 w-full lg:w-auto">
          <button
            onClick={downloadCSV}
            disabled={filteredResponses.length === 0}
            aria-label="Export CSV"
            title="Export CSV"
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg font-semibold text-white transition-all shadow-sm lg:h-auto lg:w-auto lg:px-5 lg:py-2.5 ${
              filteredResponses.length === 0 ? 'bg-gray-400 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700'
            }`}
          >
            <Download className="w-4 h-4 lg:mr-2" />
            <span className="hidden lg:inline">Export CSV</span>
          </button>
          <div className="relative min-w-0 flex-1">
            <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="search"
              aria-label="Search responses"
              placeholder="Search answers, files, or dates..."
              value={searchQuery}
              onChange={(event) => setSearchState({ formId, query: event.target.value })}
              className="w-full pl-10 pr-12 py-2 rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-gray-800 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="absolute inset-y-0 right-1 flex items-center">
              <div className="relative">
                <button
                  type="button"
                  aria-label="Filter responses by date"
                  aria-expanded={isFilterOpen}
                  onClick={() => setIsFilterOpen((isOpen) => !isOpen)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-md text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <ListFilter aria-hidden="true" className="w-4 h-4" />
                </button>
                {isFilterOpen && (
                  <div className="absolute right-0 z-10 mt-2 w-44 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-1 shadow-lg">
                    {[
                      { value: 'all', label: 'All time' },
                      { value: '7', label: 'Last 7 days' },
                      { value: '30', label: 'Last 30 days' },
                      { value: '90', label: 'Last 90 days' }
                    ].map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => {
                          setDateFilter({ range: option.value, asOf: Date.now() });
                          setIsFilterOpen(false);
                        }}
                        className={`w-full rounded-md px-3 py-2 text-left text-sm ${
                          dateFilter.range === option.value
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
        </div>
      </div>

      {/* Data Table Section */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 overflow-hidden">
        {responses.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center">
            <TableIcon className="w-16 h-16 text-gray-300 dark:text-slate-600 mb-4" />
            <h3 className="text-lg font-medium text-gray-800 dark:text-white">No responses yet</h3>
            <p className="text-gray-500 dark:text-gray-400">Share your live form link to start collecting data.</p>
          </div>
        ) : filteredResponses.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-gray-500 dark:text-gray-400">No responses match the current search and date filter.</p>
          </div>
        ) : (
          /* Scrollable Container for Table */
          <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-slate-600">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">
              <thead className="bg-gray-50 dark:bg-slate-900/50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                    Date Submitted
                  </th>
                  {form.fields.map((field) => (
                    <th key={field.id} className="px-6 py-4 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                      {field.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-slate-800 divide-y divide-gray-200 dark:divide-slate-700">
                {filteredResponses.map((response) => (
                  <tr key={response._id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {new Date(response.submittedAt).toLocaleString()}
                    </td>
                    {form.fields.map((field) => {
                      const answer = response.answers[field.id];
                      const fileUrl = answer && typeof answer === 'object' ? answer.signedUrl : null;

                      return (
                        <td key={field.id} className="px-6 py-4 text-sm text-gray-800 dark:text-gray-200 whitespace-nowrap">
                          {fileUrl ? (
                            <a href={fileUrl} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">
                              {answer.fileName || 'Download file'}
                            </a>
                          ) : answer ? (
                            answer
                          ) : (
                            <span className="text-gray-400 dark:text-slate-500 italic text-xs">No Answer</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Mobile Tip */}
      <div className="mt-4 md:hidden text-center text-xs text-gray-400 italic">
        Tip: Scroll horizontally to view all columns
      </div>
    </div>
  );
};

export default FormResponses;