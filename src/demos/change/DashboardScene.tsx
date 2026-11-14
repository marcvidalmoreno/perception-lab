import { CHANGES, VIEW, type ChangeId, type Splash } from './change'

type SceneProps = {
  /** The element that changes in this trial, if any. */
  active?: ChangeId
  /** 0 = as before, 1 = changed, in between = part-way through a slow fade. */
  progress: number
  /** Draw a dashed outline around the changed element (the reveal). */
  highlight?: boolean
  splashes?: readonly Splash[]
  label: string
}

const byId = (id: ChangeId) => CHANGES.find((c) => c.id === id)!

type SwapProps = {
  id: ChangeId
  active?: ChangeId
  progress: number
  x: number
  y: number
  className: string
  anchor?: 'start' | 'middle' | 'end'
}

/** A text that may change. During a fade the old and new text cross-fade in place. */
function Swap({ id, active, progress, x, y, className, anchor = 'start' }: SwapProps) {
  const { before, after } = byId(id)
  if (active !== id || progress <= 0) return <text x={x} y={y} textAnchor={anchor} className={className}>{before}</text>
  if (progress >= 1) return <text x={x} y={y} textAnchor={anchor} className={className}>{after}</text>
  return (
    <g>
      <text x={x} y={y} textAnchor={anchor} className={className} opacity={1 - progress}>
        {before}
      </text>
      <text x={x} y={y} textAnchor={anchor} className={className} opacity={progress}>
        {after}
      </text>
    </g>
  )
}

const KPIS = [
  { id: 'revenue', label: 'Revenue', delta: '+4.1% vs last week', x: 170, w: 140 },
  { id: 'orders', label: 'Orders', delta: '+2.6% vs last week', x: 322, w: 140 },
  { id: 'refunds', label: 'Refunds', delta: '−0.8% vs last week', x: 474, w: 140 },
  { id: 'uptime', label: 'Uptime', delta: 'Target 99.0%', x: 626, w: 154 },
] as const

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const
const BARS = [48, 55, 71, 62, 80, 39, 44] as const
const THURSDAY_AFTER = 98

const ROWS = [
  { id: '#1041', name: 'Ana P.', status: 'Paid', amount: '€120' },
  { id: '#1042', name: 'Ben K.', status: 'Pending', amount: '€54' },
  { id: '#1043', name: 'Chen L.', status: 'status', amount: '€210' },
  { id: '#1044', name: 'Dara M.', status: 'Paid', amount: 'amount' },
] as const

function Badge({ text, x, y, opacity = 1 }: { text: string; x: number; y: number; opacity?: number }) {
  const paid = text === 'Paid'
  const w = paid ? 44 : 64
  return (
    <g opacity={opacity}>
      <rect x={x} y={y - 15} width={w} height={20} rx={10} className={paid ? 'fill-accent-soft' : 'fill-warm-soft'} />
      <text x={x + w / 2} y={y} textAnchor="middle" className={`text-[12px] ${paid ? 'fill-accent-strong' : 'fill-warm'}`}>
        {text}
      </text>
    </g>
  )
}

/**
 * A mock operations dashboard, drawn as SVG so every element can change on
 * its own. All colours are the site's tokens.
 */
export function DashboardScene({ active, progress, highlight = false, splashes = [], label }: SceneProps) {
  const p = (id: ChangeId) => (active === id ? Math.min(1, Math.max(0, progress)) : 0)
  const box = active ? byId(active).box : undefined
  const statusP = p('status')

  return (
    <svg viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} className="block h-auto w-full rounded-md" role="img" aria-label={label}>
      <rect width={VIEW.width} height={VIEW.height} className="fill-paper" />

      {/* Header */}
      <rect width={VIEW.width} height={48} className="fill-surface" />
      <line x1={0} x2={VIEW.width} y1={48} y2={48} className="stroke-line" />
      <circle cx={28} cy={24} r={7} strokeWidth={4} className="fill-none stroke-accent" />
      <text x={44} y={30} className="fill-ink text-[15px] font-semibold">
        Northwind Ops
      </text>
      <text x={604} y={30} className="fill-muted text-[12px]">
        Last sync
      </text>
      <Swap id="sync" active={active} progress={p('sync')} x={664} y={30} className="fill-muted text-[12px]" />
      <circle cx={771} cy={25} r={15} className="fill-accent" />
      <Swap id="avatar" active={active} progress={p('avatar')} x={771} y={29.5} anchor="middle" className="fill-white text-[12px] font-semibold" />

      {/* Sidebar */}
      <rect x={0} y={49} width={150} height={VIEW.height - 49} className="fill-sunken" />
      <rect x={8} y={74} width={134} height={28} rx={6} className="fill-accent-soft" />
      {['Overview', 'Orders', 'Customers'].map((item, i) => (
        <text key={item} x={22} y={93 + i * 36} className={`text-[13px] ${i === 0 ? 'fill-ink font-semibold' : 'fill-muted'}`}>
          {item}
        </text>
      ))}
      <Swap id="nav" active={active} progress={p('nav')} x={22} y={201} className="fill-muted text-[13px]" />
      <text x={22} y={237} className="fill-muted text-[13px]">
        Settings
      </text>

      {/* Title */}
      <Swap id="title" active={active} progress={p('title')} x={170} y={84} className="fill-ink text-[20px] font-semibold" />
      <text x={780} y={84} textAnchor="end" className="fill-muted text-[12px]">
        This week
      </text>

      {/* KPI cards */}
      {KPIS.map((k) => (
        <g key={k.id}>
          <rect x={k.x} y={100} width={k.w} height={80} rx={8} className="fill-surface stroke-line" />
          <text x={k.x + 14} y={122} className="fill-muted text-[12px]">
            {k.label}
          </text>
          <Swap id={k.id} active={active} progress={p(k.id)} x={k.x + 14} y={154} className="fill-ink text-[24px] font-semibold" />
          <text x={k.x + 14} y={171} className="fill-muted text-[11px]">
            {k.delta}
          </text>
        </g>
      ))}

      {/* Bar chart */}
      <rect x={170} y={196} width={300} height={190} rx={8} className="fill-surface stroke-line" />
      <text x={184} y={220} className="fill-ink text-[13px] font-semibold">
        Orders per day
      </text>
      {BARS.map((value, i) => {
        const v = i === 3 ? value + (THURSDAY_AFTER - value) * p('chart') : value
        const h = v * 1.2
        return (
          <g key={i}>
            <rect x={196 + i * 38} y={362 - h} width={24} height={h} rx={3} className="fill-data-1" />
            <text x={208 + i * 38} y={378} textAnchor="middle" className="fill-muted text-[11px]">
              {DAYS[i]}
            </text>
          </g>
        )
      })}

      {/* Table */}
      <rect x={482} y={196} width={298} height={190} rx={8} className="fill-surface stroke-line" />
      <text x={496} y={220} className="fill-ink text-[13px] font-semibold">
        Latest orders
      </text>
      {ROWS.map((row, i) => {
        const y = 252 + i * 36
        return (
          <g key={row.id}>
            {i > 0 && <line x1={492} x2={770} y1={y - 22} y2={y - 22} className="stroke-line" />}
            <text x={496} y={y} className="fill-muted text-[12px]">
              {row.id}
            </text>
            <text x={548} y={y} className="fill-ink text-[12px]">
              {row.name}
            </text>
            {row.status === 'status' ? (
              statusP > 0 && statusP < 1 ? (
                <>
                  <Badge text="Paid" x={626} y={y} opacity={1 - statusP} />
                  <Badge text="Pending" x={626} y={y} opacity={statusP} />
                </>
              ) : (
                <Badge text={statusP >= 1 ? 'Pending' : 'Paid'} x={626} y={y} />
              )
            ) : (
              <Badge text={row.status} x={626} y={y} />
            )}
            {row.amount === 'amount' ? (
              <Swap id="amount" active={active} progress={p('amount')} x={766} y={y} anchor="end" className="fill-ink text-[12px] tabular-nums" />
            ) : (
              <text x={766} y={y} textAnchor="end" className="fill-ink text-[12px] tabular-nums">
                {row.amount}
              </text>
            )}
          </g>
        )
      })}

      {/* Footer */}
      <text x={170} y={480} className="fill-muted text-[12px]">
        Data as of
      </text>
      <Swap id="footer" active={active} progress={p('footer')} x={236} y={480} className="fill-muted text-[12px]" />

      {/* Mudsplashes: a few dark blobs, shown once for under half a second, never over the change. */}
      {splashes.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} className="fill-ink" opacity={0.85} />
      ))}

      {highlight && box && (
        <rect
          x={box[0] - 4}
          y={box[1] - 4}
          width={box[2] + 8}
          height={box[3] + 8}
          rx={8}
          strokeWidth={3}
          strokeDasharray="8 5"
          className="fill-none stroke-focus"
        />
      )}
    </svg>
  )
}
