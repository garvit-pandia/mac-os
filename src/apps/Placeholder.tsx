import { APP_REGISTRY } from '../os/apps'
import type { AppId } from '../os/types'

export interface PlaceholderProps {
  appId: AppId
}

export function Placeholder({ appId }: PlaceholderProps) {
  const entry = APP_REGISTRY[appId]
  const title = entry?.name ?? appId
  const icon = entry?.icon ?? `/icons/${appId}.svg`

  return (
    <div className="app-placeholder">
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
        <img
          src={icon}
          alt={`${title} icon`}
          width={64}
          height={64}
          style={{ borderRadius: 14, boxShadow: '0 4px 16px rgba(0,0,0,0.18)' }}
        />
        <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>{title}</div>
        <div
          style={{
            fontSize: 12,
            opacity: 0.72,
            maxWidth: 260,
            lineHeight: 1.4,
            color: 'var(--text-secondary)',
          }}
        >
          coming online — this app is not yet implemented.
        </div>
        <div style={{ fontSize: 11, opacity: 0.55 }}>Placeholder • {appId}</div>
      </div>
    </div>
  )
}

export default Placeholder
