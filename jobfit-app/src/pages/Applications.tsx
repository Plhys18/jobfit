import { useEffect, useState } from 'react';
import { Plus, Search, Filter, X, Calendar, ExternalLink } from 'lucide-react';
import { useApplicationsStore } from '../store/applications';
import { StatusBadge } from '../components/shared/StatusBadge';
import type { ApplicationStatus, Application } from '../types';

const statusOptions: (ApplicationStatus | 'all')[] = [
  'all', 'saved', 'applied', 'phone_screen', 'interview', 'offer', 'rejected', 'withdrawn',
];

const statusFlow: ApplicationStatus[] = [
  'saved', 'applied', 'phone_screen', 'interview', 'offer',
];

export function Applications() {
  const { applications, loading, fetchApplications, createApplication, updateApplication, setFilter, getFiltered } = useApplicationsStore();
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [detailApp, setDetailApp] = useState<Application | null>(null);
  const [newApp, setNewApp] = useState({ job_title: '', company: '', source_url: '', status: 'applied' as ApplicationStatus });

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  useEffect(() => {
    setFilter('status', statusFilter === 'all' ? null : statusFilter);
    setFilter('search', searchTerm);
  }, [statusFilter, searchTerm, setFilter]);

  const filtered = getFiltered();

  const handleAdd = async () => {
    if (!newApp.job_title || !newApp.company) return;
    await createApplication({
      ...newApp,
      applied_at: newApp.status !== 'saved' ? new Date().toISOString() : null,
    });
    setNewApp({ job_title: '', company: '', source_url: '', status: 'applied' });
    setShowAdd(false);
  };

  const handleStatusChange = async (app: Application, newStatus: ApplicationStatus) => {
    await updateApplication(app.id, { status: newStatus });
    if (detailApp?.id === app.id) {
      setDetailApp({ ...detailApp, status: newStatus });
    }
  };

  const daysSince = (date: string | null) => {
    if (!date) return null;
    return Math.floor((Date.now() - new Date(date).getTime()) / (1000 * 60 * 60 * 24));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Applications</h1>
          <p className="text-gray-500 mt-1">{applications.length} total applications</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
        >
          <Plus size={16} />
          Add Application
        </button>
      </div>

      {/* Add Modal */}
      {showAdd && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">New Application</h3>
            <button onClick={() => setShowAdd(false)} className="text-gray-400 hover:text-gray-600">
              <X size={18} />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Job Title *</label>
              <input
                type="text" value={newApp.job_title} onChange={(e) => setNewApp({ ...newApp, job_title: e.target.value })}
                placeholder="e.g. Senior Software Engineer"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Company *</label>
              <input
                type="text" value={newApp.company} onChange={(e) => setNewApp({ ...newApp, company: e.target.value })}
                placeholder="e.g. Google"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Listing URL</label>
              <input
                type="url" value={newApp.source_url} onChange={(e) => setNewApp({ ...newApp, source_url: e.target.value })}
                placeholder="https://..."
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                value={newApp.status} onChange={(e) => setNewApp({ ...newApp, status: e.target.value as ApplicationStatus })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
              >
                {statusFlow.map((s) => (
                  <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                ))}
              </select>
            </div>
          </div>
          <button
            onClick={handleAdd}
            disabled={!newApp.job_title || !newApp.company}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50 transition-colors"
          >
            Save Application
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text" placeholder="Search by company or title..." value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter size={16} className="text-gray-400" />
          <div className="flex gap-1 flex-wrap">
            {statusOptions.map((status) => (
              <button key={status} onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${statusFilter === status ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
              >
                {status === 'all' ? 'All' : status.replace(/_/g, ' ')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="text-center py-12 text-gray-500">Loading applications...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
          <p className="text-gray-500">No applications found</p>
          <p className="text-sm text-gray-400 mt-1">
            {applications.length === 0 ? 'Start by adding your first application' : 'Try adjusting your filters'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/50">
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">Position</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">Company</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">Applied</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">Days</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((app) => (
                <tr key={app.id} onClick={() => setDetailApp(app)} className="hover:bg-gray-50 transition-colors cursor-pointer">
                  <td className="px-5 py-4">
                    <p className="text-sm font-medium text-gray-900">{app.job_title}</p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="text-sm text-gray-600">{app.company}</p>
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge status={app.status} />
                  </td>
                  <td className="px-5 py-4">
                    <p className="text-sm text-gray-500">{app.applied_at ? new Date(app.applied_at).toLocaleDateString() : '—'}</p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="text-sm text-gray-400">{daysSince(app.applied_at) ?? '—'}</p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail Sidebar */}
      {detailApp && (
        <div className="fixed inset-y-0 right-0 w-96 bg-white border-l border-gray-200 shadow-xl z-50 overflow-y-auto">
          <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-lg text-gray-900">Application Details</h2>
              <button onClick={() => setDetailApp(null)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>

            <div>
              <h3 className="text-xl font-bold text-gray-900">{detailApp.job_title}</h3>
              <p className="text-gray-600">{detailApp.company}</p>
              {detailApp.source_url && (
                <a href={detailApp.source_url} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700 mt-1"
                >
                  View listing <ExternalLink size={12} />
                </a>
              )}
            </div>

            <div>
              <p className="text-sm font-medium text-gray-500 mb-2">Status</p>
              <div className="flex flex-wrap gap-2">
                {statusFlow.map((s) => (
                  <button
                    key={s}
                    onClick={() => handleStatusChange(detailApp, s)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      detailApp.status === s
                        ? 'border-primary-500 bg-primary-50 text-primary-700'
                        : 'border-gray-200 text-gray-500 hover:border-gray-300'
                    }`}
                  >
                    {s.replace(/_/g, ' ')}
                  </button>
                ))}
                <button
                  onClick={() => handleStatusChange(detailApp, 'rejected')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    detailApp.status === 'rejected' ? 'border-red-500 bg-red-50 text-red-700' : 'border-gray-200 text-gray-500 hover:border-gray-300'
                  }`}
                >
                  rejected
                </button>
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-gray-500 mb-2">Timeline</p>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Calendar size={14} className="text-gray-400" />
                  <span className="text-sm text-gray-600">
                    Created {new Date(detailApp.created_at).toLocaleDateString()}
                  </span>
                </div>
                {detailApp.applied_at && (
                  <div className="flex items-center gap-3">
                    <Calendar size={14} className="text-primary-400" />
                    <span className="text-sm text-gray-600">
                      Applied {new Date(detailApp.applied_at).toLocaleDateString()}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {detailApp.internal_notes && (
              <div>
                <p className="text-sm font-medium text-gray-500 mb-1">Notes</p>
                <p className="text-sm text-gray-700 bg-gray-50 rounded-lg p-3">{detailApp.internal_notes}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
