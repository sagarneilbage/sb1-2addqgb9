import { useEffect, useState } from 'react';
import { Ship, Plus, Search, RefreshCw, Download, Upload, Grid, List, LogOut } from 'lucide-react';
import { supabase } from './lib/supabase';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Login from './components/Login';
import SignUp from './components/SignUp';
import Dashboard from './components/Dashboard';
import ShipmentList from './components/ShipmentList';
import ShipmentDetails from './components/ShipmentDetails';
import NewShipmentForm from './components/NewShipmentForm';
import ImportShipmentsModal from './components/ImportShipmentsModal';
import type { Database } from './lib/database.types';

type Shipment = Database['public']['Tables']['shipments']['Row'];

function MainApp() {
  const { user, signOut } = useAuth();
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);
  const [showNewShipment, setShowNewShipment] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('shipments')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (data) setShipments(data);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredShipments = shipments.filter((shipment) => {
    const matchesSearch =
      shipment.shipment_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      shipment.origin_port.toLowerCase().includes(searchQuery.toLowerCase()) ||
      shipment.destination_port.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'all' || shipment.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const stats = {
    totalShipments: shipments.length,
    inTransit: shipments.filter(s => s.status === 'in-transit').length,
    delivered: shipments.filter(s => s.status === 'delivered').length,
    totalRevenue: shipments.reduce((sum, s) => sum + s.total_value, 0),
    unpaidInvoices: 0,
  };

  const exportToExcel = async () => {
    if (filteredShipments.length === 0) {
      alert('No shipments to export');
      return;
    }

    try {
      const shipmentIds = filteredShipments.map(s => s.id);

      const [containersRes, eventsRes] = await Promise.all([
        supabase.from('containers').select('*').in('shipment_id', shipmentIds),
        supabase.from('tracking_events').select('*').in('shipment_id', shipmentIds)
      ]);

      const containers = containersRes.data || [];
      const events = eventsRes.data || [];

      const headers = [
        'Shipment Number',
        'Status',
        'Type',
        'Origin Port',
        'Destination Port',
        'Departure Date',
        'Arrival Date',
        'Actual Arrival Date',
        'Carrier',
        'Vessel/Vehicle',
        'Shipper',
        'Consignee',
        'Total Containers',
        'Total Weight (kg)',
        'Total Value (USD)',
        'Container Numbers',
        'Container Types',
        'Container Statuses',
        'Cargo Descriptions',
        'Seal Numbers',
        'Container Weights',
        'Temperatures (°C)',
        'Humidity (%)',
        'Current Locations',
        'Latest Event',
        'Latest Event Location',
        'Latest Event Time',
        'Created At',
        'Updated At'
      ];

      const rows = filteredShipments.map(shipment => {
        const shipmentContainers = containers.filter(c => c.shipment_id === shipment.id);
        const shipmentEvents = events.filter(e => e.shipment_id === shipment.id)
          .sort((a, b) => new Date(b.event_timestamp).getTime() - new Date(a.event_timestamp).getTime());
        const latestEvent = shipmentEvents[0];

        return [
          shipment.shipment_number,
          shipment.status,
          shipment.shipment_type,
          shipment.origin_port,
          shipment.destination_port,
          shipment.departure_date || 'TBD',
          shipment.arrival_date || 'TBD',
          shipment.actual_arrival_date || 'N/A',
          shipment.carrier_name || 'N/A',
          shipment.vessel_name || 'N/A',
          shipment.shipper_name,
          shipment.consignee_name,
          shipment.total_containers,
          shipment.total_weight,
          shipment.total_value,
          shipmentContainers.map(c => c.container_number).join('; ') || 'N/A',
          shipmentContainers.map(c => c.container_type).join('; ') || 'N/A',
          shipmentContainers.map(c => c.status).join('; ') || 'N/A',
          shipmentContainers.map(c => c.cargo_description || 'N/A').join('; ') || 'N/A',
          shipmentContainers.map(c => c.seal_number || 'N/A').join('; ') || 'N/A',
          shipmentContainers.map(c => c.weight ? `${c.weight} kg` : 'N/A').join('; ') || 'N/A',
          shipmentContainers.map(c => c.temperature !== null ? `${c.temperature}°C` : 'N/A').join('; ') || 'N/A',
          shipmentContainers.map(c => c.humidity !== null ? `${c.humidity}%` : 'N/A').join('; ') || 'N/A',
          shipmentContainers.map(c => c.current_location || 'N/A').join('; ') || 'N/A',
          latestEvent ? latestEvent.event_type.replace('-', ' ') : 'N/A',
          latestEvent ? latestEvent.location : 'N/A',
          latestEvent ? new Date(latestEvent.event_timestamp).toLocaleString() : 'N/A',
          new Date(shipment.created_at).toLocaleString(),
          new Date(shipment.updated_at).toLocaleString()
        ];
      });

      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);

      link.setAttribute('href', url);
      link.setAttribute('download', `shipments_detailed_export_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Error exporting data:', error);
      alert('Failed to export data. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-violet-900 pb-8">
      <header className="bg-slate-800/60 backdrop-blur-lg border-b border-purple-500/20 sticky top-0 z-50">
        <div className="max-w-[1800px] mx-auto px-6 py-4">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3 flex-shrink-0">
              <div className="w-14 h-14 bg-purple-600 rounded-2xl flex items-center justify-center">
                <Ship className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">ShipTrack</h1>
                <p className="text-xs text-purple-200/70">Live Container Tracking</p>
              </div>
            </div>

            <div className="flex-1 max-w-2xl">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-purple-300/60 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Track your shipment by tracking number..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-slate-900/60 border border-purple-500/30 rounded-xl text-white placeholder-purple-300/40 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 flex-shrink-0">
              <button
                onClick={loadData}
                title="Sync all shipment data"
                className="px-4 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center gap-2 whitespace-nowrap"
              >
                <RefreshCw className="w-4 h-4" />
                Sync All
              </button>
              <div className="px-4 py-2.5 bg-slate-700/50 rounded-lg text-purple-100 text-sm whitespace-nowrap max-w-[200px] truncate">
                {user?.email}
              </div>
              <button
                onClick={signOut}
                title="Sign out of your account"
                className="px-4 py-2.5 bg-slate-700/50 hover:bg-slate-700 text-white rounded-lg font-medium transition-colors flex items-center gap-2 whitespace-nowrap"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-[1800px] mx-auto px-6 py-8 space-y-6">
        <Dashboard stats={stats} />

        <div className="bg-slate-800/40 backdrop-blur-xl rounded-2xl shadow-xl border border-purple-500/20 overflow-hidden">
          <div className="p-6 space-y-6">
            <div className="flex flex-col xl:flex-row gap-4">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => setStatusFilter('all')}
                  className={`px-5 py-2.5 rounded-lg font-medium transition-colors whitespace-nowrap ${
                    statusFilter === 'all'
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-700/50 text-purple-200 hover:bg-slate-700'
                  }`}
                >
                  All Shipments ({shipments.length})
                </button>
                <button
                  onClick={() => setStatusFilter('in-transit')}
                  className={`px-5 py-2.5 rounded-lg font-medium transition-colors whitespace-nowrap ${
                    statusFilter === 'in-transit'
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-700/50 text-purple-200 hover:bg-slate-700'
                  }`}
                >
                  In Transit ({stats.inTransit})
                </button>
                <button
                  onClick={() => setStatusFilter('pending')}
                  className={`px-5 py-2.5 rounded-lg font-medium transition-colors whitespace-nowrap ${
                    statusFilter === 'pending'
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-700/50 text-purple-200 hover:bg-slate-700'
                  }`}
                >
                  Pending (0)
                </button>
                <button
                  onClick={() => setStatusFilter('delivered')}
                  className={`px-5 py-2.5 rounded-lg font-medium transition-colors whitespace-nowrap ${
                    statusFilter === 'delivered'
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-700/50 text-purple-200 hover:bg-slate-700'
                  }`}
                >
                  Delivered ({stats.delivered})
                </button>
              </div>

              <div className="flex items-center gap-2 flex-wrap xl:ml-auto">
                <button
                  onClick={() => setViewMode('grid')}
                  title="Grid View"
                  className={`p-2.5 rounded-lg transition-colors ${
                    viewMode === 'grid'
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-700/50 text-purple-200 hover:bg-slate-700'
                  }`}
                >
                  <Grid className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  title="List View"
                  className={`p-2.5 rounded-lg transition-colors ${
                    viewMode === 'list'
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-700/50 text-purple-200 hover:bg-slate-700'
                  }`}
                >
                  <List className="w-5 h-5" />
                </button>
                <button
                  onClick={loadData}
                  title="Refresh shipment data"
                  className="px-4 py-2.5 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors flex items-center gap-2 whitespace-nowrap"
                >
                  <RefreshCw className="w-4 h-4" />
                  Refresh
                </button>
                <button title="Search multiple tracking numbers at once" className="px-4 py-2.5 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors flex items-center gap-2 whitespace-nowrap">
                  <Search className="w-4 h-4" />
                  Bulk Search
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => setShowImport(true)}
                title="Import shipments from Excel/CSV file"
                className="px-4 py-2.5 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors flex items-center gap-2 whitespace-nowrap"
              >
                <Upload className="w-4 h-4" />
                Import from Excel
              </button>
              <button
                onClick={exportToExcel}
                title="Export shipment data to Excel spreadsheet"
                className="px-4 py-2.5 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition-colors flex items-center gap-2 whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                Export to Excel
              </button>
              <button title="Sync ETA updates to SAP system" className="px-4 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center gap-2 whitespace-nowrap">
                <Upload className="w-4 h-4" />
                Update ETA to SAP
              </button>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="Search shipments..."
                  className="w-full px-4 py-2.5 bg-slate-900/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/40 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors"
                />
              </div>
              <button
                onClick={() => setShowNewShipment(true)}
                title="Create a new shipment"
                className="px-6 py-2.5 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors flex items-center gap-2 whitespace-nowrap"
              >
                <Plus className="w-5 h-5" />
                Add Shipment
              </button>
            </div>
          </div>

          <div className="border-t border-purple-500/20">
            <div className="p-6">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div>
                </div>
              ) : filteredShipments.length === 0 ? (
                <div className="text-center py-12">
                  <Ship className="w-12 h-12 text-purple-300/40 mx-auto mb-4" />
                  <p className="text-white font-medium">No shipments found</p>
                  <p className="text-sm text-purple-200/70 mt-1">Create your first shipment to get started</p>
                  <button
                    onClick={() => setShowNewShipment(true)}
                    className="mt-4 px-6 py-2 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors inline-flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    New Shipment
                  </button>
                </div>
              ) : (
                <ShipmentList
                  shipments={filteredShipments}
                  onSelectShipment={setSelectedShipment}
                  viewMode={viewMode}
                />
              )}
            </div>
          </div>
        </div>
      </main>

      {selectedShipment && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <ShipmentDetails
            shipment={selectedShipment}
            onClose={() => setSelectedShipment(null)}
          />
        </div>
      )}

      {showNewShipment && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <NewShipmentForm
            onClose={() => setShowNewShipment(false)}
            onSuccess={loadData}
          />
        </div>
      )}

      {showImport && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <ImportShipmentsModal
            onClose={() => setShowImport(false)}
            onSuccess={loadData}
          />
        </div>
      )}
    </div>
  );
}

function App() {
  const { user, loading } = useAuth();
  const [showSignUp, setShowSignUp] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-violet-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  if (!user) {
    return showSignUp ? (
      <SignUp
        onSuccess={() => setShowSignUp(false)}
        onToggleLogin={() => setShowSignUp(false)}
      />
    ) : (
      <Login
        onSuccess={() => {}}
        onToggleSignUp={() => setShowSignUp(true)}
      />
    );
  }

  return <MainApp />;
}

function AppWithAuth() {
  return (
    <AuthProvider>
      <App />
    </AuthProvider>
  );
}

export default AppWithAuth;
