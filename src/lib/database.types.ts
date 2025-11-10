export interface Database {
  public: {
    Tables: {
      shipments: {
        Row: {
          id: string;
          shipment_number: string;
          status: string;
          shipment_type: string;
          origin_port: string;
          destination_port: string;
          departure_date: string | null;
          arrival_date: string | null;
          actual_arrival_date: string | null;
          carrier_name: string | null;
          vessel_name: string | null;
          shipper_name: string;
          consignee_name: string;
          total_containers: number;
          total_weight: number;
          total_value: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          shipment_number: string;
          status?: string;
          shipment_type: string;
          origin_port: string;
          destination_port: string;
          departure_date?: string | null;
          arrival_date?: string | null;
          actual_arrival_date?: string | null;
          carrier_name?: string | null;
          vessel_name?: string | null;
          shipper_name: string;
          consignee_name: string;
          total_containers?: number;
          total_weight?: number;
          total_value?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          shipment_number?: string;
          status?: string;
          shipment_type?: string;
          origin_port?: string;
          destination_port?: string;
          departure_date?: string | null;
          arrival_date?: string | null;
          actual_arrival_date?: string | null;
          carrier_name?: string | null;
          vessel_name?: string | null;
          shipper_name?: string;
          consignee_name?: string;
          total_containers?: number;
          total_weight?: number;
          total_value?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      containers: {
        Row: {
          id: string;
          shipment_id: string;
          container_number: string;
          container_type: string;
          status: string;
          seal_number: string | null;
          weight: number | null;
          cargo_description: string | null;
          temperature: number | null;
          humidity: number | null;
          current_location: string | null;
          last_updated: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          shipment_id: string;
          container_number: string;
          container_type: string;
          status?: string;
          seal_number?: string | null;
          weight?: number | null;
          cargo_description?: string | null;
          temperature?: number | null;
          humidity?: number | null;
          current_location?: string | null;
          last_updated?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          shipment_id?: string;
          container_number?: string;
          container_type?: string;
          status?: string;
          seal_number?: string | null;
          weight?: number | null;
          cargo_description?: string | null;
          temperature?: number | null;
          humidity?: number | null;
          current_location?: string | null;
          last_updated?: string;
          created_at?: string;
        };
      };
      tracking_events: {
        Row: {
          id: string;
          shipment_id: string;
          container_id: string | null;
          event_type: string;
          event_status: string;
          location: string;
          description: string | null;
          event_timestamp: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          shipment_id: string;
          container_id?: string | null;
          event_type: string;
          event_status: string;
          location: string;
          description?: string | null;
          event_timestamp?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          shipment_id?: string;
          container_id?: string | null;
          event_type?: string;
          event_status?: string;
          location?: string;
          description?: string | null;
          event_timestamp?: string;
          created_at?: string;
        };
      };
      notifications: {
        Row: {
          id: string;
          shipment_id: string;
          notification_type: string;
          title: string;
          message: string;
          is_read: boolean;
          priority: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          shipment_id: string;
          notification_type: string;
          title: string;
          message: string;
          is_read?: boolean;
          priority?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          shipment_id?: string;
          notification_type?: string;
          title?: string;
          message?: string;
          is_read?: boolean;
          priority?: string;
          created_at?: string;
        };
      };
      documents: {
        Row: {
          id: string;
          shipment_id: string;
          document_type: string;
          document_name: string;
          document_url: string;
          uploaded_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          shipment_id: string;
          document_type: string;
          document_name: string;
          document_url: string;
          uploaded_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          shipment_id?: string;
          document_type?: string;
          document_name?: string;
          document_url?: string;
          uploaded_at?: string;
          created_at?: string;
        };
      };
    };
  };
}
