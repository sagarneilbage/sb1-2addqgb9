import { X, Ship, MapPin, Calendar, Package, FileText, ThermometerSun, Droplets, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';

type Shipment = Database['public']['Tables']['shipments']['Row'];
type Container = Database['public']['Tables']['containers']['Row'];
type TrackingEvent = Database['public']['Tables']['tracking_events']['Row'];

interface ShipmentDetailsProps {
  shipment: Shipment;
  onClose: () => void;
}

export default function ShipmentDetails({ shipment, onClose }: ShipmentDetailsProps) {
  const [containers, setContainers] = useState<Container[]>([]);
  const [events, setEvents] = useState<TrackingEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadShipmentDetails();
  }, [shipment.id]);

  const loadShipmentDetails = async () => {
    setLoading(true);
    try {
      const [containersRes, eventsRes] = await Promise.all([
        supabase
          .from('containers')
          .select('*')
          .eq('shipment_id', shipment.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('tracking_events')
          .select('*')
          .eq('shipment_id', shipment.id)
          .order('event_timestamp', { ascending: false })
      ]);

      if (containersRes.data) setContainers(containersRes.data);
      if (eventsRes.data) setEvents(eventsRes.data);
    } catch (error) {
      console.error('Error loading shipment details:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshTrackingData = async () => {
    setRefreshing(true);
    try {
      for (const container of containers) {
        try {
          const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/track-container`;
          const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ containerNumber: container.container_number }),
          });

          if (!response.ok) {
            console.error(`Failed to refresh container ${container.container_number}`);
          }
        } catch (error) {
          console.error(`Error refreshing container ${container.container_number}:`, error);
        }
      }

      await loadShipmentDetails();
    } catch (error) {
      console.error('Error refreshing tracking data:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'TBD';
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-slate-800/95 backdrop-blur-xl rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col border border-purple-500/20">
        <div className="bg-gradient-to-r from-purple-600 to-violet-600 text-white p-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl font-bold">Shipment Details</h2>
            <div className="flex items-center gap-2">
              <button
                onClick={refreshTrackingData}
                disabled={refreshing}
                title="Refresh tracking data from carrier APIs"
                className="px-3 py-2 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                <span className="text-sm font-medium">Refresh</span>
              </button>
              <button
                onClick={onClose}
                title="Close"
                className="w-10 h-10 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
          <div>
            <h3 className="text-2xl font-bold">{shipment.shipment_number}</h3>
            <p className="text-purple-100 mt-1">{shipment.carrier_name}</p>
          </div>
        </div>

        <div className="overflow-y-auto flex-1 p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                    <Ship className="w-5 h-5 text-purple-400" />
                    Shipment Information
                  </h3>
                  <div className="bg-slate-700/50 rounded-lg p-4 space-y-3 border border-purple-500/20">
                    <div>
                      <p className="text-xs text-purple-300">Type</p>
                      <p className="text-sm font-medium text-white mt-1 capitalize">{shipment.shipment_type}</p>
                    </div>
                    <div>
                      <p className="text-xs text-purple-300">Vessel/Vehicle</p>
                      <p className="text-sm font-medium text-white mt-1">{shipment.vessel_name || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-purple-300">Status</p>
                      <p className="text-sm font-medium text-white mt-1 capitalize">{shipment.status.replace('-', ' ')}</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-purple-400" />
                    Route Details
                  </h3>
                  <div className="bg-slate-700/50 rounded-lg p-4 space-y-3 border border-purple-500/20">
                    <div>
                      <p className="text-xs text-purple-300">Origin</p>
                      <p className="text-sm font-medium text-white mt-1">{shipment.origin_port}</p>
                    </div>
                    <div>
                      <p className="text-xs text-purple-300">Destination</p>
                      <p className="text-sm font-medium text-white mt-1">{shipment.destination_port}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs text-purple-300">Departure</p>
                        <p className="text-sm font-medium text-white mt-1">{formatDate(shipment.departure_date)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-purple-300">ETA</p>
                        <p className="text-sm font-medium text-white mt-1">{formatDate(shipment.arrival_date)}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                    <FileText className="w-5 h-5 text-purple-400" />
                    Parties
                  </h3>
                  <div className="bg-slate-700/50 rounded-lg p-4 space-y-3 border border-purple-500/20">
                    <div>
                      <p className="text-xs text-purple-300">Shipper</p>
                      <p className="text-sm font-medium text-white mt-1">{shipment.shipper_name}</p>
                    </div>
                    <div>
                      <p className="text-xs text-purple-300">Consignee</p>
                      <p className="text-sm font-medium text-white mt-1">{shipment.consignee_name}</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                    <Package className="w-5 h-5 text-purple-400" />
                    Cargo Details
                  </h3>
                  <div className="bg-slate-700/50 rounded-lg p-4 space-y-3 border border-purple-500/20">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs text-purple-300">Containers</p>
                        <p className="text-sm font-medium text-white mt-1">{shipment.total_containers}</p>
                      </div>
                      <div>
                        <p className="text-xs text-purple-300">Weight</p>
                        <p className="text-sm font-medium text-white mt-1">{shipment.total_weight.toLocaleString()} kg</p>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-purple-300">Value</p>
                      <p className="text-sm font-medium text-white mt-1">${shipment.total_value.toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <Package className="w-5 h-5 text-purple-400" />
                  Containers ({containers.length})
                </h3>
                <div className="space-y-3">
                  {containers.map((container) => (
                    <div key={container.id} className="bg-slate-700/50 rounded-lg p-4 border border-purple-500/20">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <p className="font-semibold text-white">{container.container_number}</p>
                          <p className="text-sm text-purple-200 mt-1">{container.container_type}</p>
                        </div>
                        <span className="px-3 py-1 rounded-full text-xs font-medium bg-purple-600/50 text-purple-100 capitalize">
                          {container.status.replace('-', ' ')}
                        </span>
                      </div>
                      {container.cargo_description && (
                        <div className="mb-3">
                          <p className="text-xs text-purple-300 mb-1">Cargo Description</p>
                          <p className="text-sm text-white">{container.cargo_description}</p>
                        </div>
                      )}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                        <div>
                          <p className="text-purple-300">Weight</p>
                          <p className="font-medium text-white">{container.weight?.toLocaleString() || 'N/A'} kg</p>
                        </div>
                        <div>
                          <p className="text-purple-300">Seal #</p>
                          <p className="font-medium text-white">{container.seal_number || 'N/A'}</p>
                        </div>
                        {container.temperature !== null && (
                          <div>
                            <p className="text-purple-300 flex items-center gap-1">
                              <ThermometerSun className="w-3 h-3" />
                              Temp
                            </p>
                            <p className="font-medium text-white">{container.temperature}°C</p>
                          </div>
                        )}
                        {container.humidity !== null && (
                          <div>
                            <p className="text-purple-300 flex items-center gap-1">
                              <Droplets className="w-3 h-3" />
                              Humidity
                            </p>
                            <p className="font-medium text-white">{container.humidity}%</p>
                          </div>
                        )}
                      </div>
                      {container.current_location && (
                        <div className="mt-3 pt-3 border-t border-purple-500/20">
                          <p className="text-xs text-purple-300">Current Location</p>
                          <p className="text-sm font-medium text-white mt-1">{container.current_location}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-purple-400" />
                  Tracking Timeline
                </h3>
                <div className="relative">
                  <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-purple-500/30"></div>
                  <div className="space-y-4">
                    {events.map((event, index) => (
                      <div key={event.id} className="relative pl-10">
                        <div className="absolute left-0 w-8 h-8 rounded-full bg-purple-600/50 border-4 border-slate-800 flex items-center justify-center">
                          <div className="w-2 h-2 rounded-full bg-purple-400"></div>
                        </div>
                        <div className="bg-slate-700/50 border border-purple-500/20 rounded-lg p-4">
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <p className="font-semibold text-white capitalize">{event.event_type.replace('-', ' ')}</p>
                              <p className="text-sm text-purple-200 mt-1">{event.location}</p>
                            </div>
                            <span className="text-xs text-purple-300">{formatDate(event.event_timestamp)}</span>
                          </div>
                          {event.description && (
                            <p className="text-sm text-purple-200 mt-2">{event.description}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
