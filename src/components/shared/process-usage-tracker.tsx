import { useTrackProcessUsage } from '@/hooks/use-process-usage'

/**
 * Keeps per-process traffic attribution running for the whole app session,
 * not only while the home traffic card is mounted. Renders nothing.
 */
export const ProcessUsageTracker = () => {
  useTrackProcessUsage()
  return null
}
