import { useEffect, useSyncExternalStore } from 'react'

import { processUsageStore } from '@/services/process-usage'

import { useConnectionData } from './use-connection-data'

/**
 * Keep attribution running without subscribing to the sorted presentation
 * snapshot. Only the open process usage dialog needs that snapshot.
 */
export const useTrackProcessUsage = () => {
  const {
    response: { data },
  } = useConnectionData()

  useEffect(() => {
    if (data) processUsageStore.ingest(data)
  }, [data])
}

export const useProcessUsage = () =>
  useSyncExternalStore(
    processUsageStore.subscribe,
    processUsageStore.getSnapshot,
    processUsageStore.getSnapshot,
  )
