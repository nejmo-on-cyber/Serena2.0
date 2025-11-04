// Frontend data cache for dashboard
interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number; // Time to live in milliseconds
}

interface CacheStore {
  [key: string]: CacheEntry<any>;
}

class DataCache {
  private cache: CacheStore = {};
  private readonly DEFAULT_TTL = 5 * 60 * 1000; // 5 minutes

  set<T>(key: string, data: T, ttl: number = this.DEFAULT_TTL): void {
    this.cache[key] = {
      data,
      timestamp: Date.now(),
      ttl
    };
    console.log(`[CACHE] Stored data for key: ${key}`);
  }

  get<T>(key: string): T | null {
    const entry = this.cache[key];
    
    if (!entry) {
      console.log(`[CACHE] Miss for key: ${key}`);
      return null;
    }

    const now = Date.now();
    const isExpired = (now - entry.timestamp) > entry.ttl;

    if (isExpired) {
      console.log(`[CACHE] Expired data for key: ${key}`);
      delete this.cache[key];
      return null;
    }

    console.log(`[CACHE] Hit for key: ${key}`);
    return entry.data as T;
  }

  invalidate(key: string): void {
    delete this.cache[key];
    console.log(`[CACHE] Invalidated key: ${key}`);
  }

  clear(): void {
    this.cache = {};
    console.log(`[CACHE] Cleared all cache`);
  }

  // Get cache stats for debugging
  getStats(): { keys: string[], totalSize: number } {
    const keys = Object.keys(this.cache);
    return {
      keys,
      totalSize: keys.length
    };
  }
}

// Global cache instance
export const dataCache = new DataCache();

// Cache keys constants
export const CACHE_KEYS = {
  RECORDS: 'records',
  CLIENTS: 'clients', 
  SERVICES: 'services',
  EMPLOYEES: 'employees',
  CONVERSATIONS: 'conversations',
  VOICE_CALLS: 'voice_calls',
  ANALYTICS: 'analytics'
} as const;

// Helper function for cached API calls
export async function cachedFetch<T>(
  key: string, 
  fetchFn: () => Promise<T>, 
  ttl?: number
): Promise<T> {
  // Try to get from cache first
  const cached = dataCache.get<T>(key);
  if (cached !== null) {
    return cached;
  }

  // If not in cache, fetch and store
  try {
    const data = await fetchFn();
    dataCache.set(key, data, ttl);
    return data;
  } catch (error) {
    console.error(`[CACHE] Error fetching data for key ${key}:`, error);
    throw error;
  }
}