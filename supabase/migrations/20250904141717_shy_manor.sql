/*
  # Create match assignments table for tennis planning

  1. New Tables
    - `match_assignments`
      - `id` (uuid, primary key)
      - `week` (integer) - Week number (1-20)
      - `time_slot` (text) - Time slot (17:30, 18:30, etc.)
      - `court_number` (integer) - Court number
      - `player1_name` (text, nullable) - First player name
      - `player2_name` (text, nullable) - Second player name  
      - `player3_name` (text, nullable) - Third player name (doubles)
      - `player4_name` (text, nullable) - Fourth player name (doubles)
      - `is_doubles` (boolean) - Whether it's a doubles match
      - `reserved_by_name` (text, nullable) - Name of person who made reservation
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on `match_assignments` table
    - Add policies for public access (since this is a club app)
*/

CREATE TABLE IF NOT EXISTS match_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  week integer NOT NULL,
  time_slot text NOT NULL,
  court_number integer NOT NULL,
  player1_name text,
  player2_name text,
  player3_name text,
  player4_name text,
  is_doubles boolean DEFAULT false,
  reserved_by_name text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create unique constraint to prevent double bookings
CREATE UNIQUE INDEX IF NOT EXISTS match_assignments_unique_slot 
ON match_assignments (week, time_slot, court_number);

-- Enable RLS
ALTER TABLE match_assignments ENABLE ROW LEVEL SECURITY;

-- Allow public access for club members
CREATE POLICY "Anyone can read match assignments"
  ON match_assignments
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Anyone can insert match assignments"
  ON match_assignments
  FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Anyone can update match assignments"
  ON match_assignments
  FOR UPDATE
  TO public
  USING (true);

CREATE POLICY "Anyone can delete match assignments"
  ON match_assignments
  FOR DELETE
  TO public
  USING (true);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_match_assignments_updated_at
  BEFORE UPDATE ON match_assignments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();