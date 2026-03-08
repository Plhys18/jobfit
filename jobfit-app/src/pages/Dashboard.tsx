import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, BrainCircuit, TrendingUp, Target } from 'lucide-react';
import { useApplicationsStore } from '../store/applications';
import { StatusBadge } from '../components/shared/StatusBadge';

export function Dashboard() {
  const { applications, fetchApplications, loading } = useApplicationsStore();
  const [, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    fetchApplications();
  }, [fetchApplications]);

  const stats = {
    total: applications.length,
    active: applications.filter((a) =>
      ['applied', 'phone_screen', 'interview'].includes(a.status)
    ).length,
    interviews: applications.filter((a) => a.status === 'interview').length,
    offers: applications.filter((a) => a.status === 'offer').length,
  };

  const recentApps = applications.slice(0, 5);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">Track your job search progress</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Briefcase} label="Total Applications" value={stats.total} color="blue" />
        <StatCard icon={Target} label="Active" value={stats.active} color="purple" />
        <StatCard icon={TrendingUp} label="Interviews" value={stats.interviews} color="amber" />
        <StatCard icon={BrainCircuit} label="Offers" value={stats.offers} color="green" />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link
          to="/tailor"
          className="flex items-center gap-4 p-5 bg-gradient-to-r from-primary-500 to-primary-600 rounded-xl text-white hover:from-primary-600 hover:to-primary-700 transition-all"
        >
          <BrainCircuit size={28} />
          <div>
            <h3 className="font-semibold text-lg">AI Tailor</h3>
            <p className="text-primary-100 text-sm">
              Paste a job listing and get tailored resume + cover letter
            </p>
          </div>
        </Link>
        <Link
          to="/applications"
          className="flex items-center gap-4 p-5 bg-white border border-gray-200 rounded-xl hover:border-primary-300 hover:shadow-sm transition-all"
        >
          <Briefcase size={28} className="text-gray-600" />
          <div>
            <h3 className="font-semibold text-lg text-gray-900">Track Application</h3>
            <p className="text-gray-500 text-sm">Add a new job application to your tracker</p>
          </div>
        </Link>
      </div>

      {/* Recent Applications */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Recent Applications</h2>
          <Link to="/applications" className="text-sm text-primary-600 hover:text-primary-700">
            View all
          </Link>
        </div>

        {loading ? (
          <div className="text-center py-8 text-gray-500">Loading...</div>
        ) : recentApps.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
            <Briefcase className="mx-auto text-gray-300 mb-3" size={40} />
            <p className="text-gray-500">No applications yet</p>
            <p className="text-sm text-gray-400 mt-1">
              Start by pasting a job listing in the AI Tailor
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
            {recentApps.map((app) => (
              <div key={app.id} className="flex items-center justify-between p-4">
                <div>
                  <p className="font-medium text-gray-900">{app.job_title}</p>
                  <p className="text-sm text-gray-500">{app.company}</p>
                </div>
                <StatusBadge status={app.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  color: string;
}) {
  const bgMap: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-600',
    purple: 'bg-purple-50 text-purple-600',
    amber: 'bg-amber-50 text-amber-600',
    green: 'bg-green-50 text-green-600',
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className={`w-10 h-10 rounded-lg ${bgMap[color]} flex items-center justify-center mb-3`}>
        <Icon size={20} />
      </div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-sm text-gray-500 mt-0.5">{label}</p>
    </div>
  );
}
