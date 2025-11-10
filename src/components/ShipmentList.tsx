import { Ship, Package, MapPin, Calendar, Truck, Plane } from 'lucide-react';
import type { Database } from '../lib/database.types';

type Shipment = Database['public']['Tables']['shipments']['Row'];

interface ShipmentListProps {
  shipments: Shipment[];
  onSelectShipment: (shipment: Shipment) => void;
  viewMode: 'grid' | 'list';
}

const statusColors = {
  pending: 'bg-slate-600/50 text-slate-200',
  'in-transit': 'bg-blue-600/50 text-blue-200',
  'in-port': 'bg-cyan-600/50 text-cyan-200',
  customs: 'bg-amber-600/50 text-amber-200',
  delivered: 'bg-emerald-600/50 text-emerald-200',
  delayed: 'bg-red-600/50 text-red-200',
};

const typeIcons = {
  sea: Ship,
  air: Plane,
  ground: Truck,
  multimodal: Package,
};

export default function ShipmentList({ shipments, onSelectShipment, viewMode }: ShipmentListProps) {
  const getStatusColor = (status: string) => {
    return statusColors[status as keyof typeof statusColors] || 'bg-slate-600/50 text-slate-200';
  };

  const getTypeIcon = (type: string) => {
    const Icon = typeIcons[type.toLowerCase() as keyof typeof typeIcons] || Package;
    return Icon;
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'TBD';
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  if (viewMode === 'grid') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {shipments.map((shipment) => {
          const Icon = getTypeIcon(shipment.shipment_type);
          return (
            <div
              key={shipment.id}
              onClick={() => onSelectShipment(shipment)}
              className="bg-slate-800/95 backdrop-blur-xl rounded-xl shadow-lg border border-purple-500/20 p-5 hover:shadow-xl hover:border-purple-500/40 transition-all cursor-pointer"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 bg-slate-700/50 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Icon className="w-5 h-5 text-purple-300" />
                </div>
                <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${getStatusColor(shipment.status)}`}>
                  {shipment.status.replace('-', ' ').toUpperCase()}
                </span>
              </div>

              <h3 className="text-base font-semibold text-white mb-1">{shipment.shipment_number}</h3>
              <p className="text-xs text-purple-200 mb-3">{shipment.carrier_name}</p>

              <div className="space-y-2">
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-purple-400 mt-0.5 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-purple-300">Origin</p>
                    <p className="text-xs font-medium text-white truncate">{shipment.origin_port}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-purple-400 mt-0.5 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-purple-300">Destination</p>
                    <p className="text-xs font-medium text-white truncate">{shipment.destination_port}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Calendar className="w-3.5 h-3.5 text-purple-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-purple-300">ETA</p>
                    <p className="text-xs font-medium text-white">{formatDate(shipment.arrival_date)}</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 mt-3 pt-3 border-t border-purple-500/20 text-xs text-purple-200">
                <span>{shipment.total_containers} containers</span>
                <span className="w-1 h-1 bg-purple-500/50 rounded-full"></span>
                <span>{shipment.total_weight.toLocaleString()} kg</span>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {shipments.map((shipment) => {
        const Icon = getTypeIcon(shipment.shipment_type);
        return (
          <div
            key={shipment.id}
            onClick={() => onSelectShipment(shipment)}
            className="bg-slate-800/95 backdrop-blur-xl rounded-xl shadow-lg border border-purple-500/20 p-6 hover:shadow-xl hover:border-purple-500/40 transition-all cursor-pointer"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-slate-700/50 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Icon className="w-6 h-6 text-purple-300" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white">{shipment.shipment_number}</h3>
                  <p className="text-sm text-purple-200 mt-1">{shipment.carrier_name}</p>
                </div>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(shipment.status)}`}>
                {shipment.status.replace('-', ' ').toUpperCase()}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-purple-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-purple-300">Origin</p>
                  <p className="text-sm font-medium text-white">{shipment.origin_port}</p>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-purple-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-purple-300">Destination</p>
                  <p className="text-sm font-medium text-white">{shipment.destination_port}</p>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <Calendar className="w-4 h-4 text-purple-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-purple-300">ETA</p>
                  <p className="text-sm font-medium text-white">{formatDate(shipment.arrival_date)}</p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between mt-4 pt-4 border-t border-purple-500/20">
              <div className="flex items-center gap-4 text-sm text-purple-200">
                <span>{shipment.total_containers} containers</span>
                <span className="w-1 h-1 bg-purple-500/50 rounded-full"></span>
                <span>{shipment.total_weight.toLocaleString()} kg</span>
              </div>
              <button className="text-sm font-medium text-purple-400 hover:text-purple-300">
                View Details →
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
