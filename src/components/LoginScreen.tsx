import React, { useState } from 'react';
import { Player } from '../types';
import { useDarkMode } from '../hooks/useDarkMode';
import { DarkModeToggle } from './DarkModeToggle';
import { Users, Lock } from 'lucide-react';

interface LoginScreenProps {
  onLogin: (player: Player, isAdmin: boolean) => void;
  players: Player[];
}

export function LoginScreen({ onLogin, players }: LoginScreenProps) {
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { isDarkMode, toggleDarkMode } = useDarkMode();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedPlayer) {
      setError('Selecteer een speler');
      return;
    }

    const isAdmin = selectedPlayer.name === 'Mattias';
    const correctPassword = isAdmin ? 'ZAT2025*' : 'Speler123';

    if (password !== correctPassword) {
      setError('Ongeldig wachtwoord');
      return;
    }

    onLogin(selectedPlayer, isAdmin);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center p-4 transition-colors duration-300">
      {/* Dark mode toggle - positioned absolutely */}
      <div className="absolute top-6 right-6">
        <DarkModeToggle isDarkMode={isDarkMode} onToggle={toggleDarkMode} />
      </div>
      
      <div className="max-w-md w-full">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 border border-green-100 dark:border-gray-700 transition-colors duration-300">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
              <span className="text-3xl">🎾</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Zondagavondtennis 2025</h1>
            <p className="text-gray-600 dark:text-gray-300">KTC Standaard Wetteren</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                <Users className="inline w-4 h-4 mr-2" />
                Selecteer je naam
              </label>
              <div className="grid grid-cols-1 gap-2 max-h-64 overflow-y-auto">
                {selectedPlayer ? (
                  <div className="space-y-3">
                    <div className="p-3 bg-green-50 dark:bg-green-900/20 border border-green-300 dark:border-green-600 rounded-lg ring-2 ring-green-200 dark:ring-green-600">
                      <div className="flex justify-between items-center">
                        <span className="font-medium text-gray-900 dark:text-white">{selectedPlayer.name}</span>
                        <span className="text-sm text-green-600 dark:text-green-400 font-medium">Geselecteerd</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedPlayer(null)}
                      className="w-full p-2 text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-600 transition-colors"
                    >
                      Andere naam kiezen
                    </button>
                  </div>
                ) : (
                  players.map(player => (
                    <button
                      key={player.id}
                      type="button"
                      onClick={() => setSelectedPlayer(player)}
                      className="p-3 text-left rounded-lg border transition-all bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 hover:bg-green-25 dark:hover:bg-green-900/20 hover:border-green-200 dark:hover:border-green-600"
                    >
                      <div className="flex justify-between items-center">
                        <span className="font-medium text-gray-900 dark:text-white">{player.name}</span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                <Lock className="inline w-4 h-4 mr-2" />
                Wachtwoord
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder={selectedPlayer?.name === 'Mattias' ? 'Admin wachtwoord' : 'Speler wachtwoord'}
              />
              {selectedPlayer?.name === 'Mattias' && (
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Admin wachtwoord vereist
                </p>
              )}
            </div>

            {error && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-600 rounded-lg p-3">
                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={!selectedPlayer || !password}
              className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-300 dark:disabled:bg-gray-600 text-white py-3 px-4 rounded-lg font-medium transition-colors focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
            >
              Inloggen
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-gray-200">
            <div className="text-center">
              
              <p className="text-sm font-medium text-gray-900 dark:text-gray-300">© 2025 Mattias Van der Stuyft. Alle rechten voorbehouden.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginScreen;