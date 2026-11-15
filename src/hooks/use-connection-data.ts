import { MihomoWebSocket } from 'tauri-plugin-mihomo-api'

import { useMihomoWsSubscription } from './use-mihomo-ws-subscription'

export const initConnData: ConnectionMonitorData = {
  uploadTotal: 0,
  downloadTotal: 0,
  activeConnections: [],
}

export interface ConnectionMonitorData {
  uploadTotal: number
  downloadTotal: number
  activeConnections: IConnectionsItem[]
}

const mergeConnectionSnapshot = (
  payload: IConnections,
  previous: ConnectionMonitorData = initConnData,
): ConnectionMonitorData => {
  const nextConnections = payload.connections ?? []
  const previousActive = previous.activeConnections ?? []

  const nextById = new Map<string, IConnectionsItem>()
  for (let i = 0; i < nextConnections.length; i++) {
    nextById.set(nextConnections[i].id, nextConnections[i])
  }

  const activeConnections: IConnectionsItem[] = []

  for (let i = 0; i < previousActive.length; i++) {
    const prev = previousActive[i]
    const next = nextById.get(prev.id)
    // Connections that vanished from the snapshot are dropped: nothing in the
    // UI reads closed connections any more, and keeping them only cost memory.
    if (next === undefined) continue

    nextById.delete(prev.id)
    if (prev.upload === next.upload && prev.download === next.download) {
      // Reuse prev reference: row identity stability is the contract memo relies on.
      activeConnections.push(prev)
    } else {
      activeConnections.push({
        ...next,
        curUpload: next.upload - prev.upload,
        curDownload: next.download - prev.download,
      })
    }
  }

  for (let i = 0; i < nextConnections.length; i++) {
    const conn = nextConnections[i]
    if (nextById.has(conn.id)) {
      activeConnections.push({
        ...conn,
        curUpload: 0,
        curDownload: 0,
      })
    }
  }

  return {
    uploadTotal: payload.uploadTotal ?? 0,
    downloadTotal: payload.downloadTotal ?? 0,
    activeConnections,
  }
}

export const useConnectionData = () => {
  const { response, refresh, subscriptionCacheKey } =
    useMihomoWsSubscription<ConnectionMonitorData>({
      storageKey: 'mihomo_connection_date',
      buildSubscriptKey: (date) => `getClashConnection-${date}`,
      fallbackData: initConnData,
      connect: () => MihomoWebSocket.connect_connections(),
      throttleMs: 16,
      setupHandlers: ({ next, scheduleReconnect }) => ({
        handleMessage: (data) => {
          if (data.startsWith('Websocket error')) {
            next(data)
            void scheduleReconnect()
            return
          }

          next(null, (old = initConnData) =>
            mergeConnectionSnapshot(JSON.parse(data) as IConnections, old),
          )
        },
      }),
    })

  return {
    response,
    refreshGetClashConnection: refresh,
    subscriptionCacheKey,
  }
}
