import { X, Plus, Info } from 'lucide-react';
import { useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';

type ShipmentInsert = Database['public']['Tables']['shipments']['Insert'];
type ContainerInsert = Database['public']['Tables']['containers']['Insert'];

interface NewShipmentFormProps {
  onClose: () => void;
  onSuccess: () => void;
}

export default function NewShipmentForm({ onClose, onSuccess }: NewShipmentFormProps) {
  const [loading, setLoading] = useState(false);
  const [bulkInput, setBulkInput] = useState('');
  const [containers, setContainers] = useState<string[]>(['']);
  const [mode, setMode] = useState<'bulk' | 'manual'>('bulk');

  const parseBulkInput = () => {
    const input = bulkInput.trim();
    if (!input) return [];

    const parsed = input
      .split(/[\s,\t\n]+/)
      .map(c => c.trim())
      .filter(Boolean);

    return parsed;
  };

  const handleBulkPaste = () => {
    const parsed = parseBulkInput();
    if (parsed.length > 0) {
      setContainers(parsed);
      setMode('manual');
    }
  };

  const addContainer = () => {
    setContainers([...containers, '']);
  };

  const removeContainer = (index: number) => {
    if (containers.length > 1) {
      setContainers(containers.filter((_, i) => i !== index));
    }
  };

  const updateContainer = (index: number, value: string) => {
    const updated = [...containers];
    updated[index] = value;
    setContainers(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      let containerNumbers: string[];

      if (mode === 'bulk' && bulkInput.trim()) {
        containerNumbers = parseBulkInput();
      } else {
        containerNumbers = containers.filter(c => c.trim());
      }

      if (containerNumbers.length === 0) {
        alert('Please enter at least one container number');
        setLoading(false);
        return;
      }

      for (const containerNumber of containerNumbers) {
        const { data: existingShipment } = await supabase
          .from('containers')
          .select('shipment_id, shipments(*)')
          .eq('container_number', containerNumber)
          .maybeSingle();

        if (existingShipment) {
          alert(`Container ${containerNumber} already exists in the system`);
          setLoading(false);
          return;
        }
      }

      const shipmentNumber = `SHIP${Date.now()}`;

      const shipment: ShipmentInsert = {
        shipment_number: shipmentNumber,
        shipment_type: 'sea',
        origin_port: 'To be updated',
        destination_port: 'To be updated',
        departure_date: null,
        arrival_date: null,
        carrier_name: 'Auto-detected',
        vessel_name: null,
        shipper_name: 'To be updated',
        consignee_name: 'To be updated',
        total_containers: containerNumbers.length,
        total_weight: 0,
        total_value: 0,
        status: 'pending',
      };

      const { data: shipmentData, error: shipmentError } = await supabase
        .from('shipments')
        .insert(shipment)
        .select()
        .single();

      if (shipmentError) throw shipmentError;

      const containerInserts: ContainerInsert[] = containerNumbers.map(number => ({
        shipment_id: shipmentData.id,
        container_number: number,
        container_type: '40ft',
        status: 'pending',
        current_location: 'Fetching data...',
      }));

      const { error: containersError } = await supabase
        .from('containers')
        .insert(containerInserts);

      if (containersError) throw containersError;

      const { error: eventError } = await supabase
        .from('tracking_events')
        .insert({
          shipment_id: shipmentData.id,
          event_type: 'created',
          event_status: 'pending',
          location: 'Origin',
          description: `Shipment created with ${containerNumbers.length} container(s). Fetching carrier data...`,
        });

      if (eventError) throw eventError;

      for (const containerNumber of containerNumbers) {
        try {
          const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/track-container`;
          const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ containerNumber }),
          });

          if (!response.ok) {
            console.error(`Failed to track container ${containerNumber}:`, await response.text());
          }
        } catch (trackError) {
          console.error(`Error tracking container ${containerNumber}:`, trackError);
        }
      }

      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error creating shipment:', error);
      alert('Failed to create shipment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-slate-800/95 backdrop-blur-xl rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col border border-purple-500/20">
        <div className="bg-gradient-to-r from-purple-600 to-violet-600 text-white p-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Add Containers</h2>
            <p className="text-purple-100 text-sm mt-1">Enter container numbers to track. Details will be fetched automatically.</p>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 p-6">
          <div className="space-y-6">
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <Info className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-blue-200">
                  <p className="font-medium mb-1">How it works:</p>
                  <p className="text-xs">Enter your container tracking numbers below. Our system will automatically fetch shipment details, origin, destination, and current status from carrier APIs.</p>
                </div>
              </div>
            </div>

            {mode === 'bulk' ? (
              <div>
                <label className="block text-sm font-medium text-purple-200 mb-2">
                  Bulk Add from Excel
                </label>
                <p className="text-xs text-purple-300/70 mb-3">
                  Paste Container Numbers (from Excel or any source)
                </p>
                <textarea
                  value={bulkInput}
                  onChange={(e) => setBulkInput(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-900/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/40 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors min-h-[120px] font-mono text-sm"
                  placeholder="Copy container numbers from Excel and paste here...&#10;Numbers can be separated by spaces, commas, tabs, or new lines.&#10;Example: MAEU12345789, CSLU9876543, TCLU4567890"
                />
                <p className="text-xs text-purple-300/50 mt-2">
                  Tip: Select container numbers from Excel (can be in a single cell, row, or column) and paste here. They'll be automatically split.
                </p>
                <button
                  type="button"
                  onClick={handleBulkPaste}
                  disabled={!bulkInput.trim()}
                  className="mt-3 px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Parse & Add Containers
                </button>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-sm font-medium text-purple-200">
                    Container List ({containers.filter(c => c.trim()).length})
                  </label>
                  <button
                    type="button"
                    onClick={() => setMode('bulk')}
                    className="text-xs text-purple-300 hover:text-purple-200 underline"
                  >
                    Switch to Bulk Input
                  </button>
                </div>
                <div className="space-y-3 max-h-[300px] overflow-y-auto">
                  {containers.map((container, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <span className="w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center text-white text-sm font-medium flex-shrink-0">
                        {index + 1}
                      </span>
                      <input
                        type="text"
                        value={container}
                        onChange={(e) => updateContainer(index, e.target.value)}
                        className="flex-1 px-4 py-2.5 bg-slate-900/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/40 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors"
                        placeholder="e.g., MAEU12345789, CSLU9876543"
                        required
                      />
                      {containers.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeContainer(index)}
                          className="w-10 h-10 rounded-lg bg-red-600/20 hover:bg-red-600/30 text-red-400 flex items-center justify-center transition-colors"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={addContainer}
                  className="mt-3 w-full px-4 py-2.5 bg-slate-700/50 hover:bg-slate-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Add Another Container
                </button>
              </div>
            )}
          </div>

          <div className="flex gap-3 mt-6 pt-6 border-t border-purple-500/20">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 px-6 py-3 bg-slate-700/50 text-white rounded-lg font-medium hover:bg-slate-700 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-6 py-3 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Adding Containers...
                </>
              ) : (
                `Add ${mode === 'bulk' && bulkInput.trim() ? parseBulkInput().length : containers.filter(c => c.trim()).length} Container(s)`
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
