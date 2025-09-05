import React, { useState } from 'react';
import { Player, PlayerAvailability } from '../types';
import { Calendar, Clock, Check, X, Save, ChevronLeft, ChevronRight } from 'lucide-react';

interface AvailabilityManagerProps {
  currentUser: Player;
  availability: PlayerAvailability[];
  onUpdateAvailability: (availability: PlayerAvailability[]) => void;
  onClose: () => void;
}

export function AvailabilityManager({ currentUser, availability, onUpdateAvailability, onClose }: AvailabilityManagerProps) {
  const [selectedWeek, setSelectedWeek] = useState(1);
  const [localAvailability, setLocalAvailability] = useState<PlayerAvailability[]>(availability);
  
  const timeSlots = [
    { key: '17:30' as const, label: '17:30-18:30' },
    { key: '18:30' as const, label: '18:30-19:30' },
    { key: '19:30' as const, label: '19:30-20:30' },
    { key: '20:30' as const, label: '20:30-21:30' }
  ];

  const getWeekAvailability = (week: number): PlayerAvailability => {
    const existing = localAvailability.find(a => a.playerId === currentUser.name && a.week === week);
    if (existing) return existing;
    
    // Default: all slots available
    return {
      playerId: currentUser.name, // Use player name as playerId to match database structure
      week,
      timeSlots: {
        '17:30': true,
        '18:30': true,
        '19:30': true,
        '20:30': true
      }
    };
  };

  const updateWeekAvailability = (week: number, timeSlot: keyof PlayerAvailability['timeSlots'], available: boolean) => {
    const weekAvailability = getWeekAvailability(week);
    const updatedAvailability = {
      ...weekAvailability,
      timeSlots: {
        ...weekAvailability.timeSlots,
        [timeSlot]: available
      }
    };

    setLocalAvailability(prev => {
      const filtered = prev.filter(a => !(a.playerId === currentUser.name && a.week === week));
      return [...filtered, updatedAvailability];
    });
  };

  const handleSave = () => {
    // Only save the current user's availability changes
    const currentUserAvailability = localAvailability.filter(a => a.playerId === currentUser.name);
    
    // Save and wait for completion
    const saveAndClose = async () => {
      const success = await onUpdateAvailability(currentUserAvailability);
      if (success !== false) { // success is true or undefined (void)
        onClose();
      }
      // If success is false, the error is already handled in App.tsx
    };
    
    saveAndClose();
  };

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

  const weekAvailability = getWeekAvailability(selectedWeek);
  const availableSlots = Object.values(weekAvailability.timeSlots).filter(Boolean).length;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-xl max-w-2xl w-full max-h-[95vh] sm:max-h-[90vh] overflow-hidden flex flex-col transition-colors duration-300">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 dark:from-blue-700 dark:to-blue-800 text-white p-3 sm:p-4 transition-colors duration-300">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg sm:text-xl font-bold flex items-center">
                <Calendar className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
                Beschikbaarheid Instellen
              </h2>
              <p className="text-blue-100 text-sm">{currentUser.name}</p>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:text-blue-200 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Week selector */}
        <div className="bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600 p-2 sm:p-3 flex-shrink-0 transition-colors duration-300">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSelectedWeek(Math.max(1, selectedWeek - 1))}
              disabled={selectedWeek === 1}
              className="flex items-center space-x-1 bg-white dark:bg-gray-600 hover:bg-gray-100 dark:hover:bg-gray-500 disabled:opacity-50 disabled:cursor-not-allowed px-2 sm:px-3 py-1 sm:py-2 rounded-lg border border-gray-300 dark:border-gray-500 transition-colors text-xs sm:text-sm text-gray-900 dark:text-white"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Vorige</span>
            </button>
            
            <div className="text-center">
              <h3 className="text-sm sm:text-base font-semibold text-gray-900 dark:text-white">Week {selectedWeek}</h3>
              <p className="text-xs text-gray-600 dark:text-gray-300">{getDateForWeek(selectedWeek)}</p>
            </div>
            
            <button
              onClick={() => setSelectedWeek(Math.min(20, selectedWeek + 1))}
              onClick={() => setSelectedWeek(Math.min(23, selectedWeek + 1))}
              disabled={selectedWeek === 20}
              className="flex items-center space-x-1 bg-white dark:bg-gray-600 hover:bg-gray-100 dark:hover:bg-gray-500 disabled:opacity-50 disabled:cursor-not-allowed px-2 sm:px-3 py-1 sm:py-2 rounded-lg border border-gray-300 dark:border-gray-500 transition-colors text-xs sm:text-sm text-gray-900 dark:text-white"
            >
              <span className="hidden sm:inline">Volgende</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Time slots */}
        <div className="p-3 sm:p-4 flex-1 overflow-y-auto">
          <div className="space-y-3">
            {timeSlots.map(({ key, label }) => {
              const isAvailable = weekAvailability.timeSlots[key];
              
              return (
                <div key={key} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg space-y-2 sm:space-y-0 transition-colors duration-300">
                  <div className="flex items-center space-x-3">
                    <Clock className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                    <span className="font-medium text-gray-900 dark:text-white">{label}</span>
                  </div>
                  
                  <div className="flex items-center justify-between sm:justify-end space-x-3">
                    <span className={`text-sm font-medium ${
                      isAvailable ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                    }`}>
                      {isAvailable ? 'Beschikbaar' : 'Niet beschikbaar'}
                    </span>
                    
                    <div className="flex bg-white dark:bg-gray-600 rounded-lg border border-gray-300 dark:border-gray-500 overflow-hidden">
                      <button
                        onClick={() => updateWeekAvailability(selectedWeek, key, true)}
                        className={`flex items-center justify-center w-12 h-9 sm:h-10 transition-colors ${
                          isAvailable 
                            ? 'bg-green-600 text-white' 
                            : 'text-gray-600 dark:text-gray-300 hover:bg-green-50 dark:hover:bg-green-900/20'
                        }`}
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => updateWeekAvailability(selectedWeek, key, false)}
                        className={`flex items-center justify-center w-12 h-9 sm:h-10 transition-colors ${
                          !isAvailable 
                            ? 'bg-red-600 text-white' 
                            : 'text-gray-600 dark:text-gray-300 hover:bg-red-50 dark:hover:bg-red-900/20'
                        }`}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 dark:bg-gray-700 border-t border-gray-200 dark:border-gray-600 p-3 sm:p-4 flex-shrink-0 transition-colors duration-300">
          <div className="flex items-center justify-between">
            <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3 w-full lg:w-auto">
              <button
                onClick={onClose}
                className="w-full sm:flex-none px-4 py-2 sm:py-3 bg-gray-200 dark:bg-gray-600 hover:bg-gray-300 dark:hover:bg-gray-500 text-gray-700 dark:text-gray-200 rounded-lg font-medium transition-colors text-sm order-2 sm:order-1"
              >
                Annuleren
              </button>
              <button
                onClick={handleSave}
                className="w-full sm:flex-none px-4 py-2 sm:py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center space-x-2 text-sm order-1 sm:order-2"
              >
                <Save className="w-4 h-4" />
                <span>Opslaan</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}