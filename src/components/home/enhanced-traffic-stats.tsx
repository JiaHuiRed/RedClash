import {
  ArrowDownwardRounded,
  ArrowUpwardRounded,
  ChevronRightRounded,
  CloudDownloadRounded,
  CloudUploadRounded,
  LinkRounded,
  MemoryRounded,
} from '@mui/icons-material'
import { Box, Grid, Paper, Typography, alpha, useTheme } from '@mui/material'
import { ReactNode, memo, useCallback, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { TrafficErrorBoundary } from '@/components/shared/traffic-error-boundary'
import { useConnectionData } from '@/hooks/use-connection-data'
import { useMemoryData } from '@/hooks/use-memory-data'
import { useTrafficData } from '@/hooks/use-traffic-data'
import { useVerge } from '@/hooks/use-verge'
import { useVisibility } from '@/hooks/use-visibility'
import parseTraffic from '@/utils/parse-traffic'

import {
  EnhancedCanvasTrafficGraph,
  type EnhancedCanvasTrafficGraphRef,
} from './enhanced-canvas-traffic-graph'
import { ProcessUsageDialog } from './process-usage-dialog'

interface StatCardProps {
  icon: ReactNode
  title: string
  value: string | number
  unit: string
  color: 'primary' | 'secondary' | 'error' | 'warning' | 'info' | 'success'
  onClick?: () => void
}

// 全局变量类型定义
declare global {
  interface Window {
    animationFrameId?: number
    lastTrafficData?: {
      up: number
      down: number
    }
  }
}

// 统计卡片组件 - 使用memo优化
const CompactStatCard = memo(
  ({ icon, title, value, unit, color, onClick }: StatCardProps) => {
    const theme = useTheme()

    const colorValue = theme.palette[color].main
    const dark = theme.palette.mode === 'dark'

    return (
      <Box
        component={onClick ? 'button' : 'div'}
        type={onClick ? 'button' : undefined}
        aria-haspopup={onClick ? 'dialog' : undefined}
        sx={{
          display: 'flex',
          alignItems: 'center',
          minWidth: 0,
          width: '100%',
          height: '100%',
          boxSizing: 'border-box',
          textAlign: 'start',
          fontFamily: 'inherit',
          color: 'text.primary',
          borderRadius: 2.5,
          bgcolor: alpha(theme.palette.background.paper, dark ? 0.68 : 0.84),
          border: `1px solid ${alpha(colorValue, dark ? 0.27 : 0.19)}`,
          p: { xs: 1, sm: 1.25 },
          cursor: onClick ? 'pointer' : 'default',
          ...(onClick && {
            transition: 'background-color 120ms, border-color 120ms',
            '&:hover, &:focus-visible': {
              bgcolor: alpha(colorValue, dark ? 0.16 : 0.09),
              borderColor: colorValue,
            },
            '&:focus-visible': {
              outline: `2px solid ${colorValue}`,
              outlineOffset: 2,
            },
          }),
        }}
        onClick={onClick}
      >
        {/* 图标容器 */}
        <Grid
          component="div"
          sx={{
            mr: 1,
            ml: '2px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 30,
            height: 30,
            flexShrink: 0,
            borderRadius: 1.5,
            bgcolor: alpha(colorValue, 0.1),
            color: colorValue,
          }}
        >
          {icon}
        </Grid>

        {/* 文本内容 */}
        <Grid component="div" sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography
            variant="caption"
            color="text.secondary"
            noWrap
            sx={{ display: 'block' }}
          >
            {title}
          </Typography>
          <Grid
            component="div"
            sx={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap' }}
          >
            <Typography
              variant="body1"
              noWrap
              sx={{
                mr: 0.5,
                fontWeight: 750,
                fontVariantNumeric: 'tabular-nums',
                lineHeight: 1.2,
              }}
            >
              {value}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {unit}
            </Typography>
          </Grid>
        </Grid>
        {onClick && (
          <ChevronRightRounded
            aria-hidden
            sx={{
              ml: 0.25,
              fontSize: 17,
              color: 'text.secondary',
              flexShrink: 0,
              display: { xs: 'none', sm: 'block' },
            }}
          />
        )}
      </Box>
    )
  },
)

// 添加显示名称
CompactStatCard.displayName = 'CompactStatCard'

export const EnhancedTrafficStats = () => {
  const { t } = useTranslation()
  const theme = useTheme()
  const { verge } = useVerge()
  const trafficRef = useRef<EnhancedCanvasTrafficGraphRef>(null)
  const pageVisible = useVisibility()
  const [processUsageOpen, setProcessUsageOpen] = useState(false)
  const openProcessUsage = useCallback(() => setProcessUsageOpen(true), [])
  const closeProcessUsage = useCallback(() => setProcessUsageOpen(false), [])

  // 是否显示流量图表
  const trafficGraph = verge?.traffic_graph ?? true

  const {
    response: { data: traffic },
  } = useTrafficData({ enabled: trafficGraph && pageVisible })

  const {
    response: { data: memory },
  } = useMemoryData()

  const {
    response: { data: connections },
  } = useConnectionData()

  // Canvas组件现在直接从全局Hook获取数据，无需手动添加数据点

  // 使用useMemo计算解析后的流量数据
  const parsedData = useMemo(() => {
    const [up, upUnit] = parseTraffic(traffic?.up || 0)
    const [down, downUnit] = parseTraffic(traffic?.down || 0)
    const [inuse, inuseUnit] = parseTraffic(memory?.inuse || 0)
    const [uploadTotal, uploadTotalUnit] = parseTraffic(
      connections?.uploadTotal,
    )
    const [downloadTotal, downloadTotalUnit] = parseTraffic(
      connections?.downloadTotal,
    )

    return {
      up,
      upUnit,
      down,
      downUnit,
      inuse,
      inuseUnit,
      uploadTotal,
      uploadTotalUnit,
      downloadTotal,
      downloadTotalUnit,
      connectionsCount: connections?.activeConnections.length,
    }
  }, [traffic, memory, connections])

  // 渲染流量图表 - 使用useMemo缓存渲染结果
  const trafficGraphComponent = useMemo(() => {
    if (!trafficGraph || !pageVisible) return null

    return (
      <Paper
        elevation={0}
        sx={{
          height: 150,
          bgcolor: alpha(theme.palette.background.paper, 0.62),
          cursor: 'pointer',
          border: `1px solid ${alpha(theme.palette.text.primary, 0.1)}`,
          borderRadius: 2,
          overflow: 'hidden',
        }}
        onClick={() => trafficRef.current?.toggleStyle()}
      >
        <div style={{ height: '100%', position: 'relative' }}>
          <EnhancedCanvasTrafficGraph ref={trafficRef} />
        </div>
      </Paper>
    )
  }, [
    trafficGraph,
    pageVisible,
    theme.palette.background.paper,
    theme.palette.text.primary,
  ])

  // 使用useMemo计算统计卡片配置
  const statCards = useMemo(
    () => [
      {
        icon: <ArrowUpwardRounded fontSize="small" />,
        title: t('home.components.traffic.metrics.uploadSpeed'),
        value: parsedData.up,
        unit: `${parsedData.upUnit}/s`,
        color: 'secondary' as const,
      },
      {
        icon: <ArrowDownwardRounded fontSize="small" />,
        title: t('home.components.traffic.metrics.downloadSpeed'),
        value: parsedData.down,
        unit: `${parsedData.downUnit}/s`,
        color: 'primary' as const,
      },
      {
        icon: <LinkRounded fontSize="small" />,
        title: t('home.components.traffic.metrics.activeConnections'),
        value: parsedData.connectionsCount,
        unit: '',
        color: 'success' as const,
      },
      {
        icon: <CloudUploadRounded fontSize="small" />,
        title: t('shared.labels.uploaded'),
        value: parsedData.uploadTotal,
        unit: parsedData.uploadTotalUnit,
        color: 'secondary' as const,
        onClick: openProcessUsage,
      },
      {
        icon: <CloudDownloadRounded fontSize="small" />,
        title: t('shared.labels.downloaded'),
        value: parsedData.downloadTotal,
        unit: parsedData.downloadTotalUnit,
        color: 'primary' as const,
        onClick: openProcessUsage,
      },
      {
        icon: <MemoryRounded fontSize="small" />,
        title: t('home.components.traffic.metrics.memoryUsage'),
        value: parsedData.inuse,
        unit: parsedData.inuseUnit,
        color: 'error' as const,
        onClick: undefined,
      },
    ],
    [t, parsedData, openProcessUsage],
  )

  return (
    <TrafficErrorBoundary
      onError={(error, errorInfo) => {
        console.error('[EnhancedTrafficStats] 组件错误:', error, errorInfo)
      }}
    >
      <Grid container spacing={1} columns={12}>
        {trafficGraphComponent && (
          <Grid size={12}>{trafficGraphComponent}</Grid>
        )}
        {/* 统计卡片区域 */}
        {statCards.map((card) => (
          <Grid
            key={card.title}
            size={{ xs: 6, sm: 4, lg: 2 }}
            sx={{ minWidth: 0 }}
          >
            <CompactStatCard {...(card as StatCardProps)} />
          </Grid>
        ))}
      </Grid>

      <ProcessUsageDialog open={processUsageOpen} onClose={closeProcessUsage} />
    </TrafficErrorBoundary>
  )
}
