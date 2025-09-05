import { Player, Match, TimeSlot } from '../types';
import type { PlayerAvailability } from '../types';

export const players: Player[] = [
  { id: '1', name: 'Mattias', ranking: 55, type: 'vast' },
  { id: '2', name: 'Brent', ranking: 5, type: 'vast' },
  { id: '3', name: 'Sander', ranking: 35, type: 'vast' },
  { id: '4', name: 'Aaron', ranking: 50, type: 'vast' },
  { id: '5', name: 'Gilles', ranking: 10, type: 'vast' },
  { id: '6', name: 'Sander B', ranking: 75, type: 'vast' },
  { id: '7', name: 'Nicolas', ranking: 15, type: 'vast' },
  { id: '8', name: 'Koenraad', ranking: 25, type: 'vast' },
  { id: '9', name: 'Seppe', ranking: 55, type: 'vast' },
  { id: '10', name: 'Remi', ranking: 25, type: 'vast' },
  { id: '11', name: 'Ruben', ranking: 70, type: 'vast' },
  { id: '12', name: 'Wout', ranking: 20, type: 'vast' },
  { id: '13', name: 'Jasper', ranking: 75, type: 'half' },
  { id: '14', name: 'Tibo', ranking: 65, type: 'half' },
  { id: '15', name: 'Elien', ranking: 55, type: 'half' },
  { id: '16', name: 'Thomas', ranking: 35, type: 'half' }
];

export const timeSlots: TimeSlot[] = [
  { id: '1', startTime: '17:30', endTime: '18:30', courts: 1 },
  { id: '2', startTime: '18:30', endTime: '19:30', courts: 2 },
  { id: '3', startTime: '19:30', endTime: '20:30', courts: 2 },
  { id: '4', startTime: '20:30', endTime: '21:30', courts: 2 }
];

const getDateForWeek = (week: number): string => {
  const startDate = new Date(2025, 9, 5); // October 5, 2025 (maand is 0-indexed)
  
  // Skip weeks: 21/12/2025 (week 12), 28/12/2025 (week 13), 04/01/2026 (week 14)
  // We need to skip 3 consecutive weeks starting from week 12
  const holidayStartWeek = 12;
  const holidayWeeksCount = 3;
  
  let adjustedWeek = week;
  
  // If the requested week is after the holiday period, add the number of skipped weeks
  if (week >= holidayStartWeek) {
    adjustedWeek += holidayWeeksCount;
  }
  
  const weekDate = new Date(startDate);
  weekDate.setDate(startDate.getDate() + (adjustedWeek - 1) * 7);
  
  return weekDate.toLocaleDateString('nl-NL', { 
    weekday: 'short', 
    day: 'numeric', 
    month: 'short' 
  });
};

export const generateInitialMatches = (autoGenerate = false): Match[] => {
  const matches: Match[] = [];
  
  // Define court availability per time slot
  const courtsByTimeSlot = {
    '17:30': 1,  // Only court 1
    '18:30': 2,  // Courts 1 and 2
    '19:30': 2,  // Courts 1 and 2
    '20:30': 2   // Courts 1 and 2
  };
  
  for (let week = 1; week <= 20; week++) {
    timeSlots.forEach(timeSlot => {
      const maxCourts = courtsByTimeSlot[timeSlot.startTime as keyof typeof courtsByTimeSlot] || 1;
      for (let court = 1; court <= maxCourts; court++) {
        matches.push({
          id: `${week}-${timeSlot.id}-${court}`,
          week,
          date: getDateForWeek(week),
          timeSlot,
          court,
          player1: undefined,
          player2: undefined,
          player3: undefined,
          player4: undefined,
          isDoubles: false,
          isReserved: false,
          reservedBy: undefined
        });
      }
    });
  }

  if (autoGenerate) {
    // Auto-planning logic would go here
    // This is a simplified version - in a real app this would be much more complex
    return matches;
  }

  return matches;
};

export const generateAutoPlanning = (availability: PlayerAvailability[] = []): Match[] => {
  const matches: Match[] = [];
  const regularPlayers = players.filter(p => p.type === 'vast');
  const halfPlayers = players.filter(p => p.type === 'half');
  
  // Track opponent history to prevent consecutive weeks against same opponent
  const opponentHistory: { [playerId: string]: { [opponentId: string]: number[] } } = {};
  players.forEach(player => {
    opponentHistory[player.id] = {};
    players.forEach(opponent => {
      if (opponent.id !== player.id) {
        opponentHistory[player.id][opponent.id] = [];
      }
    });
  });
  
  // Define court availability per time slot
  const courtsByTimeSlot = {
    '17:30': 1,  // Only court 1
    '18:30': 2,  // Courts 1 and 2
    '19:30': 2,  // Courts 1 and 2
    '20:30': 2   // Courts 1 and 2
  };
  
  // Create all empty matches first
  for (let week = 1; week <= 20; week++) {
    timeSlots.forEach(timeSlot => {
      const maxCourts = courtsByTimeSlot[timeSlot.startTime as keyof typeof courtsByTimeSlot] || 1;
      for (let court = 1; court <= maxCourts; court++) {
        matches.push({
          id: `${week}-${timeSlot.id}-${court}`,
          week,
          date: getDateForWeek(week),
          timeSlot,
          court,
          player1: undefined,
          player2: undefined,
          player3: undefined,
          player4: undefined,
          isDoubles: false,
          isReserved: false,
          reservedBy: undefined
        });
      }
    });
  }
  
  // Helper function to get available players for a specific week/timeslot using Supabase data
  const getAvailablePlayersForSlot = (week: number, timeSlotStart: string, excludePlayerIds: string[] = []) => {
    const sameTimeSlotMatches = matches.filter(m => 
      m.week === week && 
      m.timeSlot.startTime === timeSlotStart &&
      (m.player1 || m.player2)
    );
    
    const busyPlayerIds = sameTimeSlotMatches.flatMap(m => 
      [m.player1?.id, m.player2?.id].filter(Boolean)
    );
    
    return players.filter(p => {
      if (busyPlayerIds.includes(p.id) || excludePlayerIds.includes(p.id)) {
        return false;
      }
      
      // Check player availability from Supabase data
      // We use player name as the key since that's how it's stored in Supabase
      const playerAvailability = availability.find(a => 
        a.playerId === p.name && a.week === week
      );
      
      if (playerAvailability) {
        const timeSlotKey = timeSlotStart as keyof typeof playerAvailability.timeSlots;
        return playerAvailability.timeSlots[timeSlotKey];
      }
      
      // If no availability record found in Supabase, assume available (default behavior)
      return true;
    });
  };
  
  // Helper function to find best opponent based on ranking
  const findBestOpponent = (player: Player, availablePlayers: Player[]): Player | null => {
    if (availablePlayers.length === 0) return null;
    
    // Filter out opponents played against in the previous week
    const currentWeek = Math.floor(matches.filter(m => m.player1 || m.player2).length / 7) + 1;
    const eligibleOpponents = availablePlayers.filter(opponent => {
      if (opponent.id === player.id) return false;
      
      // Check if they played against each other last week
      const lastWeekGames = opponentHistory[player.id][opponent.id] || [];
      const playedLastWeek = lastWeekGames.includes(currentWeek - 1);
      
      return !playedLastWeek;
    });
    
    // If no eligible opponents (all played last week), fall back to all available
    const candidateOpponents = eligibleOpponents.length > 0 ? eligibleOpponents : availablePlayers.filter(p => p.id !== player.id);
    
    // Sort by ranking difference (closest ranking first), then by least recent games
    const sortedOpponents = availablePlayers
      .sort((a, b) => {
        // First priority: avoid recent opponents
        const aLastGame = Math.max(...(opponentHistory[player.id][a.id] || [0]));
        const bLastGame = Math.max(...(opponentHistory[player.id][b.id] || [0]));
        
        if (aLastGame !== bLastGame) {
          return aLastGame - bLastGame; // Prefer opponent not played recently
        }
        
        // Second priority: ranking difference
        const diffA = Math.abs(a.ranking - player.ranking);
        const diffB = Math.abs(b.ranking - player.ranking);
        return diffA - diffB;
      });
    
    return sortedOpponents[0] || null;
  };
  
  // Helper function to get player's required hours
  const getRequiredHours = (player: Player): number => {
    return player.type === 'vast' ? 20 : 10;
  };
  
  // Helper function to get player's current hours
  const getCurrentHours = (playerId: string): number => {
    return matches.filter(m => 
      m.player1?.id === playerId || m.player2?.id === playerId
    ).length;
  };
  
  // Main planning algorithm
  for (let week = 1; week <= 20; week++) {
    // Determine who should play this week
    const playersNeedingGames: Player[] = [];
    
    // All regular players should play every week
    regularPlayers.forEach(player => {
      const currentHours = getCurrentHours(player.id);
      const requiredHours = getRequiredHours(player);
      
      if (currentHours < requiredHours) {
        playersNeedingGames.push(player);
      }
    });
    
    // Half players should play every other week, but ensure they get their 10 hours
    halfPlayers.forEach(player => {
      const currentHours = getCurrentHours(player.id);
      const requiredHours = getRequiredHours(player);
      const weeksRemaining = 21 - week; // Updated for 20 weeks total
      const hoursNeeded = requiredHours - currentHours;
      
      // Play every other week (odd weeks for some, even for others to distribute)
      const playerIndex = halfPlayers.findIndex(p => p.id === player.id);
      const shouldPlayThisWeek = (week + playerIndex) % 2 === 1;
      
      // Or if behind schedule and running out of time
      const isBehindSchedule = hoursNeeded > 0 && weeksRemaining <= hoursNeeded * 1.5;
      
      if ((shouldPlayThisWeek || isBehindSchedule) && currentHours < requiredHours) {
        playersNeedingGames.push(player);
      }
    });
    
    // Sort players by priority (those most behind schedule first)
    playersNeedingGames.sort((a, b) => {
      const aHoursNeeded = getRequiredHours(a) - getCurrentHours(a.id);
      const bHoursNeeded = getRequiredHours(b) - getCurrentHours(b.id);
      const weeksRemaining = 21 - week; // Updated for 20 weeks total
      
      const aPriority = aHoursNeeded / weeksRemaining;
      const bPriority = bHoursNeeded / weeksRemaining;
      
      return bPriority - aPriority; // Higher priority first
    });
    
    // Helper function to find consecutive time slots for a player
    const findConsecutiveSlots = (playerId: string, slotsNeeded: number): Match[] => {
      // Maximum 2 hours per week (and per day)
      if (slotsNeeded > 2) {
        slotsNeeded = 2;
      }
      
      const weekMatches = matches.filter(m => m.week === week);
      
      const timeSlotOrder = ['17:30', '18:30', '19:30', '20:30'];
      
      // Check if player is already busy in any time slot this week
      const busySlots = new Set<string>();
      weekMatches.forEach(match => {
        if (match.player1?.id === playerId || match.player2?.id === playerId) {
          busySlots.add(match.timeSlot.startTime);
        }
      });
      
      // Check player availability for this week
      const playerAvailability = availability.find(a => 
        a.playerId === playerId && a.week === week
      );
      
      // Find exactly consecutive available slots (no gaps allowed)
      for (let startIdx = 0; startIdx <= timeSlotOrder.length - slotsNeeded; startIdx++) {
        const consecutiveSlots: Match[] = [];
        let canUseConsecutive = true;
        
        for (let i = 0; i < slotsNeeded; i++) {
          const timeSlot = timeSlotOrder[startIdx + i];
          
          // Check if player is already busy in this slot
          if (busySlots.has(timeSlot)) {
            canUseConsecutive = false;
            break;
          }
          
          // Check player availability for this time slot
          if (playerAvailability) {
            const timeSlotKey = timeSlot as keyof typeof playerAvailability.timeSlots;
            if (!playerAvailability.timeSlots[timeSlotKey]) {
              canUseConsecutive = false;
              break;
            }
          }
          
          // Find available courts in this specific time slot
          const availableCourts = weekMatches.filter(m => 
            m.timeSlot.startTime === timeSlot && !m.isReserved
          );
          
          if (availableCourts.length === 0) {
            canUseConsecutive = false;
            break;
          }
          
          consecutiveSlots.push(availableCourts[0]); // Take first available court
        }
        
        if (canUseConsecutive && consecutiveSlots.length === slotsNeeded) {
          return consecutiveSlots;
        }
      }
      
      return []; // No consecutive slots found
    };
    
    // Determine how many games each player needs this week
    const playerGameNeeds = new Map<string, number>();
    playersNeedingGames.forEach(player => {
      const currentHours = getCurrentHours(player.id);
      const requiredHours = getRequiredHours(player);
      const weeksRemaining = 21 - week; // Updated for 20 weeks total
      const hoursNeeded = requiredHours - currentHours;
      
      // Calculate games needed this week
      let gamesThisWeek = 1; // Default to 1 hour
      
      // Only assign 2 hours if player is behind schedule and needs it
      if (player.type === 'vast') {
        const averagePerWeek = hoursNeeded / weeksRemaining;
        if (averagePerWeek > 1.5 && hoursNeeded > weeksRemaining) {
          gamesThisWeek = 2;
        }
      } else if (player.type === 'half') {
        // Half players might need 2 hours occasionally if behind
        const averagePerWeek = hoursNeeded / weeksRemaining;
        if (averagePerWeek > 1.2 && hoursNeeded > weeksRemaining) {
          gamesThisWeek = 2;
        }
      }
      
      playerGameNeeds.set(player.id, gamesThisWeek);
    });
    
    // Assign matches for this week - prioritize consecutive slots for multi-game players
    const weekMatches = matches.filter(m => m.week === week);
    
    // Track hours assigned this week to enforce 2-hour limit
    const weeklyHoursAssigned = new Map<string, number>();
    
    // First, handle players who need multiple games (assign consecutive slots)
    const playersNeedingMultipleGames = playersNeedingGames.filter(p => 
      (playerGameNeeds.get(p.id) || 1) > 1
    );
    
    for (const player of playersNeedingMultipleGames) {
      const gamesNeeded = playerGameNeeds.get(player.id) || 1;
      const currentWeeklyHours = weeklyHoursAssigned.get(player.id) || 0;
      const remainingHoursThisWeek = Math.min(gamesNeeded, 2 - currentWeeklyHours);
      
      if (remainingHoursThisWeek <= 0) continue; // Skip if already at 2-hour limit
      
      // For multiple games, try to get exactly 2 consecutive slots
      const consecutiveSlots = findConsecutiveSlots(player.id, remainingHoursThisWeek);
      
      // Only assign if we can get the exact number of consecutive slots needed
      if (consecutiveSlots.length === remainingHoursThisWeek) {
        let assignedGames = 0;
        
        // Assign the consecutive games
        for (let i = 0; i < consecutiveSlots.length && assignedGames < remainingHoursThisWeek; i++) {
          const match = consecutiveSlots[i];
          const availablePlayers = getAvailablePlayersForSlot(week, match.timeSlot.startTime, [player.id]);
          const eligibleOpponents = playersNeedingGames.filter(p => 
            p.id !== player.id && availablePlayers.some(ap => ap.id === p.id)
          );
          
          if (eligibleOpponents.length > 0) {
            const opponent = findBestOpponent(player, eligibleOpponents);
            
            if (opponent) {
              const opponentWeeklyHours = weeklyHoursAssigned.get(opponent.id) || 0;
              if (opponentWeeklyHours >= 2) continue; // Skip if opponent already at limit
              
              // Assign the match
              match.player1 = player;
              match.player2 = opponent;
              match.isReserved = true;
              match.reservedBy = player.id;
              
              // Update weekly hours tracking
              weeklyHoursAssigned.set(player.id, (weeklyHoursAssigned.get(player.id) || 0) + 1);
              weeklyHoursAssigned.set(opponent.id, (weeklyHoursAssigned.get(opponent.id) || 0) + 1);
              
              // Record this pairing in opponent history
              opponentHistory[player.id][opponent.id].push(week);
              opponentHistory[opponent.id][player.id].push(week);
              
              assignedGames++;
            }
          }
        }
        
        // Only remove player if they got their required consecutive games
        if (assignedGames === remainingHoursThisWeek) {
          const playerIndex = playersNeedingGames.findIndex(p => p.id === player.id);
          if (playerIndex > -1) playersNeedingGames.splice(playerIndex, 1);
        }
      } else {
        // If we can't find consecutive slots, reduce to 1 hour instead
        playerGameNeeds.set(player.id, 1);
      }
    }
    
    // Then handle remaining single-game assignments
    for (const match of weekMatches) {
      if (match.isReserved) continue; // Skip already assigned matches
      if (playersNeedingGames.length < 2) break;
      
      const availablePlayers = getAvailablePlayersForSlot(week, match.timeSlot.startTime);
      const eligiblePlayers = playersNeedingGames.filter(p => 
        availablePlayers.some(ap => ap.id === p.id) && 
        (weeklyHoursAssigned.get(p.id) || 0) < 2 // Check 2-hour weekly limit
      );
      
      if (eligiblePlayers.length >= 2) {
        const player1 = eligiblePlayers[0];
        const eligibleOpponents = eligiblePlayers.slice(1).filter(p => 
          (weeklyHoursAssigned.get(p.id) || 0) < 2 // Check opponent's weekly limit too
        );
        const opponent = findBestOpponent(player1, eligibleOpponents);
        
        if (opponent) {
          // Assign the match
          match.player1 = player1;
          match.player2 = opponent;
          match.isReserved = true;
          match.reservedBy = player1.id;
          
          // Update weekly hours tracking
          weeklyHoursAssigned.set(player1.id, (weeklyHoursAssigned.get(player1.id) || 0) + 1);
          weeklyHoursAssigned.set(opponent.id, (weeklyHoursAssigned.get(opponent.id) || 0) + 1);
          
          // Record this pairing in opponent history
          opponentHistory[player1.id][opponent.id].push(week);
          opponentHistory[opponent.id][player1.id].push(week);
          
          // Remove players from the needing games list
          const player1Index = playersNeedingGames.findIndex(p => p.id === player1.id);
          const player2Index = playersNeedingGames.findIndex(p => p.id === opponent.id);
          
          if (player1Index > -1) playersNeedingGames.splice(player1Index, 1);
          if (player2Index > -1) playersNeedingGames.splice(player2Index, 1);
        }
      }
    }
  }
  
  return matches;
};