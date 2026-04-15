import { useState, useRef, useEffect } from 'react'
import Chart from 'chart.js/auto'

const MONO = { family: "'Courier New', monospace", size: 10 }
const GRID = 'rgba(255,255,255,0.04)'
const TICK = '#555'

function fmt(n) { const abs = Math.abs(Math.round(n)); return (n < 0 ? '-$' : '$') + abs.toLocaleString() }

// Black-Scholes simplified (no dividends)
function cdf(x) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x))
  const d = 0.3989423 * Math.exp(-x * x / 2)
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.7814779 + t * (-1.8212560 + t * 1.3302744))))
  return x >= 0 ? 1 - p : p
}

function bs(S, K, T, IV, type) {
  if (T <= 0) return type === 'call' ? Math.max(S - K, 0) : Math.max(K - S, 0)
  const sigma = IV / 100
  const d1 = (Math.log(S / K) + 0.5 * sigma * sigma * T) / (sigma * Math.sqrt(T))
  const d2 = d1 - sigma * Math.sqrt(T)
  if (type === 'call') return S * cdf(d1) - K * cdf(d2)
  return K * cdf(-d2) - S * cdf(-d1)
}

function greeks(S, K, T, IV) {
  const sigma = IV / 100
  if (T <= 0) return { delta: 0, gamma: 0, theta: 0, vega: 0 }
  const d1 = (Math.log(S / K) + 0.5 * sigma * sigma * T) / (sigma * Math.sqrt(T))
  const d2 = d1 - sigma * Math.sqrt(T)
  const pdf_d1 = Math.exp(-d1 * d1 / 2) / Math.sqrt(2 * Math.PI)
  const delta = cdf(d1)
  const gamma = pdf_d1 / (S * sigma * Math.sqrt(T))
  const theta = -(S * pdf_d1 * sigma) / (2 * Math.sqrt(T)) / 365
  const vega = S * pdf_d1 * Math.sqrt(T) / 100
  return { delta: delta.toFixed(3), gamma: (gamma * S / 100).toFixed(4), theta: fmt(theta), vega: fmt(vega) }
}

export default function VanillaOptions() {
  const [type, setType] = useState('call')
  const [S, setS] = useState(100000)
  const [K, setK] = useState(105000)
  const [T, setT] = useState(30)
  const [IV, setIV] = useState(70)
  const [qty, setQty] = useState(1)
  const canvasRef = useRef(null)
  const chartRef = useRef(null)

  const Tyears = T / 365
  const price = bs(S, K, Tyears, IV, type)
  const totalCost = price * qty
  const intrinsic = type === 'call' ? Math.max(S - K, 0) : Math.max(K - S, 0)
  const timeVal = price - intrinsic
  const g = greeks(S, K, Tyears, IV)

  // Moneyness
  const moneyness = S === K ? 'ATM' : (type === 'call' ? (S > K ? 'ITM' : 'OTM') : (S < K ? 'ITM' : 'OTM'))

  useEffect(() => {
    if (!canvasRef.current) return
    if (chartRef.current) chartRef.current.destroy()

    const range = Array.from({ length: 60 }, (_, i) => S * 0.6 + i * (S * 0.8 / 59))

    const payoffAtExpiry = range.map(s => {
      const pnl = (type === 'call' ? Math.max(s - K, 0) : Math.max(K - s, 0)) - price
      return pnl * qty
    })

    const currentValue = range.map(s => {
      const val = bs(s, K, Tyears, IV, type)
      return (val - price) * qty
    })

    const zeroLine = range.map(() => 0)

    chartRef.current = new Chart(canvasRef.current, {
      type: 'line',
      data: {
        labels: range.map(s => '$' + (s / 1000).toFixed(0) + 'k'),
        datasets: [
          { label: 'P&L at expiry', data: payoffAtExpiry, borderColor: '#3b82f6', borderWidth: 2, pointRadius: 0, tension: 0.1, fill: false },
          { label: 'P&L now (T=' + T + 'd)', data: currentValue, borderColor: '#00d4aa', borderWidth: 1.5, pointRadius: 0, tension: 0.3, borderDash: [4, 3], fill: false },
          { label: 'Break-even', data: zeroLine, borderColor: '#444', borderWidth: 1, pointRadius: 0, fill: false },
        ],
      },
      options: {
        responsive: true, maintainAspectRatio: false, animation: { duration: 400 },
        plugins: {
          legend: { display: true, position: 'bottom', labels: { color: '#777', font: MONO, boxWidth: 16, padding: 10 } },
          tooltip: { callbacks: { label: ctx => ' ' + ctx.dataset.label + ': ' + fmt(ctx.parsed.y) } },
        },
        scales: {
          x: { ticks: { color: TICK, font: MONO, maxTicksLimit: 8 }, grid: { color: GRID } },
          y: { ticks: { color: TICK, font: MONO, callback: v => fmt(v) }, grid: { color: GRID } },
        },
      },
    })
  }, [type, S, K, T, IV, qty])

  return (
    <>
      <div className="panel-row cols-2">
        <div className="panel">
          <div className="panel-head">OPTION PARAMETERS</div>
          <div className="panel-body">

            <div className="sec-head">TYPE</div>
            <div className="scn-row cols-2" style={{ marginBottom: 12 }}>
              <button className={`scn-btn ${type === 'call' ? 'act-green' : ''}`} onClick={() => setType('call')}>
                <span className="scn-tag c-green">BUY CALL</span>
                <span className="scn-name">CALL OPTION</span>
                <span className="scn-desc">Right to BUY at K</span>
              </button>
              <button className={`scn-btn ${type === 'put' ? 'act-red' : ''}`} onClick={() => setType('put')}>
                <span className="scn-tag c-red">BUY PUT</span>
                <span className="scn-name">PUT OPTION</span>
                <span className="scn-desc">Right to SELL at K</span>
              </button>
            </div>

            <div className="sec-head">INPUTS</div>
            <table className="ptable">
              <tbody>
                <tr><td className="pt-l">SPOT S</td><td><input className="pt-input" type="number" value={S} step={1000} onChange={e => setS(+e.target.value)} /></td><td className="pt-u">USD</td></tr>
                <tr><td className="pt-l">STRIKE K</td><td><input className="pt-input" type="number" value={K} step={1000} onChange={e => setK(+e.target.value)} /></td><td className="pt-u">USD</td></tr>
                <tr><td className="pt-l">EXPIRY T</td><td><input className="pt-input" type="number" value={T} step={1} onChange={e => setT(+e.target.value)} /></td><td className="pt-u">days</td></tr>
                <tr><td className="pt-l">IMPLIED VOL</td><td><input className="pt-input" type="number" value={IV} step={1} onChange={e => setIV(+e.target.value)} /></td><td className="pt-u">% IV</td></tr>
                <tr><td className="pt-l">QUANTITY</td><td><input className="pt-input" type="number" value={qty} step={0.1} onChange={e => setQty(+e.target.value)} /></td><td className="pt-u">BTC</td></tr>
              </tbody>
            </table>

            <div className="sec-head" style={{ marginTop: 12 }}>OPTION PRICE = f(S, K, T, IV)</div>
            <table className="ptable">
              <tbody>
                <tr><td className="pt-l">OPTION PRICE</td><td className="pt-v c-amber">{fmt(price)}</td><td className="pt-u">per BTC</td></tr>
                <tr><td className="pt-l">TOTAL COST</td><td className="pt-v c-amber">{fmt(totalCost)}</td><td className="pt-u">for {qty} BTC</td></tr>
                <tr><td className="pt-l">INTRINSIC</td><td className="pt-v">{fmt(intrinsic)}</td><td className="pt-u"></td></tr>
                <tr><td className="pt-l">TIME VALUE</td><td className="pt-v">{fmt(timeVal)}</td><td className="pt-u"></td></tr>
                <tr><td className="pt-l">MONEYNESS</td><td className="pt-v" style={{ color: moneyness === 'ITM' ? '#00d4aa' : moneyness === 'OTM' ? '#ef4444' : '#f59e0b' }}>{moneyness}</td><td className="pt-u"></td></tr>
              </tbody>
            </table>

            <div className="sec-head" style={{ marginTop: 12 }}>THE GREEKS</div>
            <table className="ptable">
              <tbody>
                <tr><td className="pt-l green">DELTA</td><td className="pt-v c-green">{g.delta}</td><td className="pt-u">per $1 move</td></tr>
                <tr><td className="pt-l green">GAMMA</td><td className="pt-v">{g.gamma}</td><td className="pt-u">delta change</td></tr>
                <tr><td className="pt-l red">THETA</td><td className="pt-v c-red">{g.theta}</td><td className="pt-u">per day</td></tr>
                <tr><td className="pt-l amber">VEGA</td><td className="pt-v c-amber">{g.vega}</td><td className="pt-u">per 1% IV</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="metrics cols-4">
            <div className="metric a"><span className="m-label">OPTION PRICE</span><span className="m-val amber">{fmt(price)}</span></div>
            <div className="metric b"><span className="m-label">DELTA</span><span className="m-val blue">{g.delta}</span></div>
            <div className="metric r"><span className="m-label">THETA / DAY</span><span className="m-val red">{g.theta}</span></div>
            <div className="metric a"><span className="m-label">VEGA / 1% IV</span><span className="m-val amber">{g.vega}</span></div>
          </div>

          <div className="panel" style={{ flex: 1 }}>
            <div className="panel-head">
              <span>P&L DIAGRAM — {type.toUpperCase()} OPTION × {qty} BTC</span>
              <span className="c-muted" style={{ fontSize: 10 }}>STRIKE {fmt(K)} · IV {IV}% · T {T}d</span>
            </div>
            <div className="panel-body">
              <div className="chart-wrap" style={{ height: 260 }}>
                <canvas ref={canvasRef} role="img" aria-label="Option P&L diagram" />
              </div>
            </div>
          </div>

          <div className="narrative">
            <span className="narr-tag" style={{ color: type === 'call' ? '#00d4aa' : '#ef4444' }}>
              {type.toUpperCase()}
            </span>
            <span className="narr-text">
              You paid {fmt(totalCost)} for the right to {type === 'call' ? 'BUY' : 'SELL'} {qty} BTC at {fmt(K)}.
              Break-even at expiry: {fmt(type === 'call' ? K + price : K - price)}.
              Delta {g.delta} means the option moves ~{fmt(+g.delta * 1000)} for every $1,000 BTC moves.
              Theta {g.theta}/day — time is costing you that much daily.
              A 1% rise in IV adds {g.vega} to your position value.
            </span>
          </div>
        </div>
      </div>
    </>
  )
}
