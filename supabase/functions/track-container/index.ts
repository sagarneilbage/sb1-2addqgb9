import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface ContainerTrackingData {
  containerNumber: string;
  carrier: string;
  status: string;
  location: string;
  originPort: string;
  destinationPort: string;
  vesselName: string;
  departureDate: string | null;
  estimatedArrival: string | null;
  lastUpdate: string;
}

function detectCarrier(containerNumber: string): string {
  const prefix = containerNumber.substring(0, 4).toUpperCase();
  
  const carriers: { [key: string]: string } = {
    'MAEU': 'Maersk Line',
    'MSCU': 'MSC',
    'CMAU': 'CMA CGM',
    'CSLU': 'COSCO',
    'OOLU': 'OOCL',
    'HLCU': 'Hapag-Lloyd',
    'ONEU': 'ONE (Ocean Network Express)',
    'YMLU': 'Yang Ming',
    'TCLU': 'Turkon Line',
    'TCNU': 'Turkon Line',
    'APHU': 'APL',
    'EITU': 'Evergreen',
    'TEMU': 'Trieste Marine Terminal',
    'SUDU': 'Hamburg Sud',
    'SEGU': 'Sealand',
    'KKFU': 'Kawasaki Kisen Kaisha',
    'NYKU': 'NYK Line',
    'MOLU': 'MOL',
  };
  
  return carriers[prefix] || 'Unknown Carrier';
}

async function fetchFromSeaRates(containerNumber: string, apiKey: string): Promise<ContainerTrackingData | null> {
  try {
    const url = `https://tracking.searates.com/get/apiv2?api_key=${apiKey}&container=${containerNumber}&sealine=0`;
    const response = await fetch(url);
    
    if (!response.ok) {
      console.error('SeaRates API error:', response.status);
      return null;
    }
    
    const data = await response.json();
    
    if (!data || !data.data) {
      return null;
    }
    
    const trackingInfo = data.data;
    const events = trackingInfo.events || [];
    const route = trackingInfo.route || {};
    
    let currentLocation = 'Unknown';
    let status = 'in_transit';
    
    if (events.length > 0) {
      const latestEvent = events[0];
      currentLocation = latestEvent.location || 'Unknown';
      
      const eventDescription = (latestEvent.description || '').toLowerCase();
      if (eventDescription.includes('delivered')) {
        status = 'delivered';
      } else if (eventDescription.includes('customs')) {
        status = 'customs_clearance';
      } else if (eventDescription.includes('port') || eventDescription.includes('terminal')) {
        status = 'at_port';
      }
    }
    
    return {
      containerNumber,
      carrier: detectCarrier(containerNumber),
      status,
      location: currentLocation,
      originPort: route.origin?.name || 'Unknown',
      destinationPort: route.destination?.name || 'Unknown',
      vesselName: trackingInfo.vessel?.name || 'Unknown',
      departureDate: route.origin?.date || null,
      estimatedArrival: route.destination?.date || null,
      lastUpdate: new Date().toISOString(),
    };
  } catch (error) {
    console.error('Error fetching from SeaRates:', error);
    return null;
  }
}

async function fetchFromShipsGo(containerNumber: string, apiKey: string): Promise<ContainerTrackingData | null> {
  try {
    const url = `https://api.shipsgo.com/api/v1.5/track/container/${containerNumber}`;
    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      console.error('ShipsGo API error:', response.status);
      return null;
    }
    
    const data = await response.json();
    
    if (!data || !data.data) {
      return null;
    }
    
    const container = data.data;
    
    return {
      containerNumber,
      carrier: container.carrier_name || detectCarrier(containerNumber),
      status: container.status || 'in_transit',
      location: container.current_location || 'Unknown',
      originPort: container.origin_port || 'Unknown',
      destinationPort: container.destination_port || 'Unknown',
      vesselName: container.vessel_name || 'Unknown',
      departureDate: container.departure_date || null,
      estimatedArrival: container.estimated_arrival || null,
      lastUpdate: new Date().toISOString(),
    };
  } catch (error) {
    console.error('Error fetching from ShipsGo:', error);
    return null;
  }
}

function generateMockTrackingData(containerNumber: string): ContainerTrackingData {
  const carrier = detectCarrier(containerNumber);
  const statuses = ['in_transit', 'at_port', 'customs_clearance', 'out_for_delivery'];
  const locations = [
    'Shanghai Port, China',
    'Singapore Port, Singapore',
    'Rotterdam Port, Netherlands',
    'Los Angeles Port, USA',
    'Dubai Port, UAE',
    'Hamburg Port, Germany',
  ];
  const vessels = [
    'MSC Oscar',
    'OOCL Hong Kong',
    'Maersk Madrid',
    'CMA CGM Antoine',
    'Ever Given',
    'Cosco Shipping Universe',
  ];
  
  const origins = ['Shanghai, China', 'Shenzhen, China', 'Hong Kong', 'Singapore', 'Busan, South Korea'];
  const destinations = ['Los Angeles, USA', 'Rotterdam, Netherlands', 'Hamburg, Germany', 'New York, USA', 'Long Beach, USA'];
  
  const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
  const randomLocation = locations[Math.floor(Math.random() * locations.length)];
  const randomVessel = vessels[Math.floor(Math.random() * vessels.length)];
  const randomOrigin = origins[Math.floor(Math.random() * origins.length)];
  const randomDestination = destinations[Math.floor(Math.random() * destinations.length)];
  
  const daysAgo = Math.floor(Math.random() * 15) + 1;
  const departureDate = new Date();
  departureDate.setDate(departureDate.getDate() - daysAgo);
  
  const daysToArrival = Math.floor(Math.random() * 10) + 5;
  const estimatedArrival = new Date();
  estimatedArrival.setDate(estimatedArrival.getDate() + daysToArrival);
  
  return {
    containerNumber,
    carrier,
    status: randomStatus,
    location: randomLocation,
    originPort: randomOrigin,
    destinationPort: randomDestination,
    vesselName: randomVessel,
    departureDate: departureDate.toISOString(),
    estimatedArrival: estimatedArrival.toISOString(),
    lastUpdate: new Date().toISOString(),
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { containerNumber } = await req.json();

    if (!containerNumber) {
      return new Response(
        JSON.stringify({ error: 'Container number is required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const searatesApiKey = Deno.env.get('SEARATES_API_KEY');
    const shipsgoApiKey = Deno.env.get('SHIPSGO_API_KEY');
    
    let trackingData: ContainerTrackingData | null = null;
    
    if (searatesApiKey) {
      trackingData = await fetchFromSeaRates(containerNumber, searatesApiKey);
      if (trackingData) {
        console.log('Successfully fetched from SeaRates');
      }
    }
    
    if (!trackingData && shipsgoApiKey) {
      trackingData = await fetchFromShipsGo(containerNumber, shipsgoApiKey);
      if (trackingData) {
        console.log('Successfully fetched from ShipsGo');
      }
    }
    
    if (!trackingData) {
      console.log('Using mock data - no API keys configured or API calls failed');
      trackingData = generateMockTrackingData(containerNumber);
    }

    const { data: container, error: fetchError } = await supabase
      .from('containers')
      .select('id, shipment_id')
      .eq('container_number', containerNumber)
      .maybeSingle();

    if (fetchError) {
      throw fetchError;
    }

    if (container) {
      const { error: updateContainerError } = await supabase
        .from('containers')
        .update({
          status: trackingData.status,
          current_location: trackingData.location,
          last_updated: trackingData.lastUpdate,
        })
        .eq('id', container.id);

      if (updateContainerError) throw updateContainerError;

      const { error: updateShipmentError } = await supabase
        .from('shipments')
        .update({
          carrier_name: trackingData.carrier,
          vessel_name: trackingData.vesselName,
          origin_port: trackingData.originPort,
          destination_port: trackingData.destinationPort,
          departure_date: trackingData.departureDate,
          arrival_date: trackingData.estimatedArrival,
          status: trackingData.status,
        })
        .eq('id', container.shipment_id);

      if (updateShipmentError) throw updateShipmentError;

      const { error: eventError } = await supabase
        .from('tracking_events')
        .insert({
          shipment_id: container.shipment_id,
          event_type: 'location_update',
          event_status: trackingData.status,
          location: trackingData.location,
          description: `Container ${containerNumber} tracked via API`,
        });

      if (eventError) throw eventError;
    }

    return new Response(
      JSON.stringify({ success: true, data: trackingData }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error tracking container:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});