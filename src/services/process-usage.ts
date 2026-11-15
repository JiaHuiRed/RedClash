import type { ConnectionMonitorData } from '@/hooks/use-connection-data'

const STORAGE_KEY = 'verge-process-usage'
const PERSIST_INTERVAL_MS = 5000

export const UNKNOWN_PROCESS_KEY = '__unknown__'

interface ConnBaseline {
  key: string
  upload: number
  download: number
}

interface ProcessUsageBucket {
  name: string
  path?: string
  upload: number
  download: number
}

interface PersistedState {
  version: 1
  kernelUploadTotal: number
  kernelDownloadTotal: number
  entries: Record<string, ProcessUsageBucket>
  conns: Record<string, ConnBaseline>
}

export interface ProcessUsageEntry extends ProcessUsageBucket {
  key: string
}

export interface ProcessUsageSnapshot {
  entries: ProcessUsageEntry[]
  kernelUploadTotal: number
  kernelDownloadTotal: number
  attributedUploadTotal: number
  attributedDownloadTotal: number
}

const createEmptyState = (): PersistedState => ({
  version: 1,
  kernelUploadTotal: 0,
  kernelDownloadTotal: 0,
  entries: {},
  conns: {},
})

const readPersistedState = (): PersistedState => {
  if (typeof window === 'undefined') return createEmptyState()

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createEmptyState()
    const parsed = JSON.parse(raw) as Partial<PersistedState>
    if (parsed.version !== 1) return createEmptyState()

    return {
      version: 1,
      kernelUploadTotal: Number(parsed.kernelUploadTotal) || 0,
      kernelDownloadTotal: Number(parsed.kernelDownloadTotal) || 0,
      entries:
        parsed.entries && typeof parsed.entries === 'object'
          ? parsed.entries
          : {},
      conns:
        parsed.conns && typeof parsed.conns === 'object' ? parsed.conns : {},
    }
  } catch {
    return createEmptyState()
  }
}

const normalizeProcessName = (name?: string) => {
  if (!name) return ''
  return name.replace(/\.exe$/i, '')
}

const pickBucketKey = (metadata: IConnectionsItem['metadata']) => {
  if (metadata.processPath) return metadata.processPath
  if (metadata.process) return metadata.process
  return UNKNOWN_PROCESS_KEY
}

let state = readPersistedState()
const listeners = new Set<() => void>()
let lastSignature = ''
let persistTimer: ReturnType<typeof setTimeout> | null = null
let snapshot: ProcessUsageSnapshot | null = null

const buildSnapshot = (): ProcessUsageSnapshot => {
  const entries = Object.entries(state.entries)
    .map(([key, bucket]) => ({ key, ...bucket }))
    .sort((a, b) => b.download + b.upload - (a.download + a.upload))

  let attributedUploadTotal = 0
  let attributedDownloadTotal = 0
  for (const entry of entries) {
    attributedUploadTotal += entry.upload
    attributedDownloadTotal += entry.download
  }

  return {
    entries,
    kernelUploadTotal: state.kernelUploadTotal,
    kernelDownloadTotal: state.kernelDownloadTotal,
    attributedUploadTotal,
    attributedDownloadTotal,
  }
}

const getSnapshot = () => {
  if (!snapshot) snapshot = buildSnapshot()
  return snapshot
}

const emit = () => {
  snapshot = null
  listeners.forEach((listener) => {
    listener()
  })
}

const persistNow = () => {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch (error) {
    console.warn('[process-usage] failed to persist usage:', error)
  }
}

const schedulePersist = () => {
  if (persistTimer) return
  persistTimer = setTimeout(() => {
    persistTimer = null
    persistNow()
  }, PERSIST_INTERVAL_MS)
}

const addToBucket = (
  metadata: IConnectionsItem['metadata'],
  key: string,
  upload: number,
  download: number,
) => {
  if (upload <= 0 && download <= 0) return

  const bucket = state.entries[key] ?? {
    name: normalizeProcessName(metadata.process),
    path: metadata.processPath || undefined,
    upload: 0,
    download: 0,
  }
  bucket.upload += upload
  bucket.download += download
  state.entries[key] = bucket
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const resetForNewKernel = (payload: ConnectionMonitorData) => {
  state = {
    version: 1,
    kernelUploadTotal: payload.uploadTotal,
    kernelDownloadTotal: payload.downloadTotal,
    entries: {},
    conns: {},
  }
}

const ingest = (payload: ConnectionMonitorData) => {
  const connections = payload.activeConnections ?? []
  const signature = `${payload.uploadTotal}:${payload.downloadTotal}:${connections.length}`
  if (signature === lastSignature) return
  lastSignature = signature

  // A smaller kernel total means the core process restarted: its lifetime
  // counters went back to zero, so per-process attribution starts over.
  const kernelRestarted =
    payload.uploadTotal < state.kernelUploadTotal ||
    payload.downloadTotal < state.kernelDownloadTotal
  if (kernelRestarted) resetForNewKernel(payload)

  let changed = false
  const seen = new Set<string>()

  for (const conn of connections) {
    seen.add(conn.id)
    const key = pickBucketKey(conn.metadata)
    const prev = state.conns[conn.id]

    if (!prev) {
      // First sighting counts the connection's whole lifetime: the trace we
      // missed before it appeared belongs to the same process anyway.
      addToBucket(conn.metadata, key, conn.upload, conn.download)
      changed = changed || conn.upload > 0 || conn.download > 0
    } else {
      const deltaUpload = Math.max(0, conn.upload - prev.upload)
      const deltaDownload = Math.max(0, conn.download - prev.download)
      if (deltaUpload > 0 || deltaDownload > 0) {
        // Attribution can flip from unknown to a real process mid-flight;
        // the remaining delta follows the newest key.
        addToBucket(conn.metadata, key, deltaUpload, deltaDownload)
        changed = true
      }
    }

    state.conns[conn.id] = { key, upload: conn.upload, download: conn.download }
  }

  for (const id of Object.keys(state.conns)) {
    if (!seen.has(id)) delete state.conns[id]
  }

  state.kernelUploadTotal = payload.uploadTotal
  state.kernelDownloadTotal = payload.downloadTotal

  if (changed || kernelRestarted) {
    emit()
    schedulePersist()
  }
}

const flush = () => {
  if (persistTimer) {
    clearTimeout(persistTimer)
    persistTimer = null
  }
  persistNow()
}

const reset = () => {
  state = createEmptyState()
  lastSignature = ''
  emit()
  schedulePersist()
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flush)
}

export const processUsageStore = {
  ingest,
  subscribe,
  getSnapshot,
  flush,
  reset,
}
