import { useEffect, useSyncExternalStore } from 'react'

import { processUsageStore } from '@/services/process-usage'

import { useConnectionData } from './use-connection-data'

/**
 * Subscribes to the connection snapshot stream and attributes traffic deltas
 * to the owning process. Safe to call from several components: `ingest` is
 * idempotent per snapshot.
 */
export const useProcessUsage = () => {
  const {
    response: { data },
  } = useConnectionData()

  useEffect(() => {
    if (data) processUsageStore.ingest(data)
  }, [data])

  return useSyncExternalStore(
    processUsageStore.subscribe,
    processUsageStore.getSnapshot,
    processUsageStore.getSnapshot,
  )
}
