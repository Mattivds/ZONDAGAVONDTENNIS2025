export interface Player {
  id: string;
  name: string;
  ranking: number;
  type: 'vast' | 'half';
  availability?: PlayerAvailability[];
}

export interface PlayerAvailability {
  playerId: string;
  week: number;
  timeSlots: {
    '17:30': boolean;
    '18:30': boolean;
    '19:30': boolean;
    '20:30': boolean;
  };
}

export interface TimeSlot {
  id: string;
  startTime: string;
  endTime: string;
  courts: number;
}

export interface Match {
  id: string;
  week: number;
  date: string;
  timeSlot: TimeSlot;
  court: number;
  player1?: Player;
  player2?: Player;
  player3?: Player; // For doubles - partner of player1
  player4?: Player; // For doubles - partner of player2
  isDoubles: boolean;
  isReserved: boolean;
  reservedBy?: string;
}