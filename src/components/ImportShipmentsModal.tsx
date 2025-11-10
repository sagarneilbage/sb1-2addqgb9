import { X, Upload, AlertCircle, CheckCircle, FileText } from 'lucide-react';
import { useState } from 'react';
import { supabase } from '../lib/supabase';

interface ImportShipmentsModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

interface ImportResult {
  success: number;
  failed: number;
  errors: string[];
}

export default function ImportShipmentsModal({ onClose, onSuccess }: ImportShipmentsModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.type === 'text/csv' || selectedFile.name.endsWith('.csv')) {
        setFile(selectedFile);
        setResult(null);
      } else {
        alert('Please select a CSV file');
      }
    }
  };

  const parseCSV = (text: string): string[][] => {
    const rows: string[][] = [];
    let currentRow: string[] = [];
    let currentCell = '';
    let insideQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      const nextChar = text[i + 1];

      if (char === '"') {
        if (insideQuotes && nextChar === '"') {
          currentCell += '"';
          i++;
        } else {
          insideQuotes = !insideQuotes;
        }
      } else if (char === ',' && !insideQuotes) {
        currentRow.push(currentCell);
        currentCell = '';
      } else if ((char === '\n' || char === '\r') && !insideQuotes) {
        if (char === '\r' && nextChar === '\n') {
          i++;
        }
        if (currentCell || currentRow.length > 0) {
          currentRow.push(currentCell);
          rows.push(currentRow);
          currentRow = [];
          currentCell = '';
        }
      } else {
        currentCell += char;
      }
    }

    if (currentCell || currentRow.length > 0) {
      currentRow.push(currentCell);
      rows.push(currentRow);
    }

    return rows.filter(row => row.some(cell => cell.trim()));
  };

  const handleImport = async () => {
    if (!file) return;

    setImporting(true);
    const errors: string[] = [];
    let successCount = 0;
    let failedCount = 0;

    try {
      const text = await file.text();
      const rows = parseCSV(text);

      if (rows.length < 2) {
        alert('File must contain header row and at least one data row');
        setImporting(false);
        return;
      }

      const headers = rows[0].map(h => h.trim());
      const dataRows = rows.slice(1);

      const getColumnIndex = (name: string): number => {
        return headers.findIndex(h => h.toLowerCase() === name.toLowerCase());
      };

      for (let i = 0; i < dataRows.length; i++) {
        const row = dataRows[i];
        const rowNumber = i + 2;

        try {
          const shipmentNumber = row[getColumnIndex('Shipment Number')]?.trim();
          if (!shipmentNumber) {
            errors.push(`Row ${rowNumber}: Missing Shipment Number`);
            failedCount++;
            continue;
          }

          const { data: existingShipment } = await supabase
            .from('shipments')
            .select('id')
            .eq('shipment_number', shipmentNumber)
            .maybeSingle();

          if (existingShipment) {
            errors.push(`Row ${rowNumber}: Shipment ${shipmentNumber} already exists`);
            failedCount++;
            continue;
          }

          const shipmentData = {
            shipment_number: shipmentNumber,
            status: row[getColumnIndex('Status')]?.trim().toLowerCase() || 'pending',
            shipment_type: row[getColumnIndex('Type')]?.trim().toLowerCase() || 'sea',
            origin_port: row[getColumnIndex('Origin Port')]?.trim() || '',
            destination_port: row[getColumnIndex('Destination Port')]?.trim() || '',
            departure_date: row[getColumnIndex('Departure Date')]?.trim() || null,
            arrival_date: row[getColumnIndex('Arrival Date')]?.trim() || null,
            actual_arrival_date: row[getColumnIndex('Actual Arrival Date')]?.trim() || null,
            carrier_name: row[getColumnIndex('Carrier')]?.trim() || null,
            vessel_name: row[getColumnIndex('Vessel/Vehicle')]?.trim() || null,
            shipper_name: row[getColumnIndex('Shipper')]?.trim() || '',
            consignee_name: row[getColumnIndex('Consignee')]?.trim() || '',
            total_containers: parseInt(row[getColumnIndex('Total Containers')]?.trim()) || 0,
            total_weight: parseFloat(row[getColumnIndex('Total Weight (kg)')]?.trim()) || 0,
            total_value: parseFloat(row[getColumnIndex('Total Value (USD)')]?.trim()) || 0,
          };

          const { data: newShipment, error: shipmentError } = await supabase
            .from('shipments')
            .insert(shipmentData)
            .select()
            .single();

          if (shipmentError) throw shipmentError;

          const containerNumbers = row[getColumnIndex('Container Numbers')]?.split(';').map(s => s.trim()).filter(Boolean) || [];
          const containerTypes = row[getColumnIndex('Container Types')]?.split(';').map(s => s.trim()).filter(Boolean) || [];
          const containerStatuses = row[getColumnIndex('Container Statuses')]?.split(';').map(s => s.trim()).filter(Boolean) || [];
          const cargoDescriptions = row[getColumnIndex('Cargo Descriptions')]?.split(';').map(s => s.trim()).filter(Boolean) || [];
          const sealNumbers = row[getColumnIndex('Seal Numbers')]?.split(';').map(s => s.trim()).filter(Boolean) || [];
          const containerWeights = row[getColumnIndex('Container Weights')]?.split(';').map(s => s.trim()).filter(Boolean) || [];
          const temperatures = row[getColumnIndex('Temperatures (°C)')]?.split(';').map(s => s.trim()).filter(Boolean) || [];
          const humidities = row[getColumnIndex('Humidity (%)')]?.split(';').map(s => s.trim()).filter(Boolean) || [];
          const currentLocations = row[getColumnIndex('Current Locations')]?.split(';').map(s => s.trim()).filter(Boolean) || [];

          if (containerNumbers.length > 0 && newShipment) {
            const containers = containerNumbers.map((number, idx) => ({
              shipment_id: newShipment.id,
              container_number: number,
              container_type: containerTypes[idx] || '20ft',
              status: containerStatuses[idx] || 'pending',
              cargo_description: cargoDescriptions[idx] !== 'N/A' ? cargoDescriptions[idx] : null,
              seal_number: sealNumbers[idx] !== 'N/A' ? sealNumbers[idx] : null,
              weight: containerWeights[idx] ? parseFloat(containerWeights[idx].replace(/[^\d.]/g, '')) : null,
              temperature: temperatures[idx] && temperatures[idx] !== 'N/A' ? parseFloat(temperatures[idx].replace(/[^\d.-]/g, '')) : null,
              humidity: humidities[idx] && humidities[idx] !== 'N/A' ? parseFloat(humidities[idx].replace(/[^\d.]/g, '')) : null,
              current_location: currentLocations[idx] !== 'N/A' ? currentLocations[idx] : null,
            }));

            const { error: containersError } = await supabase
              .from('containers')
              .insert(containers);

            if (containersError) {
              console.error('Container insert error:', containersError);
            }
          }

          successCount++;
        } catch (error) {
          console.error(`Error processing row ${rowNumber}:`, error);
          errors.push(`Row ${rowNumber}: ${error instanceof Error ? error.message : 'Unknown error'}`);
          failedCount++;
        }
      }

      setResult({ success: successCount, failed: failedCount, errors });

      if (successCount > 0) {
        onSuccess();
      }
    } catch (error) {
      console.error('Import error:', error);
      alert('Failed to import file. Please check the file format.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-slate-800/95 backdrop-blur-xl rounded-2xl shadow-2xl max-w-2xl w-full border border-purple-500/20">
        <div className="bg-gradient-to-r from-purple-600 to-violet-600 text-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold">Import Shipments from Excel</h2>
              <p className="text-purple-100 text-sm mt-1">Upload a CSV file to bulk import shipments</p>
            </div>
            <button
              onClick={onClose}
              disabled={importing}
              className="w-10 h-10 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors disabled:opacity-50"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-blue-200">
                <p className="font-medium mb-2">CSV Format Requirements:</p>
                <ul className="list-disc list-inside space-y-1 text-xs">
                  <li>First row must contain column headers</li>
                  <li>Required columns: Shipment Number, Origin Port, Destination Port, Shipper, Consignee</li>
                  <li>Use the same format as the export file</li>
                  <li>Multiple containers can be separated with semicolons (;)</li>
                </ul>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-purple-200 mb-2">
              Select CSV File
            </label>
            <div className="relative">
              <input
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                disabled={importing}
                className="block w-full text-sm text-purple-200
                  file:mr-4 file:py-2.5 file:px-4
                  file:rounded-lg file:border-0
                  file:text-sm file:font-medium
                  file:bg-purple-600 file:text-white
                  hover:file:bg-purple-700
                  file:cursor-pointer cursor-pointer
                  disabled:opacity-50 disabled:cursor-not-allowed"
              />
            </div>
            {file && (
              <div className="mt-3 flex items-center gap-2 text-sm text-purple-200">
                <FileText className="w-4 h-4" />
                <span>{file.name}</span>
              </div>
            )}
          </div>

          {result && (
            <div className="space-y-3">
              <div className="bg-slate-700/50 rounded-lg p-4 border border-purple-500/20">
                <div className="flex items-center gap-4 mb-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-emerald-400" />
                    <span className="text-white font-medium">{result.success} succeeded</span>
                  </div>
                  {result.failed > 0 && (
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-5 h-5 text-red-400" />
                      <span className="text-white font-medium">{result.failed} failed</span>
                    </div>
                  )}
                </div>

                {result.errors.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-purple-500/20">
                    <p className="text-sm font-medium text-red-300 mb-2">Errors:</p>
                    <div className="max-h-40 overflow-y-auto space-y-1">
                      {result.errors.map((error, idx) => (
                        <p key={idx} className="text-xs text-red-200">{error}</p>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={handleImport}
              disabled={!file || importing}
              className="flex-1 px-6 py-2.5 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {importing ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Importing...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  Import Shipments
                </>
              )}
            </button>
            <button
              onClick={onClose}
              disabled={importing}
              className="px-6 py-2.5 bg-slate-700/50 text-white rounded-lg font-medium hover:bg-slate-700 transition-colors disabled:opacity-50"
            >
              {result ? 'Close' : 'Cancel'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
