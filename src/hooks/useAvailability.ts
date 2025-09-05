import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { PlayerAvailability } from '../types'

export function useAvailability() {
  const [availability, setAvailability] = useState<PlayerAvailability[]>([])
  const [loading, setLoading] = useState(true)

  // Convert database format to our PlayerAvailability format
  const convertDbToAvailability = useCallback((dbAvailability: any): PlayerAvailability => {
    return {
      playerId: dbAvailability.player_name, // We use player name as playerId to match with players data
      week: dbAvailability.week,
      timeSlots: {
        '17:30': dbAvailability.time_slot_17_30,
        '18:30': dbAvailability.time_slot_18_30,
        '19:30': dbAvailability.time_slot_19_30,
        '20:30': dbAvailability.time_slot_20_30
      }
    }
  }, [])

  // Convert our PlayerAvailability format to database format
  const convertAvailabilityToDb = useCallback((availability: PlayerAvailability) => {
    return {
      player_name: availability.playerId, // playerId contains the player name
      week: availability.week,
      time_slot_17_30: availability.timeSlots['17:30'],
      time_slot_18_30: availability.timeSlots['18:30'],
      time_slot_19_30: availability.timeSlots['19:30'],
      time_slot_20_30: availability.timeSlots['20:30']
    }
  }, [])

  // Load availability from database
  const loadAvailability = useCallback(async () => {
    try {
      console.log('🔄 Loading availability from database...')
      
      // Test database connection first
      const { data: testData, error: testError } = await supabase
        .from('player_availability')
        .select('count')
        .limit(1)
      
      if (testError) {
        console.error('❌ Database connection test failed:', testError)
        throw new Error(`Database connection failed: ${testError.message}`)
      }
      
      console.log('✅ Database connection test successful')
      
      const { data: dbAvailability, error } = await supabase
        .from('player_availability')
        .select('*')
        .order('player_name', { ascending: true })
        .order('week', { ascending: true })

      if (error) {
        console.error('❌ Error loading availability:', error.message, error.details, error.hint)
        throw new Error(`Failed to load availability: ${error.message}`)
        return
      }

      console.log('📊 Loaded availability from database:', dbAvailability?.length || 0)

      if (dbAvailability && dbAvailability.length > 0) {
        const convertedAvailability = dbAvailability.map(convertDbToAvailability)
        setAvailability(convertedAvailability)
      } else {
        setAvailability([])
      }
    } catch (error) {
      console.error('❌ Critical error loading availability:', error)
      
      // Check if it's a network error
      if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
        console.error('🌐 Network error detected - check internet connection or Supabase URL')
      }
      
      // Check if it's a CORS error
      if (error instanceof TypeError && error.message.includes('CORS')) {
        console.error('🚫 CORS error detected - check Supabase CORS settings')
      }
      
      setAvailability([])
    } finally {
      setLoading(false)
    }
  }, [convertDbToAvailability])

  // Save availability to database
  const saveAvailability = useCallback(async (updatedAvailability: PlayerAvailability[]) => {
    try {
      console.log('💾 Saving availability to database...', updatedAvailability.length, 'records')

      // Update local state by merging with existing data (optimistic update)
      setAvailability(prev => {
        // Remove old records for the players/weeks being updated
        const filtered = prev.filter(existing => 
          !updatedAvailability.some(updated => 
            updated.playerId === existing.playerId && updated.week === existing.week
          )
        );
        // Add the updated records
        return [...filtered, ...updatedAvailability];
      });

      // Prepare database records
      const dbRecords = updatedAvailability.map(convertAvailabilityToDb)

      // Use upsert to insert or update records without deleting others
      if (dbRecords.length > 0) {
        const { error } = await supabase
          .from('player_availability')
          .upsert(dbRecords, {
            onConflict: 'player_name,week'
          })

        if (error) {
          console.error('❌ Error saving availability:', error)
          // Reload from database to get correct state
          await loadAvailability()
          return false
        }
      }

      console.log('✅ Availability saved to database successfully')
      return true
    } catch (error) {
      console.error('❌ Error saving availability:', error)
      // Reload from database to get correct state
      await loadAvailability()
      return false
    }
  }, [convertAvailabilityToDb, loadAvailability])

  // Update availability for a specific player and week
  const updatePlayerAvailability = useCallback(async (playerName: string, week: number, timeSlots: PlayerAvailability['timeSlots']) => {
    try {
      console.log('🔄 Updating availability for', playerName, 'week', week)

      const newAvailabilityRecord: PlayerAvailability = {
        playerId: playerName,
        week,
        timeSlots
      }

      // Update local state optimistically
      setAvailability(prev => {
        const filtered = prev.filter(a => !(a.playerId === playerName && a.week === week))
        return [...filtered, newAvailabilityRecord]
      })

      // Save to database
      const dbRecord = convertAvailabilityToDb(newAvailabilityRecord)

      // Use upsert (insert or update)
      const { error } = await supabase
        .from('player_availability')
        .upsert([dbRecord], {
          onConflict: 'player_name,week'
        })

      if (error) {
        console.error('❌ Error updating availability:', error)
        // Reload from database to get correct state
        await loadAvailability()
        return false
      }

      console.log('✅ Availability updated successfully')
      return true
    } catch (error) {
      console.error('❌ Error updating availability:', error)
      // Reload from database to get correct state
      await loadAvailability()
      return false
    }
  }, [convertAvailabilityToDb, loadAvailability])

  // Get availability for a specific player
  const getPlayerAvailability = useCallback((playerName: string): PlayerAvailability[] => {
    return availability.filter(a => a.playerId === playerName)
  }, [availability])

  // Get availability for a specific week
  const getWeekAvailability = useCallback((week: number): PlayerAvailability[] => {
    return availability.filter(a => a.week === week)
  }, [availability])

  // Initialize
  useEffect(() => {
    console.log('🚀 Setting up availability hook...')
    
    loadAvailability()
  }, [loadAvailability])

  return {
    availability,
    loading,
    saveAvailability,
    updatePlayerAvailability,
    getPlayerAvailability,
    getWeekAvailability,
    reloadAvailability: loadAvailability
  }
}