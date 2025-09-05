import React, { useState, useEffect } from 'react';
import { LoginScreen } from './components/LoginScreen';
import { PlanningOverview } from './components/PlanningOverview';
import { AdminPanel } from './components/AdminPanel';
import { Player, Match, TimeSlot } from './types';
import { players, generateAutoPlanning as dataGenerateAutoPlanning } from './data/playersData';
import { useMatches } from './hooks/useMatches';
import { useAvailability } from './hooks/useAvailability';
import { useDarkMode } from './hooks/useDarkMode';
import { DarkModeToggle } from './components/DarkModeToggle';
import { supabase } from './lib/supabase';
import { LogOut } from 'lucide-react';

function App() {
  const [currentUser, setCurrentUser] = useState<Player | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const { isDarkMode, toggleDarkMode } = useDarkMode();
  
  const { matches, loading, updateMatch, clearAllReservations } = useMatches();
  const { availability, loading: availabilityLoading, saveAvailability, updatePlayerAvailability } = useAvailability();

  const handleLogin = (user: Player, adminMode: boolean) => {
    setCurrentUser(user);
    setIsAdmin(adminMode);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setIsAdmin(false);
  };

  const generateAutoPlanning = () => {
    console.log('🎯 Starting auto-planning with availability data:', availability.length, 'records');
    
    // Log availability data for debugging
    availability.forEach(avail => {
      console.log(`📊 Player ${avail.playerId} - Week ${avail.week}:`, avail.timeSlots);
    });
    
    const newMatches = dataGenerateAutoPlanning(availability);
    
    // Update matches in batches for better performance
    const reservedMatches = newMatches.filter(match => match.isReserved);
    
    console.log('🎾 Generated', reservedMatches.length, 'reserved matches from auto-planning');
    
    reservedMatches.forEach((match, index) => {
      // Add small delay between updates to prevent overwhelming the database
      setTimeout(() => {
        updateMatch(match.id, {
          player1: match.player1,
          player2: match.player2,
          player3: match.player3,
          player4: match.player4,
          isDoubles: match.isDoubles,
          isReserved: match.isReserved,
          reservedBy: match.reservedBy
        });
      }, index * 50); // 50ms delay between each update
    });
  };

  const handleClearAllReservations = async () => {
    if (window.confirm('Weet je zeker dat je alle reservaties wilt verwijderen? Deze actie kan niet ongedaan worden gemaakt.')) {
      await clearAllReservations();
    }
  };


  const handleUpdateAvailability = async (newAvailability: any[]) => {
    const success = await saveAvailability(newAvailability);
    if (!success) {
      alert('Er is een fout opgetreden bij het opslaan van de beschikbaarheid. Probeer het opnieuw.');
    }
  };

  if (!currentUser) {
    return <LoginScreen onLogin={handleLogin} players={players} />;
  }

  if (loading || availabilityLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center transition-colors duration-300">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300">
            {loading && availabilityLoading ? 'Laden van gegevens...' : 
             loading ? 'Laden van wedstrijden...' : 
             'Laden van beschikbaarheid...'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 dark:from-gray-900 dark:to-gray-800 transition-colors duration-300">
      <nav className="bg-white dark:bg-gray-800 shadow-lg border-b border-green-100 dark:border-gray-700 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <h1 className="text-xl font-bold text-green-800 dark:text-green-400">🎾 Zondagavondtennis</h1>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <DarkModeToggle isDarkMode={isDarkMode} onToggle={toggleDarkMode} />
              <button
                onClick={handleLogout}
                className="bg-red-600 hover:bg-red-700 text-white p-2 rounded-lg transition-colors flex items-center"
                title="Uitloggen"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        {isAdmin ? (
          <AdminPanel 
            matches={matches} 
            updateMatch={updateMatch} 
            players={players}
            currentUser={currentUser}
            generateAutoPlanning={generateAutoPlanning}
            clearAllReservations={handleClearAllReservations}
            availability={availability}
            onUpdateAvailability={handleUpdateAvailability}
          />
        ) : (
          <PlanningOverview 
            matches={matches} 
            updateMatch={updateMatch} 
            currentUser={currentUser}
            players={players}
            availability={availability}
            onUpdateAvailability={handleUpdateAvailability}
          />
        )}
      </main>
    </div>
  );
}

export default App;