import { useState, useEffect, useCallback, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { Match, Player } from '../types'
import { generateInitialMatches } from '../data/playersData'
import { players } from '../data/playersData'

export function useMatches() {
  const [matches, setMatches] = useState<Match[]>([])
  const [loading, setLoading] = useState(true)
  const subscriptionRef = useRef<any>(null)
  const isInitializedRef = useRef(false)

  // Convert database format to our Match format
  const convertDbToMatch = useCallback((dbMatch: any, baseMatches: Match[]): Match | null => {
    const baseMatch = baseMatches.find(m => 
      m.week === dbMatch.week && 
      m.timeSlot.startTime === dbMatch.time_slot && 
      m.court === dbMatch.court_number
    )
    
    if (!baseMatch) {
      console.warn('⚠️ No base match found for:', dbMatch)
      return null
    }

    const player1 = dbMatch.player1_name ? players.find(p => p.name === dbMatch.player1_name) : undefined
    const player2 = dbMatch.player2_name ? players.find(p => p.name === dbMatch.player2_name) : undefined
    const player3 = dbMatch.player3_name ? players.find(p => p.name === dbMatch.player3_name) : undefined
    const player4 = dbMatch.player4_name ? players.find(p => p.name === dbMatch.player4_name) : undefined

    return {
      ...baseMatch,
      player1,
      player2,
      player3,
      player4,
      isDoubles: dbMatch.is_doubles || false,
      isReserved: !!(player1 || player2 || player3 || player4),
      reservedBy: dbMatch.reserved_by_name ? players.find(p => p.name === dbMatch.reserved_by_name)?.id : undefined
    }
  }, [])

  // Convert our Match format to database format
  const convertMatchToDb = useCallback((match: Match) => {
    return {
      week: match.week,
      time_slot: match.timeSlot.startTime,
      court_number: match.court,
      player1_name: match.player1?.name || null,
      player2_name: match.player2?.name || null,
      player3_name: match.player3?.name || null,
      player4_name: match.player4?.name || null,
      is_doubles: match.isDoubles,
      reserved_by_name: match.reservedBy ? players.find(p => p.id === match.reservedBy)?.name : null
    }
  }, [])

  // Handle real-time updates
  const handleRealtimeUpdate = useCallback((payload: any) => {
    console.log('🔔 Real-time update received:', payload.eventType, payload)
    
    // Don't process updates during initial load
    if (!isInitializedRef.current) {
      console.log('⏳ Skipping real-time update during initialization')
      return
    }
    
    setMatches(currentMatches => {
      console.log('🔄 Processing real-time update with current matches:', currentMatches.length)
      const baseMatches = generateInitialMatches()
      
      if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
        const dbMatch = payload.new
        console.log('📝 Processing INSERT/UPDATE for:', `Week ${dbMatch.week}, ${dbMatch.time_slot}, Court ${dbMatch.court_number}`)
        
        const updatedMatch = convertDbToMatch(dbMatch, baseMatches)
        if (updatedMatch) {
          console.log('✅ Converting to match:', updatedMatch.id)
          
          const newMatches = currentMatches.map(match => 
            match.id === updatedMatch.id ? updatedMatch : match
          )
          
          console.log('🔄 State updated with real-time change')
          return newMatches
        } else {
          console.warn('⚠️ Could not convert database match to app match')
        }
      } else if (payload.eventType === 'DELETE') {
        const dbMatch = payload.old
        console.log('🗑️ Processing DELETE for:', `Week ${dbMatch.week}, ${dbMatch.time_slot}, Court ${dbMatch.court_number}`)
        
        const baseMatch = baseMatches.find(m => 
          m.week === dbMatch.week && 
          m.timeSlot.startTime === dbMatch.time_slot && 
          m.court === dbMatch.court_number
        )
        
        if (baseMatch) {
          console.log('✅ Resetting match:', baseMatch.id)
          
          const newMatches = currentMatches.map(match => 
            match.id === baseMatch.id ? baseMatch : match
          )
          
          console.log('🔄 State updated with real-time deletion')
          return newMatches
        }
      }
      
      console.log('⚠️ No changes made to state')
      return currentMatches
    })
  }, [convertDbToMatch])

  // Load matches from Supabase
  const loadMatches = useCallback(async () => {
    try {
      console.log('🔄 Loading matches from database...')
      const baseMatches = generateInitialMatches()
      
      const { data: existingMatches, error } = await supabase
        .from('match_assignments')
        .select('*')
        .order('week', { ascending: true })
        .order('time_slot', { ascending: true })
        .order('court_number', { ascending: true })
      
      if (error) {
        console.error('❌ Error loading matches:', error)
        setMatches(baseMatches)
        return
      }

      console.log('📊 Loaded matches from database:', existingMatches?.length || 0)

      if (existingMatches && existingMatches.length > 0) {
        const convertedMatches = baseMatches.map(baseMatch => {
          const dbMatch = existingMatches.find(db => 
            db.week === baseMatch.week && 
            db.time_slot === baseMatch.timeSlot.startTime && 
            db.court_number === baseMatch.court
          )
          
          if (dbMatch) {
            const converted = convertDbToMatch(dbMatch, baseMatches)
            return converted || baseMatch
          }
          return baseMatch
        })
        
        console.log('✅ Converted matches successfully')
        setMatches(convertedMatches)
      } else {
        console.log('📝 No existing matches, using base matches')
        setMatches(baseMatches)
      }
      
      // Mark as initialized after first load
      isInitializedRef.current = true
      console.log('✅ Initialization complete, real-time updates now active')
    } catch (error) {
      console.error('❌ Error loading matches:', error)
      setMatches(generateInitialMatches())
      isInitializedRef.current = true
    }
  }, [convertDbToMatch])

  // Update match with optimistic updates and database sync
  const updateMatch = useCallback(async (matchId: string, updates: Partial<Match>) => {
    console.log('🔄 Updating match:', matchId, updates)
    
    // Find current match
    const currentMatch = matches.find(m => m.id === matchId)
    if (!currentMatch) {
      console.error('❌ Match not found:', matchId)
      return
    }

    const updatedMatch = { ...currentMatch, ...updates }
    
    // Optimistic update - update UI immediately
    setMatches(prev => {
      const newMatches = prev.map(match => 
        match.id === matchId ? updatedMatch : match
      )
      console.log('✅ Optimistic update applied')
      return newMatches
    })

    // Prepare database record
    const dbMatch = convertMatchToDb(updatedMatch)
    console.log('📤 Sending to database:', dbMatch)

    try {
      // Check if match exists in database
      const { data: existing } = await supabase
        .from('match_assignments')
        .select('id')
        .eq('week', dbMatch.week)
        .eq('time_slot', dbMatch.time_slot)
        .eq('court_number', dbMatch.court_number)
        .maybeSingle()

      if (existing) {
        // Update existing match
        console.log('🔄 Updating existing match in database')
        const { error } = await supabase
          .from('match_assignments')
          .update(dbMatch)
          .eq('id', existing.id)
        
        if (error) {
          console.error('❌ Error updating match:', error)
          // Revert optimistic update
          setMatches(prev => prev.map(match => 
            match.id === matchId ? currentMatch : match
          ))
        } else {
          console.log('✅ Match updated in database successfully')
        }
      } else {
        // Insert new match
        console.log('🔄 Inserting new match in database')
        const { error } = await supabase
          .from('match_assignments')
          .insert([dbMatch])
        
        if (error) {
          console.error('❌ Error inserting match:', error)
          // Revert optimistic update
          setMatches(prev => prev.map(match => 
            match.id === matchId ? currentMatch : match
          ))
        } else {
          console.log('✅ Match inserted in database successfully')
        }
      }
    } catch (error) {
      console.error('❌ Error saving match:', error)
      // Revert optimistic update
      setMatches(prev => prev.map(match => 
        match.id === matchId ? currentMatch : match
      ))
    }
  }, [matches, convertMatchToDb])

  // Clear all reservations
  const clearAllReservations = useCallback(async () => {
    try {
      console.log('🗑️ Clearing all reservations...')
      
      // Clear from database first
      const { error } = await supabase
        .from('match_assignments')
        .delete()
        .not('id', 'is', null)

      if (error) {
        console.error('❌ Error clearing reservations:', error)
        return
      }

      // Reset local state immediately
      const emptyMatches = generateInitialMatches()
      setMatches(emptyMatches)
      
      console.log('✅ All reservations cleared successfully')
    } catch (error) {
      console.error('❌ Error clearing reservations:', error)
    }
  }, [])

  // Setup real-time subscription
  useEffect(() => {
    console.log('🚀 Setting up matches hook...')
    
    // Load initial data
    loadMatches().finally(() => {
      setLoading(false)
    })

    // Setup real-time subscription with better error handling
    console.log('📡 Setting up real-time subscription...')
    
    const channel = supabase
      .channel('match_assignments_changes', {
        config: {
          broadcast: { self: false },
          presence: { key: 'user' }
        }
      })
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'match_assignments'
        },
        (payload) => {
          console.log('📨 Raw real-time payload:', payload)
          handleRealtimeUpdate(payload)
        }
      )
      .subscribe((status, err) => {
        console.log('📡 Real-time subscription status:', status)
        if (status === 'SUBSCRIBED') {
          console.log('🟢 Real-time updates are now ACTIVE!')
        } else if (status === 'CHANNEL_ERROR') {
          console.error('🔴 Real-time subscription FAILED!', err)
        } else if (status === 'TIMED_OUT') {
          console.error('⏰ Real-time subscription TIMED OUT!')
        } else if (status === 'CLOSED') {
          console.warn('🔒 Real-time subscription CLOSED!')
        }
      })

    subscriptionRef.current = channel

    // Cleanup function
    return () => {
      console.log('🔌 Cleaning up real-time subscription...')
      if (subscriptionRef.current) {
        supabase.removeChannel(subscriptionRef.current)
        subscriptionRef.current = null
      }
      isInitializedRef.current = false
    }
  }, [loadMatches, handleRealtimeUpdate])

  // Add connection monitoring
  useEffect(() => {
    const checkConnection = async () => {
      try {
        const { data, error } = await supabase.from('match_assignments').select('count').limit(1)
        if (error) {
          console.error('🔴 Database connection error:', error)
        } else {
          console.log('🟢 Database connection is healthy')
        }
      } catch (error) {
        console.error('🔴 Connection check failed:', error)
      }
    }

    // Check connection every 30 seconds
    const interval = setInterval(checkConnection, 30000)
    checkConnection() // Initial check

    return () => clearInterval(interval)
  }, [])

  return {
    matches,
    loading,
    updateMatch,
    clearAllReservations
  }
}