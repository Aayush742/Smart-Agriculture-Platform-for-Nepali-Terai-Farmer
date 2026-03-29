import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import useOnlineStatus from './useOnlineStatus';
import { enqueue, flush, peekAll } from '../utils/syncQueue';

export default function useSyncQueue() {
  const isOnline = useOnlineStatus();
  const [pendingCount, setPendingCount] = useState(0);
  const [lastFlushResult, setLastFlushResult] = useState(null);
  const [flushing, setFlushing] = useState(false);

  const refreshCount = useCallback(async () => {
    const items = await peekAll();
    setPendingCount(items.length);
  }, []);

  useEffect(() => {
    refreshCount();
  }, [refreshCount]);

  const addToQueue = useCallback(async ({ url, method = 'POST', body, headers }) => {
    const item = await enqueue({ url, method, body, headers });
    await refreshCount();
    return item;
  }, [refreshCount]);

  const flushQueue = useCallback(async () => {
    if (!isOnline) return null;
    if (flushing) return null;
    setFlushing(true);
    try {
      const result = await flush({ api });
      setLastFlushResult(result);
      await refreshCount();
      return result;
    } finally {
      setFlushing(false);
    }
  }, [isOnline, flushing, refreshCount]);

  // Auto-flush when connection is restored
  useEffect(() => {
    if (isOnline) {
      flushQueue();
    }
  }, [isOnline, flushQueue]);

  return useMemo(() => ({
    pendingCount,
    lastFlushResult,
    flushing,
    addToQueue,
    flushQueue,
    refreshCount,
    isOnline,
  }), [pendingCount, lastFlushResult, flushing, addToQueue, flushQueue, refreshCount, isOnline]);
}

