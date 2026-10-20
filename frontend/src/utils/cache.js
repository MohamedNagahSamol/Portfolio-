import { useState, useEffect } from 'react';
import api from '../api';

const CACHE_PREFIX = 'portfolio_cache_v2_';

/**
 * Read cached item synchronously from localStorage, falling back to provided default.
 */
export function getCachedData(key, fallback = []) {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.data) && parsed.data.length > 0) {
      return parsed.data;
    }
    return fallback;
  } catch (err) {
    console.warn(`[Cache] Error reading "${key}":`, err);
    return fallback;
  }
}

/**
 * Save item into localStorage with timestamp.
 */
export function setCachedData(key, data) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(
      CACHE_PREFIX + key,
      JSON.stringify({
        data,
        timestamp: Date.now(),
      })
    );
  } catch (err) {
    console.warn(`[Cache] Error saving "${key}":`, err);
  }
}

/**
 * Remove cached item.
 */
export function removeCachedData(key) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(CACHE_PREFIX + key);
  } catch (err) {
    console.warn(`[Cache] Error removing "${key}":`, err);
  }
}

/**
 * High-performance Stale-While-Revalidate custom hook:
 * - Instantly hydrates from localStorage or instant fallback (0ms first paint).
 * - Revalidates in the background via the API.
 * - Updates state seamlessly when fresh data arrives.
 * - Shields user from cold-start wait times and network dropouts.
 */
export function useCachedResource(key, endpoint, initialFallback = []) {
  const [data, setData] = useState(() => getCachedData(key, initialFallback));
  const [loading, setLoading] = useState(() => {
    const initial = getCachedData(key, initialFallback);
    return !initial || (Array.isArray(initial) && initial.length === 0 && initialFallback.length === 0);
  });
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function revalidate() {
      try {
        const response = await api.get(endpoint);
        if (response.data && response.data.success) {
          if (isMounted) {
            setData(response.data.data);
            setError(null);
            setLoading(false);
          }
          setCachedData(key, response.data.data);
        }
      } catch (err) {
        if (isMounted) {
          // If we already have items (from cache or fallback), keep them silently!
          setData((prev) => {
            if (!prev || (Array.isArray(prev) && prev.length === 0)) {
              setError(err.message || 'Error loading data');
            }
            return prev;
          });
          setLoading(false);
        }
      }
    }

    revalidate();

    return () => {
      isMounted = false;
    };
  }, [key, endpoint]);

  return { data, setData, loading, error };
}
