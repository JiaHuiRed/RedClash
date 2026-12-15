import { Box, Typography, alpha, useTheme } from '@mui/material'
import React, { forwardRef, ReactNode } from 'react'

// 自定义卡片组件接口
interface EnhancedCardProps {
  title: ReactNode
  icon: ReactNode
  emphasis?: boolean
  action?: ReactNode
  children: ReactNode
  iconColor?: 'primary' | 'secondary' | 'error' | 'warning' | 'info' | 'success'
  minHeight?: number | string
  noContentPadding?: boolean
}

// 自定义卡片组件
export const EnhancedCard = forwardRef<HTMLElement, EnhancedCardProps>(
  (
    {
      title,
      icon,
      action,
      children,
      iconColor = 'primary',
      emphasis = false,
      minHeight,
      noContentPadding = false,
    },
    ref,
  ) => {
    const theme = useTheme()
    const isDark = theme.palette.mode === 'dark'
    const accent = theme.palette[iconColor].main
    const canvas = theme.palette.background.default
    const paper = theme.palette.background.paper

    // 统一的标题截断样式
    const titleTruncateStyle = {
      minWidth: 0,
      maxWidth: '100%',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      display: 'block',
    }

    return (
      <Box
        sx={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          minWidth: 0,
          boxSizing: 'border-box',
          borderRadius: 3,
          border: '1px solid',
          borderColor: emphasis
            ? alpha(accent, isDark ? 0.34 : 0.24)
            : alpha(theme.palette.text.primary, isDark ? 0.12 : 0.09),
          backgroundColor: paper,
          backgroundImage: emphasis
            ? `radial-gradient(ellipse at 100% 0%, ${alpha(accent, isDark ? 0.24 : 0.17)}, transparent 70%), linear-gradient(120deg, ${alpha(accent, isDark ? 0.09 : 0.05)}, ${alpha(canvas, 0.2)})`
            : `linear-gradient(145deg, ${alpha(accent, isDark ? 0.08 : 0.045)}, transparent 58%)`,
          boxShadow: isDark
            ? 'inset 0 1px 0 rgba(255,255,255,.07)'
            : 'inset 0 1px 0 rgba(255,255,255,.72), 0 3px 14px rgba(36,46,66,.04)',
        }}
        ref={ref}
      >
        <Box
          sx={{
            px: 2,
            py: 1.25,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              minWidth: 0,
              flex: 1,
              overflow: 'hidden',
            }}
          >
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 2,
                width: 38,
                height: 38,
                mr: 1.5,
                flexShrink: 0,
                backgroundColor: alpha(theme.palette[iconColor].main, 0.12),
                color: theme.palette[iconColor].main,
              }}
            >
              {icon}
            </Box>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              {typeof title === 'string' ? (
                <Typography
                  variant="h6"
                  sx={{
                    ...titleTruncateStyle,
                    fontWeight: 700,
                    fontSize: 16,
                  }}
                >
                  {title}
                </Typography>
              ) : (
                <Box sx={titleTruncateStyle}>{title}</Box>
              )}
            </Box>
          </Box>
          {action && <Box sx={{ ml: 2, flexShrink: 0 }}>{action}</Box>}
        </Box>
        <Box
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            p: noContentPadding ? 0 : 2,
            ...(minHeight && { minHeight }),
          }}
        >
          {children}
        </Box>
      </Box>
    )
  },
)
