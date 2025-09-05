import React, { useState } from 'react';
import { Player, Match, PlayerAvailability } from '../types';
import { Clock, Plus, X, Users, User, Trophy, ChevronLeft, ChevronRight } from 'lucide-react';

interface TennisCourtViewProps {
  matches: Match[];
  updateMatch: (matchId: string, updates: Partial<Match>) => void;
  currentUser: Player;
  players: Player[];
  selectedWeek: number;
  onWeekChange: (week: number) => void;
  availability: PlayerAvailability[];
}

export function TennisCourtView({ matches, updateMatch, currentUser, players, selectedWeek, onWeekChange, availability }: TennisCourtViewProps) {
  const [showPlayerSelect, setShowPlayerSelect] = useState(false);
  const [selectingFor, setSelectingFor] = useState<{ matchId: string; position: 'player1' | 'player2' | 'player3' | 'player4' } | null>(null);

  const weekMatches = matches.filter(match => match.week === selectedWeek);
  const timeSlots = ['17:30-18:30', '18:30-19:30', '19:30-20:30', '20:30-21:30'];
  
  const getMatchesForTimeSlot = (timeSlot: string) => {
    return weekMatches.filter(match => 
      `${match.timeSlot.startTime}-${match.timeSlot.endTime}` === timeSlot
    ).sort((a, b) => a.court - b.court);
  };

  // Get the date for display
  const weekDate = weekMatches[0]?.date || '';

  const handlePlayerSelect = (player: Player) => {
    if (selectingFor) {
      const match = matches.find(m => m.id === selectingFor.matchId);
      if (match) {
        // Check if player is already playing in the same time slot
        const sameTimeSlotMatches = matches.filter(m => 
          m.week === match.week && 
          m.timeSlot.startTime === match.timeSlot.startTime &&
          m.id !== match.id
        );
        
        const isPlayerBusyInTimeSlot = sameTimeSlotMatches.some(m => 
          m.player1?.id === player.id || 
          m.player2?.id === player.id || 
          m.player3?.id === player.id || 
          m.player4?.id === player.id
        );
        
        if (isPlayerBusyInTimeSlot) {
          alert(`${player.name} speelt al in dit tijdslot op een ander terrein.`);
          setShowPlayerSelect(false);
          setSelectingFor(null);
          return;
        }
        
        const isFirstPlayer = !match.player1 && !match.player2 && !match.player3 && !match.player4;
        
        updateMatch(selectingFor.matchId, {
          [selectingFor.position]: player,
          isReserved: true,
          reservedBy: isFirstPlayer ? currentUser.id : match.reservedBy
        });
      }
    }
    setShowPlayerSelect(false);
    setSelectingFor(null);
  };

  const removePlayer = (matchId: string, position: 'player1' | 'player2' | 'player3' | 'player4') => {
    const match = matches.find(m => m.id === matchId);
    if (!match) return;

    const updates: Partial<Match> = { [position]: undefined };
    
    // Check if match should be unreserved (no players left)
    const remainingPlayers = [
      position !== 'player1' ? match.player1 : undefined,
      position !== 'player2' ? match.player2 : undefined,
      position !== 'player3' ? match.player3 : undefined,
      position !== 'player4' ? match.player4 : undefined,
    ].filter(Boolean);

    if (remainingPlayers.length === 0) {
      updates.isReserved = false;
      updates.reservedBy = undefined;
    }
    
    updateMatch(matchId, updates);
  };

  const openPlayerSelect = (matchId: string, position: 'player1' | 'player2' | 'player3' | 'player4') => {
    setSelectingFor({ matchId, position });
    setShowPlayerSelect(true);
  };

  const toggleMatchType = (matchId: string) => {
    const match = matches.find(m => m.id === matchId);
    if (!match) return;

    const updates: Partial<Match> = {
      isDoubles: !match.isDoubles
    };

    // If switching to singles, remove player3 and player4
    if (match.isDoubles) {
      updates.player3 = undefined;
      updates.player4 = undefined;
    }

    updateMatch(matchId, updates);
  };

  const getAvailablePlayers = (matchId: string) => {
    const match = matches.find(m => m.id === matchId);
    if (!match) return players;

    // Get all players already in this specific match
    const usedPlayerIds = [match.player1?.id, match.player2?.id, match.player3?.id, match.player4?.id].filter(Boolean);
    
    // Get all players already playing in the same time slot (same hour)
    const sameTimeSlotMatches = matches.filter(m => 
      m.week === match.week && 
      m.timeSlot.startTime === match.timeSlot.startTime &&
      m.id !== match.id // Exclude current match
    );
    
    const playersInSameTimeSlot = sameTimeSlotMatches.flatMap(m => 
      [m.player1?.id, m.player2?.id, m.player3?.id, m.player4?.id].filter(Boolean)
    );
    
    // Combine both restrictions
    const unavailablePlayerIds = [...usedPlayerIds, ...playersInSameTimeSlot];
    
    // Filter by availability
    return players.filter(player => {
      if (unavailablePlayerIds.includes(player.id)) return false;
      
      // Check player availability for this week and time slot
      const playerAvailability = availability.find(a => 
        a.playerId === player.name && a.week === match.week
      );
      
      if (playerAvailability) {
        const timeSlotKey = match.timeSlot.startTime as keyof typeof playerAvailability.timeSlots;
        return playerAvailability.timeSlots[timeSlotKey];
      }
      
      // If no availability record found in Supabase, assume available (default behavior)
      return true;
    });
  };

  const renderPlayerSlot = (match: Match, position: 'player1' | 'player2' | 'player3' | 'player4', label: string) => {
    const player = match[position];
    const canRemove = currentUser.id === match.reservedBy || currentUser.name === 'Mattias';
    
    if (player) {
      return (
        <div className="bg-white rounded-lg shadow-lg p-3 text-center relative group min-w-[90px]">
          <div className="font-medium text-gray-900 text-sm">{player.name}</div>
          <div className="text-xs text-gray-500 flex items-center justify-center">
            <Trophy className="w-3 h-3 mr-1" />
            {player.ranking}
          </div>
          {canRemove && (
            <button
              onClick={() => removePlayer(match.id, position)}
              disabled={selectedWeek === 20}
              className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      );
    }

    return (
      <button
        onClick={() => openPlayerSelect(match.id, position)}
        className="border-2 border-dashed border-white border-opacity-60 hover:border-opacity-100 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg p-3 text-center text-white transition-all min-w-[90px]"
      >
        <Plus className="w-5 h-5 mx-auto mb-1" />
        <div className="text-sm font-medium">{label}</div>
      </button>
    );
  };

  return (
    <div className="space-y-8">
      {/* Week header with prominent date display */}
      <div className="relative py-4 bg-gradient-to-r from-green-600 to-emerald-600 dark:from-green-700 dark:to-emerald-700 rounded-xl text-white shadow-lg transition-colors duration-300">
        {/* Previous week button */}
        <button
          onClick={() => {
            onWeekChange(Math.max(1, selectedWeek - 1));
          }}
          disabled={selectedWeek === 1}
          className="absolute left-6 top-1/2 transform -translate-y-1/2 bg-white bg-opacity-20 hover:bg-opacity-30 disabled:opacity-50 disabled:cursor-not-allowed text-white p-3 rounded-full transition-all"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        
        {/* Week content - centered */}
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2">Week {selectedWeek}</h2>
          <p className="text-sm font-normal text-green-200 opacity-80">{weekDate}</p>
        </div>
        
        {/* Next week button */}
        <button
          onClick={() => {
            onWeekChange(Math.min(20, selectedWeek + 1));
          }}
          disabled={selectedWeek === 20}
          className="absolute right-6 top-1/2 transform -translate-y-1/2 bg-white bg-opacity-20 hover:bg-opacity-30 disabled:opacity-50 disabled:cursor-not-allowed text-white p-3 rounded-full transition-all"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>

      {timeSlots.map(timeSlot => {
        const slotMatches = getMatchesForTimeSlot(timeSlot);
        
        return (
          <div key={timeSlot} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-green-100 dark:border-gray-700 p-6 transition-colors duration-300">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center mb-6">
              <Clock className="w-5 h-5 mr-2 text-green-600 dark:text-green-400" />
              {timeSlot}
            </h3>

            {/* Tennis courts layout */}
            <div className={`grid gap-8 ${slotMatches.length === 1 ? 'grid-cols-1 max-w-sm mx-auto' : 'grid-cols-1 lg:grid-cols-2'}`}>
              {slotMatches.map(match => (
                <div key={match.id} className="relative">
                  {/* Court header - left aligned with toggle on right */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="bg-white dark:bg-gray-700 px-6 py-3 rounded-lg shadow-lg border-2 border-green-600 dark:border-green-500 transition-colors duration-300">
                      <span className="text-sm font-bold text-green-800 dark:text-green-300">Terrein {match.court}</span>
                    </div>
                    
                    {/* Singles/Doubles toggle - positioned on the right */}
                    <div className="flex items-center bg-white dark:bg-gray-700 rounded-lg shadow-lg border border-gray-200 dark:border-gray-600 overflow-hidden transition-colors duration-300">
                      <button
                        onClick={() => toggleMatchType(match.id)}
                        className={`flex items-center justify-center w-10 h-10 transition-colors ${
                          !match.isDoubles 
                            ? 'bg-blue-600 text-white' 
                            : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
                        }`}
                        title="Enkel wedstrijd"
                      >
                        <User className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => toggleMatchType(match.id)}
                        className={`flex items-center justify-center w-10 h-10 transition-colors ${
                          match.isDoubles 
                            ? 'bg-blue-600 text-white' 
                            : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
                        }`}
                        title="Dubbel wedstrijd"
                      >
                        <Users className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Tennis Court */}
                  <div className="relative bg-green-600 dark:bg-green-700 rounded-lg p-4 w-full max-w-sm mx-auto transition-colors duration-300" style={{ aspectRatio: '3/4' }}>
                    {/* Court boundaries */}
                    <div className="absolute inset-2 border-2 border-white rounded">
                      {/* Player 1 area (top) */}
                      <div className="absolute top-4 left-1/2 transform -translate-x-1/2 w-full max-w-[180px] flex justify-center">
                        {match.isDoubles ? (
                          <div className="flex space-x-2 justify-center">
                            {renderPlayerSlot(match, 'player1', 'Speler 1')}
                            {renderPlayerSlot(match, 'player3', 'Partner')}
                          </div>
                        ) : (
                          <div className="flex justify-center">
                            {renderPlayerSlot(match, 'player1', 'Speler 1')}
                          </div>
                        )}
                      </div>

                      {/* Service lines */}
                      <div className="absolute top-1/4 left-4 right-4 border-t border-white border-opacity-50"></div>
                      <div className="absolute bottom-1/4 left-4 right-4 border-t border-white border-opacity-50"></div>

                      {/* Center line */}
                      <div className="absolute top-1/4 bottom-1/4 left-1/2 border-l border-white border-opacity-50"></div>

                      {/* Tennis net (center) */}
                      <div className="absolute top-1/2 left-2 right-2 transform -translate-y-1/2">
                        <div className="relative flex items-center h-12">
                          {/* Left net post */}
                          <div className="w-3 h-12 bg-gradient-to-b from-gray-600 to-gray-800 rounded-t-sm shadow-xl border-l-2 border-gray-500"></div>
                          
                          {/* Net - positioned between the posts */}
                          <div className="flex-1 relative h-8 bg-gradient-to-b from-gray-50 to-gray-200 border-2 border-gray-700 shadow-2xl rounded-sm mx-0">
                            {/* White tape at top */}
                            <div className="absolute top-0 left-0 right-0 h-1 bg-white border-b border-gray-400 rounded-t-sm shadow-sm"></div>
                            
                            {/* Net mesh pattern */}
                            <div className="absolute inset-0 pt-1">
                              {/* Vertical mesh lines */}
                              {Array.from({ length: 12 }).map((_, i) => (
                                <div 
                                  key={`v-${i}`} 
                                  className="absolute h-full border-l border-gray-600 opacity-80" 
                                  style={{ left: `${(i + 1) * 7.69}%` }}
                                ></div>
                              ))}
                              {/* Horizontal mesh lines */}
                              {Array.from({ length: 5 }).map((_, i) => (
                                <div 
                                  key={`h-${i}`} 
                                  className="absolute w-full border-t border-gray-600 opacity-80" 
                                  style={{ top: `${(i + 1) * 16}%` }}
                                ></div>
                              ))}
                            </div>
                            
                            {/* Net sag effect in the middle */}
                            <div className="absolute top-3 left-1/2 transform -translate-x-1/2 w-10 h-1 bg-gray-400 rounded-full opacity-60 shadow-inner"></div>
                          </div>
                          
                          {/* Right net post */}
                          <div className="w-3 h-12 bg-gradient-to-b from-gray-600 to-gray-800 rounded-t-sm shadow-xl border-r-2 border-gray-500"></div>
                        </div>
                      </div>

                      {/* Player 2 area (bottom) */}
                      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 w-full max-w-[180px] flex justify-center">
                        {match.isDoubles ? (
                          <div className="flex space-x-2 justify-center">
                            {renderPlayerSlot(match, 'player2', 'Speler 2')}
                            {renderPlayerSlot(match, 'player4', 'Partner')}
                          </div>
                        ) : (
                          <div className="flex justify-center">
                            {renderPlayerSlot(match, 'player2', 'Speler 2')}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {/* Player selection modal */}
      {showPlayerSelect && selectingFor && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-md w-full p-6 max-h-[80vh] overflow-hidden transition-colors duration-300">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Selecteer speler
              </h3>
              <button
                onClick={() => setShowPlayerSelect(false)}
                className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="max-h-64 overflow-y-auto space-y-2">
              {getAvailablePlayers(selectingFor.matchId)
                .sort((a, b) => {
                  // Current user always comes first
                  if (a.id === currentUser.id) return -1;
                  if (b.id === currentUser.id) return 1;
                  // Then sort alphabetically
                  return a.name.localeCompare(b.name);
                })
                .map(player => (
                <button
                  key={player.id}
                  onClick={() => handlePlayerSelect(player)}
                  className="w-full text-left p-3 rounded-lg border border-gray-200 dark:border-gray-600 hover:bg-green-50 dark:hover:bg-green-900/20 hover:border-green-300 dark:hover:border-green-600 transition-colors"
                >
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-gray-900 dark:text-white">{player.name}</span>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs bg-gray-100 dark:bg-gray-600 px-2 py-1 rounded-full">
                        <Trophy className="w-3 h-3 inline mr-1" />
                        {player.ranking}
                      </span>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        player.type === 'vast' 
                          ? 'bg-green-100 text-green-700' 
                          : 'bg-blue-100 text-blue-700'
                      }`}>
                        {player.type === 'vast' ? 'Vast' : 'Half'}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
              {getAvailablePlayers(selectingFor.matchId).length === 0 && (
                <div className="text-center py-4 text-gray-500 dark:text-gray-400">
                  <p>Geen beschikbare spelers</p>
                  <p className="text-xs mt-1">Alle spelers spelen al in dit tijdslot</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}