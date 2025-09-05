/*
  # Create player availability table

  1. New Tables
    - `player_availability`
      - `id` (uuid, primary key)
      - `player_name` (text, not null)
      - `week` (integer, not null)
      - `time_slot_17_30` (boolean, default true)
      - `time_slot_18_30` (boolean, default true)
      - `time_slot_19_30` (boolean, default true)
      - `time_slot_20_30` (boolean, default true)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on `player_availability` table
    - Add policy for anyone to read and manage availability
    - Add unique constraint on player_name + week combination

  3. Indexes
    - Add index on player_name for faster queries
    - Add index on week for faster queries
*/

CREATE TABLE IF NOT EXISTS player_availability (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_name text NOT NULL,
  week integer NOT NULL,
  time_slot_17_30 boolean DEFAULT true,
  time_slot_18_30 boolean DEFAULT true,
  time_slot_19_30 boolean DEFAULT true,
  time_slot_20_30 boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(player_name, week)
);

ALTER TABLE player_availability ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read availability (needed for planning)
CREATE POLICY "Anyone can read player availability"
  ON player_availability
  FOR SELECT
  TO public
  USING (true);

-- Allow anyone to insert their own availability
CREATE POLICY "Anyone can insert player availability"
  ON player_availability
  FOR INSERT
  TO public
  WITH CHECK (true);

-- Allow anyone to update availability
CREATE POLICY "Anyone can update player availability"
  ON player_availability
  FOR UPDATE
  TO public
  USING (true);

-- Allow anyone to delete availability (for cleanup)
CREATE POLICY "Anyone can delete player availability"
  ON player_availability
  FOR DELETE
  TO public
  USING (true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_player_availability_player_name 
  ON player_availability(player_name);

CREATE INDEX IF NOT EXISTS idx_player_availability_week 
  ON player_availability(week);

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_player_availability_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_player_availability_updated_at
  BEFORE UPDATE ON player_availability
  FOR EACH ROW
  EXECUTE FUNCTION update_player_availability_updated_at();