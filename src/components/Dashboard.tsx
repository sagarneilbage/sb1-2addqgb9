import { Package, TrendingUp, CheckCircle, DollarSign, AlertCircle } from 'lucide-react';

interface DashboardProps {
  stats: {
    totalShipments: number;
    inTransit: number;
    delivered: number;
    totalRevenue: number;
    unpaidInvoices: number;
  };
}

export default function Dashboard({ stats }: DashboardProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      <div className="lg:col-span-3 grid grid-cols-3 gap-6">
        <div className="bg-slate-800/40 backdrop-blur-xl rounded-2xl shadow-xl border border-purple-500/20 p-6 hover:shadow-2xl hover:border-purple-500/40 transition-all">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-purple-200/70 mb-2">Total Shipments</p>
              <p className="text-4xl font-bold text-white">{stats.totalShipments}</p>
            </div>
            <div className="w-14 h-14 bg-purple-600 rounded-2xl flex items-center justify-center">
              <Package className="w-7 h-7 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-slate-800/40 backdrop-blur-xl rounded-2xl shadow-xl border border-purple-500/20 p-6 hover:shadow-2xl hover:border-purple-500/40 transition-all">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-purple-200/70 mb-2">In Transit</p>
              <p className="text-4xl font-bold text-white">{stats.inTransit}</p>
            </div>
            <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl flex items-center justify-center">
              <TrendingUp className="w-7 h-7 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-slate-800/40 backdrop-blur-xl rounded-2xl shadow-xl border border-purple-500/20 p-6 hover:shadow-2xl hover:border-purple-500/40 transition-all">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-purple-200/70 mb-2">Delivered</p>
              <p className="text-4xl font-bold text-white">{stats.delivered}</p>
            </div>
            <div className="w-14 h-14 bg-emerald-600 rounded-2xl flex items-center justify-center">
              <CheckCircle className="w-7 h-7 text-white" />
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-2 grid grid-cols-2 gap-6">
        <div className="bg-slate-800/40 backdrop-blur-xl rounded-2xl shadow-xl border border-purple-500/20 p-6 hover:shadow-2xl hover:border-purple-500/40 transition-all overflow-hidden">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 bg-emerald-600 rounded-xl flex items-center justify-center flex-shrink-0">
              <DollarSign className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-emerald-300 mb-1">Total Revenue</p>
              <p className="text-xl font-bold text-white break-words leading-tight">${stats.totalRevenue.toLocaleString()}</p>
              <p className="text-xs text-purple-200/50 mt-1">Across all shipments</p>
            </div>
          </div>
        </div>

        <div className="bg-slate-800/40 backdrop-blur-xl rounded-2xl shadow-xl border border-purple-500/20 p-6 hover:shadow-2xl hover:border-purple-500/40 transition-all overflow-hidden">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 bg-orange-600 rounded-xl flex items-center justify-center flex-shrink-0">
              <AlertCircle className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-orange-300 mb-1">Unpaid Invoices</p>
              <p className="text-xl font-bold text-white break-words leading-tight">{stats.unpaidInvoices}</p>
              <p className="text-xs text-purple-200/50 mt-1">Pending or overdue payments</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
