import React, { useState } from 'react';
import { Player, Match, PlayerAvailability } from '../types';
import { TennisCourtView } from './TennisCourtView';
import { AvailabilityManager } from './AvailabilityManager';
import { Calendar, Users, Settings, Zap, Trophy } from 'lucide-react';

interface AdminPanelProps {
  matches: Match[];
  updateMatch: (matchId: string, updates: Partial<Match>) => void;
  players: Player[];
  currentUser: Player;
  generateAutoPlanning: () => void;
  clearAllReservations: () => void;
  availability: PlayerAvailability[];
  onUpdateAvailability: (availability: PlayerAvailability[]) => void;
}

export function AdminPanel({ matches, updateMatch, players, currentUser, generateAutoPlanning, clearAllReservations, availability, onUpdateAvailability }: AdminPanelProps) {
  const [selectedWeek, setSelectedWeek] = useState(1);
  const [showAvailabilityManager, setShowAvailabilityManager] = useState(false);
  
  const weekMatches = matches.filter(match => match.week === selectedWeek);
  
  const getPlayerStats = () => {
    const stats = players.map(player => {
      const playerMatches = matches.filter(match => 
        match.player1?.id === player.id || match.player2?.id === player.id
      );
      
      const totalHours = playerMatches.length;
      const requiredHours = player.type === 'vast' ? 20 : 10;
      
      return {
        player,
        totalHours,
        requiredHours,
        percentage: (totalHours / requiredHours) * 100
      };
    });
    
    return stats.sort((a, b) => a.percentage - b.percentage);
  };

  const playerStats = getPlayerStats();
  const totalReservedSlots = matches.filter(match => match.isReserved).length;
  const totalSlots = matches.length;

  return (
    <div className="space-y-6">
      {/* Admin header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 dark:from-blue-700 dark:to-blue-800 rounded-xl text-white p-6 transition-colors duration-300">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold flex items-center">
              <Settings className="w-6 h-6 mr-3" />
              Admin Dashboard
            </h2>
            <p className="text-blue-100 mt-1">Beheer alle wedstrijden en planning</p>
          </div>
          
          <div className="flex flex-col gap-3">
            <button
              onClick={generateAutoPlanning}
              className="bg-white dark:bg-gray-200 text-blue-600 dark:text-blue-700 hover:bg-blue-50 dark:hover:bg-gray-100 px-6 py-3 rounded-lg font-medium transition-colors flex items-center space-x-2 w-fit"
            >
              <Zap className="w-4 h-4" />
              <span>Plan Alle Wedstrijden</span>
            </button>
            
            <button
              onClick={clearAllReservations}
              className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center space-x-2 w-fit"
            >
              <span>Wis Alle Reservaties</span>
            </button>
          </div>
        </div>
      </div>

      {/* Stats overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 transition-colors duration-300">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Gereserveerde slots</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{totalReservedSlots}</p>
            </div>
            <div className="text-2xl text-green-600">📊</div>
          </div>
          <div className="mt-2">
            <div className="bg-gray-200 dark:bg-gray-600 rounded-full h-2">
              <div 
                className="bg-green-500 h-2 rounded-full transition-all"
                style={{ width: `${(totalReservedSlots / totalSlots) * 100}%` }}
              />
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {totalReservedSlots} van {totalSlots} slots
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 transition-colors duration-300">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Vaste spelers</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {players.filter(p => p.type === 'vast').length}
              </p>
            </div>
            <div className="text-2xl text-blue-600">👥</div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 transition-colors duration-300">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Halve spelers</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {players.filter(p => p.type === 'half').length}
              </p>
            </div>
            <div className="text-2xl text-orange-600">👤</div>
          </div>
        </div>
      </div>

      {/* Availability button for admin */}
      <div className="flex justify-center">
        <button
          onClick={() => setShowAvailabilityManager(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center space-x-2 shadow-lg"
        >
          <Settings className="w-5 h-5" />
          <span>Beschikbaarheid Instellen</span>
        </button>
      </div>

      {/* Player statistics */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 transition-colors duration-300">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
          <Users className="w-5 h-5 mr-2 text-blue-600 dark:text-blue-400" />
          Speler Statistieken
        </h3>
        
        <div className="grid gap-3">
          {playerStats.map(({ player, totalHours, requiredHours, percentage }) => (
            <div key={player.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg transition-colors duration-300">
              <div className="flex items-center space-x-3">
                <div className="font-medium text-gray-900 dark:text-white">{player.name}</div>
                <div className="text-xs bg-gray-200 dark:bg-gray-600 px-2 py-1 rounded-full">
                  <Trophy className="w-3 h-3 inline mr-1" />
                  {player.ranking}
                </div>
                <div className={`text-xs px-2 py-1 rounded-full ${
                  player.type === 'vast' 
                    ? 'bg-green-100 text-green-700' 
                    : 'bg-blue-100 text-blue-700'
                }`}>
                  {player.type === 'vast' ? 'Vast' : 'Half'}
                </div>
              </div>
              
              <div className="flex items-center space-x-4">
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {totalHours} / {requiredHours} uur
                  </p>
                  <div className="w-24 bg-gray-200 dark:bg-gray-600 rounded-full h-2 mt-1">
                    <div 
                      className={`h-2 rounded-full transition-all ${
                        percentage >= 100 ? 'bg-green-500' : percentage >= 75 ? 'bg-yellow-500' : 'bg-red-500'
                      }`}
                      style={{ width: `${Math.min(percentage, 100)}%` }}
                    />
                  </div>
                </div>
                <div className={`text-xs font-medium ${
                  percentage >= 100 ? 'text-green-600 dark:text-green-400' : percentage >= 75 ? 'text-yellow-600 dark:text-yellow-400' : 'text-red-600 dark:text-red-400'
                }`}>
                  {Math.round(percentage)}%
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Week selector */}

      {/* Matches */}
      <TennisCourtView
        matches={matches}
        updateMatch={updateMatch}
        currentUser={currentUser}
        players={players}
        selectedWeek={selectedWeek}
        onWeekChange={setSelectedWeek}
        availability={availability}
      />

      {/* Availability Manager Modal */}
      {showAvailabilityManager && (
        <AvailabilityManager
          currentUser={currentUser}
          availability={availability}
          onUpdateAvailability={onUpdateAvailability}
          onClose={() => setShowAvailabilityManager(false)}
        />
      )}
    </div>
  );
}