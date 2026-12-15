import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Box,
  Divider,
  LinearProgress,
  Typography,
  alpha,
  useTheme,
} from '@mui/material'
import { useId, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { useProcessUsage } from '@/hooks/use-process-usage'
import parseTraffic from '@/utils/parse-traffic'

interface Props {
  open: boolean
  onClose: () => void
}

const formatTraffic = (bytes: number) => {
  const [value, unit] = parseTraffic(bytes)
  return `${value} ${unit}`
}

// Mounted only while the dialog is open so the store subscription costs
// nothing while the panel is closed.
const ProcessUsageContent = () => {
  const { t } = useTranslation()
  const theme = useTheme()
  const {
    entries,
    kernelUploadTotal,
    kernelDownloadTotal,
    attributedUploadTotal,
    attributedDownloadTotal,
  } = useProcessUsage()

  const summary = useMemo(() => {
    const attributedPct =
      kernelDownloadTotal > 0
        ? Math.min(100, (attributedDownloadTotal / kernelDownloadTotal) * 100)
        : 0
    return {
      attributedPct,
      unattributedDownload: Math.max(
        0,
        kernelDownloadTotal - attributedDownloadTotal,
      ),
      unattributedUpload: Math.max(
        0,
        kernelUploadTotal - attributedUploadTotal,
      ),
    }
  }, [
    attributedDownloadTotal,
    attributedUploadTotal,
    kernelDownloadTotal,
    kernelUploadTotal,
  ])

  const hasScanIssue = kernelDownloadTotal > 0 && entries.length === 0

  return (
    <DialogContent sx={{ pt: 1 }}>
      <Box
        sx={{
          display: 'flex',
          gap: 2,
          px: 1.5,
          py: 1.25,
          mb: 1.5,
          borderRadius: 1.5,
          bgcolor: alpha(theme.palette.primary.main, 0.06),
        }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="caption" color="text.secondary" noWrap>
            {t('shared.labels.downloaded')}
          </Typography>
          <Typography variant="body1" noWrap sx={{ fontWeight: 'bold' }}>
            {formatTraffic(kernelDownloadTotal)}
          </Typography>
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="caption" color="text.secondary" noWrap>
            {t('shared.labels.uploaded')}
          </Typography>
          <Typography variant="body1" noWrap sx={{ fontWeight: 'bold' }}>
            {formatTraffic(kernelUploadTotal)}
          </Typography>
        </Box>
        <Box sx={{ flex: 1.2, minWidth: 0 }}>
          <Typography variant="caption" color="text.secondary" noWrap>
            {t('home.components.traffic.processUsage.attributed')}
          </Typography>
          <Typography variant="body1" noWrap sx={{ fontWeight: 'bold' }}>
            {summary.attributedPct.toFixed(1)}%
          </Typography>
          <LinearProgress
            variant="determinate"
            value={summary.attributedPct}
            sx={{ height: 4, borderRadius: 2, mt: 0.25 }}
          />
        </Box>
      </Box>

      {entries.length === 0 ? (
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ px: 1, py: 3, textAlign: 'center' }}
        >
          {hasScanIssue
            ? t('home.components.traffic.processUsage.emptyHint')
            : t('home.components.traffic.processUsage.empty')}
        </Typography>
      ) : (
        <Box>
          {entries.map((entry) => {
            const share =
              kernelDownloadTotal > 0
                ? Math.min(100, (entry.download / kernelDownloadTotal) * 100)
                : 0

            return (
              <Box key={entry.key} sx={{ px: 1, py: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
                  <Typography
                    variant="body2"
                    title={entry.path || entry.name}
                    sx={{ flex: 1, minWidth: 0, fontWeight: 500 }}
                    noWrap
                  >
                    {entry.name ||
                      t('home.components.traffic.processUsage.unknown')}
                  </Typography>
                  <Typography
                    variant="body2"
                    noWrap
                    sx={{ fontWeight: 'bold' }}
                  >
                    {formatTraffic(entry.download)}
                  </Typography>
                </Box>
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    mt: 0.5,
                  }}
                >
                  <LinearProgress
                    variant="determinate"
                    value={share}
                    sx={{ flex: 1, height: 4, borderRadius: 2 }}
                  />
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ whiteSpace: 'nowrap' }}
                  >
                    {t('shared.labels.uploaded')} {formatTraffic(entry.upload)}{' '}
                    · {share.toFixed(1)}%
                  </Typography>
                </Box>
              </Box>
            )
          })}

          {summary.unattributedDownload > 0 && (
            <>
              <Divider sx={{ my: 1 }} />
              <Box sx={{ px: 1, py: 0.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ flex: 1, minWidth: 0 }}
                    noWrap
                  >
                    {t('home.components.traffic.processUsage.unattributed')}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    noWrap
                    sx={{ fontWeight: 'bold' }}
                  >
                    {formatTraffic(summary.unattributedDownload)}
                  </Typography>
                </Box>
                <Typography variant="caption" color="text.secondary">
                  {t('home.components.traffic.processUsage.unattributedHint')}
                </Typography>
              </Box>
            </>
          )}
        </Box>
      )}
    </DialogContent>
  )
}

export const ProcessUsageDialog = ({ open, onClose }: Props) => {
  const { t } = useTranslation()
  const titleId = useId()

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      aria-labelledby={titleId}
      slotProps={{
        paper: {
          sx: (theme) => ({
            m: { xs: 1.5, sm: 4 },
            width: { xs: 'calc(100% - 24px)', sm: 'calc(100% - 64px)' },
            maxHeight: { xs: 'calc(100% - 24px)', sm: 'calc(100% - 64px)' },
            borderRadius: 3,
            border: `1px solid ${alpha(theme.palette.primary.main, 0.24)}`,
            backgroundImage: `radial-gradient(ellipse at top right, ${alpha(theme.palette.primary.main, 0.12)}, transparent 72%)`,
          }),
        },
      }}
    >
      <DialogTitle id={titleId}>
        {t('home.components.traffic.processUsage.title')}
      </DialogTitle>
      {open && <ProcessUsageContent />}
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button variant="contained" onClick={onClose}>
          {t('shared.actions.close')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
