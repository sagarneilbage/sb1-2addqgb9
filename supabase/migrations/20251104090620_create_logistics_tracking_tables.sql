/*
  # Logistics Tracking Platform - Database Schema

  ## Overview
  Complete database schema for a shipment and container tracking platform inspired by Hashmove.
  Includes comprehensive tracking capabilities, real-time status updates, and analytics support.

  ## New Tables

  ### 1. `shipments`
  Main shipment records with origin/destination and routing details
  - `id` (uuid, primary key) - Unique shipment identifier
  - `shipment_number` (text, unique) - Human-readable tracking number
  - `status` (text) - Current shipment status
  - `shipment_type` (text) - Sea, Air, Ground, or Multimodal
  - `origin_port` (text) - Origin location
  - `destination_port` (text) - Destination location
  - `departure_date` (timestamptz) - Scheduled departure
  - `arrival_date` (timestamptz) - Estimated arrival
  - `actual_arrival_date` (timestamptz) - Actual arrival time
  - `carrier_name` (text) - Shipping carrier
  - `vessel_name` (text) - Vessel/flight/truck identifier
  - `shipper_name` (text) - Shipper information
  - `consignee_name` (text) - Consignee information
  - `total_containers` (integer) - Number of containers
  - `total_weight` (numeric) - Total weight in kg
  - `total_value` (numeric) - Cargo value in USD
  - `created_at` (timestamptz) - Record creation time
  - `updated_at` (timestamptz) - Last update time

  ### 2. `containers`
  Individual container tracking within shipments
  - `id` (uuid, primary key) - Unique container identifier
  - `shipment_id` (uuid, foreign key) - Associated shipment
  - `container_number` (text, unique) - Container tracking number
  - `container_type` (text) - 20ft, 40ft, 40ft HC, etc.
  - `status` (text) - Current container status
  - `seal_number` (text) - Security seal number
  - `weight` (numeric) - Container weight in kg
  - `cargo_description` (text) - Contents description
  - `temperature` (numeric) - For reefer containers (°C)
  - `humidity` (numeric) - Humidity percentage
  - `current_location` (text) - Current location
  - `last_updated` (timestamptz) - Last status update
  - `created_at` (timestamptz) - Record creation time

  ### 3. `tracking_events`
  Chronological tracking events for shipments and containers
  - `id` (uuid, primary key) - Unique event identifier
  - `shipment_id` (uuid, foreign key) - Related shipment
  - `container_id` (uuid, foreign key, nullable) - Related container if applicable
  - `event_type` (text) - Type of event (departed, arrived, customs, etc.)
  - `event_status` (text) - Status update
  - `location` (text) - Event location
  - `description` (text) - Detailed description
  - `event_timestamp` (timestamptz) - When event occurred
  - `created_at` (timestamptz) - Record creation time

  ### 4. `notifications`
  System notifications and alerts for users
  - `id` (uuid, primary key) - Unique notification identifier
  - `shipment_id` (uuid, foreign key) - Related shipment
  - `notification_type` (text) - Alert, Update, Delay, etc.
  - `title` (text) - Notification title
  - `message` (text) - Notification content
  - `is_read` (boolean) - Read status
  - `priority` (text) - low, medium, high, urgent
  - `created_at` (timestamptz) - Notification creation time

  ### 5. `documents`
  Shipping documents and paperwork
  - `id` (uuid, primary key) - Unique document identifier
  - `shipment_id` (uuid, foreign key) - Related shipment
  - `document_type` (text) - Bill of Lading, Invoice, Certificate, etc.
  - `document_name` (text) - Document filename
  - `document_url` (text) - Storage URL
  - `uploaded_at` (timestamptz) - Upload timestamp
  - `created_at` (timestamptz) - Record creation time

  ## Security
  - Enable RLS on all tables
  - Add policies for public read access (demo purposes)
  - In production, these should be restricted to authenticated users with proper ownership checks

  ## Indexes
  - Add indexes on frequently queried columns for performance
  - Includes shipment_number, container_number, status fields, and timestamps
*/

-- Create shipments table
CREATE TABLE IF NOT EXISTS shipments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_number text UNIQUE NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  shipment_type text NOT NULL,
  origin_port text NOT NULL,
  destination_port text NOT NULL,
  departure_date timestamptz,
  arrival_date timestamptz,
  actual_arrival_date timestamptz,
  carrier_name text,
  vessel_name text,
  shipper_name text NOT NULL,
  consignee_name text NOT NULL,
  total_containers integer DEFAULT 0,
  total_weight numeric(10,2) DEFAULT 0,
  total_value numeric(12,2) DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create containers table
CREATE TABLE IF NOT EXISTS containers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id uuid REFERENCES shipments(id) ON DELETE CASCADE,
  container_number text UNIQUE NOT NULL,
  container_type text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  seal_number text,
  weight numeric(10,2),
  cargo_description text,
  temperature numeric(5,2),
  humidity numeric(5,2),
  current_location text,
  last_updated timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Create tracking_events table
CREATE TABLE IF NOT EXISTS tracking_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id uuid REFERENCES shipments(id) ON DELETE CASCADE,
  container_id uuid REFERENCES containers(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  event_status text NOT NULL,
  location text NOT NULL,
  description text,
  event_timestamp timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Create notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id uuid REFERENCES shipments(id) ON DELETE CASCADE,
  notification_type text NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  is_read boolean DEFAULT false,
  priority text DEFAULT 'medium',
  created_at timestamptz DEFAULT now()
);

-- Create documents table
CREATE TABLE IF NOT EXISTS documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id uuid REFERENCES shipments(id) ON DELETE CASCADE,
  document_type text NOT NULL,
  document_name text NOT NULL,
  document_url text NOT NULL,
  uploaded_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_shipments_number ON shipments(shipment_number);
CREATE INDEX IF NOT EXISTS idx_shipments_status ON shipments(status);
CREATE INDEX IF NOT EXISTS idx_shipments_dates ON shipments(departure_date, arrival_date);
CREATE INDEX IF NOT EXISTS idx_containers_number ON containers(container_number);
CREATE INDEX IF NOT EXISTS idx_containers_shipment ON containers(shipment_id);
CREATE INDEX IF NOT EXISTS idx_tracking_events_shipment ON tracking_events(shipment_id);
CREATE INDEX IF NOT EXISTS idx_tracking_events_container ON tracking_events(container_id);
CREATE INDEX IF NOT EXISTS idx_tracking_events_timestamp ON tracking_events(event_timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_shipment ON notifications(shipment_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(is_read);

-- Enable Row Level Security
ALTER TABLE shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE containers ENABLE ROW LEVEL SECURITY;
ALTER TABLE tracking_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (demo purposes)
-- In production, replace with authenticated user policies

CREATE POLICY "Public can view shipments"
  ON shipments FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Public can insert shipments"
  ON shipments FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Public can update shipments"
  ON shipments FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public can view containers"
  ON containers FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Public can insert containers"
  ON containers FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Public can update containers"
  ON containers FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public can view tracking events"
  ON tracking_events FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Public can insert tracking events"
  ON tracking_events FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Public can view notifications"
  ON notifications FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Public can insert notifications"
  ON notifications FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Public can update notifications"
  ON notifications FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public can view documents"
  ON documents FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Public can insert documents"
  ON documents FOR INSERT
  TO anon
  WITH CHECK (true);