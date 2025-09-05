import React, { useState } from 'react';
import { Player, Match, PlayerAvailability } from '../types';
import { TennisCourtView } from './TennisCourtView';
import { AvailabilityManager } from './AvailabilityManager';
import { Calendar, Users, Clock, Settings } from 'lucide-react';

interface PlanningOverviewProps {
  matches: Match[];
  updateMatch: (matchId: string, updates: Partial<Match>) => void;
  currentUser: Player;
  players: Player[];
  availability: PlayerAvailability[];
  onUpdateAvailability: (availability: PlayerAvailability[]) => void;
}

export function PlanningOverview({ matches, updateMatch, currentUser, players, availability, onUpdateAvailability }: PlanningOverviewProps) {
  const [selectedWeek, setSelectedWeek] = useState(1);
  const [showAvailabilityManager, setShowAvailabilityManager] = useState(false);
  
  const weekMatches = matches.filter(match => match.week === selectedWeek);
  const myMatches = matches.filter(match => 
    match.player1?.id === currentUser.id || match.player2?.id === currentUser.id
  );

  const getWeekStats = () => {
    const totalHours = myMatches.length;
    const weeksCovered = new Set(myMatches.map(m => m.week)).size;
    return { totalHours, weeksCovered };
  };

  const stats = getWeekStats();

  return (
    <div className="space-y-6">
      {/* Header with stats */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-green-100 dark:border-gray-700 p-6 transition-colors duration-300">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Welkom, {currentUser.name}!</h2>
            <p className="text-gray-600 dark:text-gray-300">Beheer je tennis reserveringen voor de komende 20 weken</p>
          </div>
          
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-4">
              <div className="bg-green-50 dark:bg-green-900/20 px-4 py-2 rounded-lg">
                <div className="flex items-center space-x-2">
                  <Clock className="w-4 h-4 text-green-600 dark:text-green-400" />
                  <div>
                    <p className="text-xs text-green-600 dark:text-green-400 font-medium">Gereserveerde uren</p>
                    <p className="text-lg font-bold text-green-700 dark:text-green-300">{stats.totalHours}</p>
                  </div>
                </div>
              </div>
              <div className="bg-blue-50 dark:bg-blue-900/20 px-4 py-2 rounded-lg">
                <div className="flex items-center space-x-2">
                  <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <div>
                    <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">Actieve weken</p>
                    <p className="text-lg font-bold text-blue-700 dark:text-blue-300">{stats.weeksCovered}</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-green-50 dark:bg-green-900/20 px-4 py-2 rounded-lg">
              <div className="flex items-center space-x-2">
                <Settings className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                <div>
                  <button
                    onClick={() => setShowAvailabilityManager(true)}
                  >
                    
                    <p className="text-m text-orange-600 dark:text-orange-400 font-bold">Beschikbaarheid Instellen</p>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Week selector */}

      {/* Matches grid */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-green-100 dark:border-gray-700 p-6 transition-colors duration-300">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6 flex items-center">
          <Users className="w-5 h-5 mr-2 text-green-600 dark:text-green-400" />
          Beschikbare terreinen - Week {selectedWeek}
        </h3>
        <TennisCourtView
          matches={matches}
          updateMatch={updateMatch}
          currentUser={currentUser}
          players={players}
          selectedWeek={selectedWeek}
          onWeekChange={setSelectedWeek}
          availability={availability}
        />
      </div>

      {/* My matches summary */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-green-100 dark:border-gray-700 p-6 transition-colors duration-300">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
          <Users className="w-5 h-5 mr-2 text-green-600 dark:text-green-400" />
          Mijn gereserveerde wedstrijden
        </h3>
        
        {myMatches.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400">Je hebt nog geen wedstrijden gereserveerd.</p>
        ) : (
          <div className="grid gap-3">
            {myMatches.map(match => (
              <div key={match.id} className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-600 rounded-lg p-4">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">
                      Week {match.week} - {match.date}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-300">
                      {match.timeSlot.startTime}-{match.timeSlot.endTime} • Terrein {match.court}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      vs {match.player1?.id === currentUser.id ? match.player2?.name || 'TBD' : match.player1?.name || 'TBD'}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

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