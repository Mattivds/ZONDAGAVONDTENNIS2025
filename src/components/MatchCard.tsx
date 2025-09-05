import React, { useState } from 'react';
import { Player, Match } from '../types';
import { Clock, MapPin, Users, X, Plus, Check } from 'lucide-react';

interface MatchCardProps {
  match: Match;
  onUpdate: (matchId: string, updates: Partial<Match>) => void;
  currentUser: Player;
  players: Player[];
  isAdmin?: boolean;
}

export function MatchCard({ match, onUpdate, currentUser, players, isAdmin = false }: MatchCardProps) {
  const [showPlayerSelect, setShowPlayerSelect] = useState(false);
  const [selectingFor, setSelectingFor] = useState<'player1' | 'player2' | null>(null);
  
  const canEdit = isAdmin || !match.isReserved || match.reservedBy === currentUser.id;
  const isMyMatch = match.player1?.id === currentUser.id || match.player2?.id === currentUser.id;

  const handleReserve = () => {
    if (!match.isReserved) {
      onUpdate(match.id, {
        isReserved: true,
        reservedBy: currentUser.id,
        player1: currentUser
      });
    }
  };

  const handleUnreserve = () => {
    if (canEdit) {
      onUpdate(match.id, {
        isReserved: false,
        reservedBy: undefined,
        player1: undefined,
        player2: undefined
      });
    }
  };

  const handleSelectPlayer = (player: Player) => {
    if (selectingFor) {
      onUpdate(match.id, {
        [selectingFor]: player,
        isReserved: true,
        reservedBy: match.reservedBy || currentUser.id
      });
    }
    setShowPlayerSelect(false);
    setSelectingFor(null);
  };

  const openPlayerSelect = (position: 'player1' | 'player2') => {
    if (!canEdit) return;
    setSelectingFor(position);
    setShowPlayerSelect(true);
  };

  const removePlayer = (position: 'player1' | 'player2') => {
    if (!canEdit) return;
    onUpdate(match.id, {
      [position]: undefined
    });
  };

  return (
    <div className={`border-2 rounded-xl p-4 transition-all duration-300 ${
      match.isReserved 
        ? isMyMatch 
          ? 'border-green-300 bg-green-50 dark:bg-green-900/20 dark:border-green-600' 
          : 'border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700'
        : 'border-dashed border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 hover:border-green-300 dark:hover:border-green-600 hover:bg-green-25 dark:hover:bg-green-900/10'
    }`}>
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        {/* Match info */}
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2 text-gray-600 dark:text-gray-300">
            <Clock className="w-4 h-4" />
            <span className="font-medium">
              {match.timeSlot.startTime}-{match.timeSlot.endTime}
            </span>
          </div>
          <div className="flex items-center space-x-2 text-gray-600 dark:text-gray-300">
            <MapPin className="w-4 h-4" />
            <span>Terrein {match.court}</span>
          </div>
          {match.isReserved && match.reservedBy && (
            <div className="text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-2 py-1 rounded-full">
              Gereserveerd door {players.find(p => p.id === match.reservedBy)?.name}
            </div>
          )}
        </div>

        {/* Players */}
        <div className="flex items-center space-x-4">
          {match.isReserved ? (
            <div className="flex items-center space-x-6">
              {/* Player 1 */}
              <div className="flex items-center space-x-2">
                {match.player1 ? (
                  <div className="flex items-center space-x-2 bg-white dark:bg-gray-700 px-3 py-2 rounded-lg border border-green-200 dark:border-green-600 transition-colors duration-300">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{match.player1.name}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Ranking {match.player1.ranking}</p>
                    </div>
                    {canEdit && (
                      <button
                        onClick={() => removePlayer('player1')}
                        className="text-red-500 hover:text-red-700 dark:hover:text-red-400 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ) : (
                  canEdit && (
                    <button
                      onClick={() => openPlayerSelect('player1')}
                      className="border-2 border-dashed border-gray-300 dark:border-gray-600 hover:border-green-400 dark:hover:border-green-500 px-4 py-2 rounded-lg text-gray-500 dark:text-gray-400 hover:text-green-600 dark:hover:text-green-400 flex items-center space-x-2 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Speler 1</span>
                    </button>
                  )
                )}
              </div>

              <div className="text-gray-400 dark:text-gray-500 font-bold">VS</div>

              {/* Player 2 */}
              <div className="flex items-center space-x-2">
                {match.player2 ? (
                  <div className="flex items-center space-x-2 bg-white dark:bg-gray-700 px-3 py-2 rounded-lg border border-green-200 dark:border-green-600 transition-colors duration-300">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{match.player2.name}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Ranking {match.player2.ranking}</p>
                    </div>
                    {canEdit && (
                      <button
                        onClick={() => removePlayer('player2')}
                        className="text-red-500 hover:text-red-700 dark:hover:text-red-400 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ) : (
                  canEdit && (
                    <button
                      onClick={() => openPlayerSelect('player2')}
                      className="border-2 border-dashed border-gray-300 dark:border-gray-600 hover:border-green-400 dark:hover:border-green-500 px-4 py-2 rounded-lg text-gray-500 dark:text-gray-400 hover:text-green-600 dark:hover:text-green-400 flex items-center space-x-2 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Speler 2</span>
                    </button>
                  )
                )}
              </div>
            </div>
          ) : (
            <button
              onClick={handleReserve}
              className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg font-medium transition-colors flex items-center space-x-2"
            >
              <Plus className="w-4 h-4" />
              <span>Reserveren</span>
            </button>
          )}

          {/* Action buttons */}
          {match.isReserved && canEdit && (
            <button
              onClick={handleUnreserve}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
            >
              Annuleren
            </button>
          )}
        </div>
      </div>

      {/* Player selection modal */}
      {showPlayerSelect && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-md w-full p-6 transition-colors duration-300">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Selecteer {selectingFor === 'player1' ? 'Speler 1' : 'Speler 2'}
            </h3>
            
            <div className="max-h-64 overflow-y-auto space-y-2">
              {players
                .filter(player => 
                  // Don't show player if already selected for this match
                  player.id !== match.player1?.id && player.id !== match.player2?.id
                )
                .sort((a, b) => a.name.localeCompare(b.name))
                .map(player => (
                <button
                  key={player.id}
                  onClick={() => handleSelectPlayer(player)}
                  className="w-full text-left p-3 rounded-lg border border-gray-200 dark:border-gray-600 hover:bg-green-50 dark:hover:bg-green-900/20 hover:border-green-300 dark:hover:border-green-600 transition-colors"
                >
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-gray-900 dark:text-white">{player.name}</span>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs bg-gray-100 dark:bg-gray-600 px-2 py-1 rounded-full">
                        Ranking {player.ranking}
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
            </div>
            
            <div className="flex space-x-3 mt-6">
              <button
                onClick={() => setShowPlayerSelect(false)}
                className="flex-1 bg-gray-100 dark:bg-gray-600 hover:bg-gray-200 dark:hover:bg-gray-500 text-gray-700 dark:text-gray-200 py-2 px-4 rounded-lg font-medium transition-colors"
              >
                Annuleren
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}