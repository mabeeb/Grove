import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { CheckIn, DailyAdjustmentResult } from './planEngine';
import { useUser } from './UserContext';
import { API_BASE_URL } from './planEngine';

// ============================================================
// Types
// ============================================================

export interface QueuedCheckIn {
  id: string;
  checkin: CheckIn;
  planId: string;
  planItems: Array<{ id: string; dose: string }>;
  library: Record<string, any>;
  options?: {
    returning_areas?: string[];
    goal_areas?: string[];
    require_approved?: boolean;
    level?: 'g' | 'm' | 'c';
    profile?: any;
  };
  adjustedWorkout?: any;
  timestamp: number;
  retryCount: number;
  status: 'pending' | 'syncing' | 'synced' | 'failed';
  serverResponse?: DailyAdjustmentResult;
}

export interface QueuedWorkout {
  id: string;
  planId: string;
  dayName: string;
  completedItems: Array<{ id: string; dose: string; actualReps?: number; actualSeconds?: number; completed: boolean }>;
  timestamp: number;
  retryCount: number;
  status: 'pending' | 'syncing' | 'synced' | 'failed';
}

const CHECKIN_QUEUE_KEY = '@workout_app_checkin_queue';
const WORKOUT_QUEUE_KEY = '@workout_app_workout_queue';
const MAX_RETRIES = 5;
const BASE_RETRY_DELAY = 1000; // 1 second

// Helper to get auth token
async function getAuthToken(): Promise<string | null> {
  try {
    const { useUser } = await import('./UserContext');
    // We can't use the hook here, so we'll read from storage directly
    const token = await AsyncStorage.getItem('@workout_app_access_token');
    return token;
  } catch {
    return null;
  }
}

async function apiPost(endpoint: string, body: any): Promise<any> {
  const token = await getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }
  
  return response.json();
}

// ============================================================
// Network monitoring
// ============================================================

type NetworkListener = (isConnected: boolean) => void;
let networkListeners: NetworkListener[] = [];
let isOnline = true;

export function addNetworkListener(listener: NetworkListener) {
  networkListeners.push(listener);
  // Immediately notify with current state
  listener(isOnline);
}

export function removeNetworkListener(listener: NetworkListener) {
  networkListeners = networkListeners.filter(l => l !== listener);
}

function notifyNetworkChange(connected: boolean) {
  isOnline = connected;
  networkListeners.forEach(l => l(connected));
}

// Initialize network monitoring
if (typeof window !== 'undefined' || typeof globalThis !== 'undefined') {
  NetInfo.addEventListener(state => {
    notifyNetworkChange(state.isConnected ?? false);
  });
}

// ============================================================
// Queue operations
// ============================================================

async function getQueue<T>(key: string): Promise<T[]> {
  try {
    const json = await AsyncStorage.getItem(key);
    return json ? JSON.parse(json) : [];
  } catch {
    return [];
  }
}

async function setQueue<T>(key: string, queue: T[]): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(queue));
  } catch (e) {
    console.error('Failed to save queue:', e);
  }
}

// ============================================================
// Check-in Queue
// ============================================================

export async function queueCheckIn(
  checkin: CheckIn,
  planId: string,
  planItems: Array<{ id: string; dose: string }>,
  library: Record<string, any>,
  options?: {
    returning_areas?: string[];
    goal_areas?: string[];
    require_approved?: boolean;
    level?: 'g' | 'm' | 'c';
    profile?: any;
  },
  adjustedWorkout?: any
): Promise<string> {
  const requireApproved = options?.require_approved !== false;
  if (requireApproved && library && typeof library === 'object') {
    for (const [exId, ex] of Object.entries(library)) {
      if (!ex || ex.review !== 'approved') {
        throw new Error(`Cannot queue unapproved or unverified exercise: ${exId}`);
      }
    }
    if (adjustedWorkout && Array.isArray(adjustedWorkout.items)) {
      for (const it of adjustedWorkout.items) {
        const libEx = library[it.id];
        if (!libEx || libEx.review !== 'approved') {
          throw new Error(`Cannot queue unverified workout item: ${it.id}`);
        }
      }
    }
    if (adjustedWorkout && Array.isArray(adjustedWorkout.replacedItems)) {
      for (const rep of adjustedWorkout.replacedItems) {
        const repEx = library[rep.toId];
        if (!repEx || repEx.review !== 'approved') {
          throw new Error(`Cannot queue unverified replacement exercise: ${rep.toId}`);
        }
      }
    }
  }

  const queue = await getQueue<QueuedCheckIn>(CHECKIN_QUEUE_KEY);
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  
  const item: QueuedCheckIn = {
    id,
    checkin,
    planId,
    planItems,
    library,
    options,
    adjustedWorkout,
    timestamp: Date.now(),
    retryCount: 0,
    status: 'pending',
  };
  
  queue.push(item);
  await setQueue(CHECKIN_QUEUE_KEY, queue);
  
  // Try to sync immediately if online
  if (isOnline) {
    syncCheckInQueue();
  }
  
  return id;
}

export async function getCheckInQueue(): Promise<QueuedCheckIn[]> {
  return getQueue(CHECKIN_QUEUE_KEY);
}

export async function removeCheckInFromQueue(id: string): Promise<void> {
  const queue = await getQueue<QueuedCheckIn>(CHECKIN_QUEUE_KEY);
  const filtered = queue.filter(item => item.id !== id);
  await setQueue(CHECKIN_QUEUE_KEY, filtered);
}

export async function updateCheckInQueueItem(id: string, updates: Partial<QueuedCheckIn>): Promise<void> {
  const queue = await getQueue<QueuedCheckIn>(CHECKIN_QUEUE_KEY);
  const index = queue.findIndex(item => item.id === id);
  if (index >= 0) {
    queue[index] = { ...queue[index], ...updates };
    await setQueue(CHECKIN_QUEUE_KEY, queue);
  }
}

// ============================================================
// Workout Queue
// ============================================================

export async function queueWorkout(
  planId: string,
  dayName: string,
  completedItems: Array<{ id: string; dose: string; actualReps?: number; actualSeconds?: number; completed: boolean }>
): Promise<string> {
  const queue = await getQueue<QueuedWorkout>(WORKOUT_QUEUE_KEY);
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  
  const item: QueuedWorkout = {
    id,
    planId,
    dayName,
    completedItems,
    timestamp: Date.now(),
    retryCount: 0,
    status: 'pending',
  };
  
  queue.push(item);
  await setQueue(WORKOUT_QUEUE_KEY, queue);
  
  if (isOnline) {
    syncWorkoutQueue();
  }
  
  return id;
}

export async function getWorkoutQueue(): Promise<QueuedWorkout[]> {
  return getQueue(WORKOUT_QUEUE_KEY);
}

export async function removeWorkoutFromQueue(id: string): Promise<void> {
  const queue = await getQueue<QueuedWorkout>(WORKOUT_QUEUE_KEY);
  const filtered = queue.filter(item => item.id !== id);
  await setQueue(WORKOUT_QUEUE_KEY, filtered);
}

export async function updateWorkoutQueueItem(id: string, updates: Partial<QueuedWorkout>): Promise<void> {
  const queue = await getQueue<QueuedWorkout>(WORKOUT_QUEUE_KEY);
  const index = queue.findIndex(item => item.id === id);
  if (index >= 0) {
    queue[index] = { ...queue[index], ...updates };
    await setQueue(WORKOUT_QUEUE_KEY, queue);
  }
}

// ============================================================
// Sync Logic
// ============================================================

async function syncCheckInQueue(): Promise<void> {
  if (!isOnline) return;
  
  const queue = await getQueue<QueuedCheckIn>(CHECKIN_QUEUE_KEY);
  const pending = queue.filter(item => item.status === 'pending' || item.status === 'failed');
  
  for (const item of pending) {
    if (item.retryCount >= MAX_RETRIES) {
      await updateCheckInQueueItem(item.id, { status: 'failed' });
      continue;
    }
    
    await updateCheckInQueueItem(item.id, { status: 'syncing' });
    
    try {
      // First evaluate locally for immediate feedback
      const { evaluate } = await import('./planEngine');
      const localResult = evaluate(item.checkin, item.planItems, item.library, item.options);
      
      // Then sync to server
      const serverResult = await apiPost('/v1/checkin/sync', {
        user_id: '', // Will be filled from token
        plan_id: item.planId,
        checkin: item.checkin,
      });
      
      await updateCheckInQueueItem(item.id, { 
        status: 'synced', 
        serverResponse: localResult,
      });
    } catch (error) {
      console.error('Failed to sync check-in:', error);
      const delay = BASE_RETRY_DELAY * Math.pow(2, item.retryCount);
      await new Promise(resolve => setTimeout(resolve, delay));
      await updateCheckInQueueItem(item.id, { 
        status: 'failed', 
        retryCount: item.retryCount + 1 
      });
    }
  }
  
  // Clean up synced items older than 7 days
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const cleaned = queue.filter(item => 
    item.status !== 'synced' || item.timestamp > weekAgo
  );
  await setQueue(CHECKIN_QUEUE_KEY, cleaned);
}

async function syncWorkoutQueue(): Promise<void> {
  if (!isOnline) return;
  
  const queue = await getQueue<QueuedWorkout>(WORKOUT_QUEUE_KEY);
  const pending = queue.filter(item => item.status === 'pending' || item.status === 'failed');
  
  for (const item of pending) {
    if (item.retryCount >= MAX_RETRIES) {
      await updateWorkoutQueueItem(item.id, { status: 'failed' });
      continue;
    }
    
    await updateWorkoutQueueItem(item.id, { status: 'syncing' });
    
    try {
      // Sync workout completion to server
      await apiPost('/v1/workouts/complete', {
        plan_id: item.planId,
        day_name: item.dayName,
        completed_items: item.completedItems,
        completed_at: new Date(item.timestamp).toISOString(),
      });
      
      await updateWorkoutQueueItem(item.id, { status: 'synced' });
    } catch (error) {
      console.error('Failed to sync workout:', error);
      const delay = BASE_RETRY_DELAY * Math.pow(2, item.retryCount);
      await new Promise(resolve => setTimeout(resolve, delay));
      await updateWorkoutQueueItem(item.id, { 
        status: 'failed', 
        retryCount: item.retryCount + 1 
      });
    }
  }
  
  // Clean up synced items older than 30 days
  const monthAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const cleaned = queue.filter(item => 
    item.status !== 'synced' || item.timestamp > monthAgo
  );
  await setQueue(WORKOUT_QUEUE_KEY, cleaned);
}

// ============================================================
// Public API
// ============================================================

export function isNetworkOnline(): boolean {
  return isOnline;
}

export async function triggerSync(): Promise<void> {
  if (!isOnline) return;
  await Promise.all([syncCheckInQueue(), syncWorkoutQueue()]);
}

export async function getPendingCounts(): Promise<{ checkins: number; workouts: number }> {
  const [checkins, workouts] = await Promise.all([
    getQueue<QueuedCheckIn>(CHECKIN_QUEUE_KEY),
    getQueue<QueuedWorkout>(WORKOUT_QUEUE_KEY),
  ]);
  
  return {
    checkins: checkins.filter(i => i.status === 'pending' || i.status === 'failed').length,
    workouts: workouts.filter(i => i.status === 'pending' || i.status === 'failed').length,
  };
}

// ============================================================
// React Hook for UI
// ============================================================

import { useState, useEffect } from 'react';

export function useOfflineQueue() {
  const [pendingCounts, setPendingCounts] = useState({ checkins: 0, workouts: 0 });
  const [online, setOnline] = useState(isOnline);
  
  useEffect(() => {
    const updateCounts = async () => {
      const counts = await getPendingCounts();
      setPendingCounts(counts);
    };
    
    updateCounts();
    
    const listener = (connected: boolean) => {
      setOnline(connected);
      if (connected) {
        triggerSync().then(updateCounts);
      } else {
        updateCounts();
      }
    };
    
    addNetworkListener(listener);
    return () => removeNetworkListener(listener);
  }, []);
  
  return { pendingCounts, online };
}