import { useState, useRef, useEffect } from 'react'
import Chart from 'chart.js/auto'

const MONO = { family: "'Courier New', monospace", size: 10 }
const GRID = 'rgba(255,255,255,0.04)'
const TICK = '#555'
function fmt(n) { const abs = Math.abs(Math.round(n)); return (n < 0 ? '-$' : '$') + abs.toLocaleString() }
function fmtPct(n) { return (n >= 0 ? '+' : '') + n.toFixed(4) + '%' }

export default function PerpSimulator() {
  const [side, setSide] = useState('long')
  const [entry, setEntry] = useState(100000)
  const [size, setSize] = useState(1)       // BTC
  const [leverage, setLeverage] = useState(10)
  const [fundingRate, setFundingRate] = useState(0.01) // % per 8h
  const [currentPrice, setCurrentPrice] = useState(105000)
  const [hours, setHours] = useState(24)
  const canvasRef = useRef(null)
  const chartRef = useRef(null)

  const notional = size * entry
  const margin = notional / leverage
  const fundingPerInterval = (notional * fundingRate) / 100
  const fundingPeriods = hours / 8
  const totalFunding = fundingPerInterval * fundingPeriods

  // P&L
  const pricePnl = side === 'long'
    ? (currentPrice - entry) * size
    : (entry - currentPrice) * size

  // Funding: longs pay when funding > 0, shorts receive
  const fundingPnl = side === 'long' ? -totalFunding : totalFunding
  const totalPnl = pricePnl + fundingPnl

  // Liquidation price
  const liqPrice = side === 'long'
    ? entry * (1 - 1 / leverage + 0.005) // 0.5% maintenance margin
    : entry * (1 + 1 / leverage - 0.005)

  // ROE
  const roe = ((totalPnl / margin) * 100).toFixed(2)

  // Basis
  const perpPrice = currentPrice * (1 + (fundingRate / 100) * 3) // approximate
  const basis = perpPrice - currentPrice

  useEffect(() => {
    if (!canvasRef.current) return
    if (chartRef.current) chartRef.current.destroy()

    // P&L across price range
    const range = Array.from({ length: 60 }, (_, i) => entry * 0.7 + i * (entry * 0.6 / 59))

    const pricePnlLine = range.map(p => (side === 'long' ? (p - entry) : (entry - p)) * size)
    const totalPnlLine = range.map(p => {
      const pp = (side === 'long' ? (p - entry) : (entry - p)) * size
      return pp + fundingPnl
    })
    const liqLine = range.map(() => -margin)
    const zeroLine = range.map(() => 0)

    chartRef.current = new Chart(canvasRef.current, {
      type: 'line',
      data: {
        labels: range.map(p => '$' + (p / 1000).toFixed(0) + 'k'),
        datasets: [
          { label: 'Price P&L', data: pricePnlLine, borderColor: '#3b82f6', borderWidth: 2, pointRadius: 0, tension: 0.1, fill: false },
          { label: 'Total P&L (incl. funding ' + hours + 'h)', data: totalPnlLine, borderColor: '#00d4aa', borderWidth: 2, pointRadius: 0, tension: 0.1, fill: false },
          { label: 'Liquidation threshold', data: liqLine, borderColor: '#ef4444', borderWidth: 1, borderDash: [4, 3], pointRadius: 0, fill: false },
          { label: 'Break-even', data: zeroLine, borderColor: '#333', borderWidth: 1, pointRadius: 0, fill: false },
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
  }, [side, entry, size, leverage, fundingRate, currentPrice, hours])

  return (
    <>
      <div className="panel-row cols-2">
        <div className="panel">
          <div className="panel-head">PERP PARAMETERS</div>
          <div className="panel-body">

            <div className="sec-head">SIDE</div>
            <div className="scn-row cols-2" style={{ marginBottom: 12 }}>
              <button className={`scn-btn ${side === 'long' ? 'act-green' : ''}`} onClick={() => setSide('long')}>
                <span className="scn-tag c-green">▲ LONG</span>
                <span className="scn-name">LONG PERP</span>
                <span className="scn-desc">Profit if BTC rises</span>
              </button>
              <button className={`scn-btn ${side === 'short' ? 'act-red' : ''}`} onClick={() => setSide('short')}>
                <span className="scn-tag c-red">▼ SHORT</span>
                <span className="scn-name">SHORT PERP</span>
                <span className="scn-desc">Profit if BTC falls</span>
              </button>
            </div>

            <div className="sec-head">POSITION</div>
            <table className="ptable">
              <tbody>
                <tr><td className="pt-l">ENTRY PRICE</td><td><input className="pt-input" type="number" value={entry} step={1000} onChange={e => setEntry(+e.target.value)} /></td><td className="pt-u">USD</td></tr>
                <tr><td className="pt-l">SIZE</td><td><input className="pt-input" type="number" value={size} step={0.1} onChange={e => setSize(+e.target.value)} /></td><td className="pt-u">BTC</td></tr>
                <tr><td className="pt-l">LEVERAGE</td><td><input className="pt-input" type="number" value={leverage} step={1} min={1} max={100} onChange={e => setLeverage(+e.target.value)} /></td><td className="pt-u">x</td></tr>
                <tr><td className="pt-l">CURRENT PRICE</td><td><input className="pt-input" type="number" value={currentPrice} step={1000} onChange={e => setCurrentPrice(+e.target.value)} /></td><td className="pt-u">USD</td></tr>
              </tbody>
            </table>

            <div className="sec-head" style={{ marginTop: 12 }}>FUNDING</div>
            <table className="ptable">
              <tbody>
                <tr><td className="pt-l">FUNDING RATE</td><td><input className="pt-input" type="number" value={fundingRate} step={0.001} onChange={e => setFundingRate(+e.target.value)} /></td><td className="pt-u">% per 8h</td></tr>
                <tr><td className="pt-l">HOLD PERIOD</td><td><input className="pt-input" type="number" value={hours} step={8} onChange={e => setHours(+e.target.value)} /></td><td className="pt-u">hours</td></tr>
                <tr><td className="pt-l">INTERVALS</td><td className="pt-v">{fundingPeriods.toFixed(1)}</td><td className="pt-u">× 8h</td></tr>
                <tr><td className="pt-l">TOTAL FUNDING</td><td className="pt-v c-red">{fmt(totalFunding)}</td><td className="pt-u">cost (long)</td></tr>
              </tbody>
            </table>

            <div className="sec-head" style={{ marginTop: 12 }}>DERIVED</div>
            <table className="ptable">
              <tbody>
                <tr><td className="pt-l">NOTIONAL</td><td className="pt-v">{fmt(notional)}</td><td className="pt-u"></td></tr>
                <tr><td className="pt-l">MARGIN</td><td className="pt-v c-amber">{fmt(margin)}</td><td className="pt-u">required</td></tr>
                <tr><td className="pt-l red">LIQ PRICE</td><td className="pt-v c-red">{fmt(liqPrice)}</td><td className="pt-u">USD</td></tr>
                <tr><td className="pt-l">ANNUALISED RATE</td><td className="pt-v c-amber">{(fundingRate * 3 * 365).toFixed(1)}%</td><td className="pt-u">p.a.</td></tr>
              </tbody>
            </table>

            <div className="sec-head" style={{ marginTop: 12 }}>HOW QCP USES PERPS</div>
            <div style={{ fontSize: 10, color: '#777', lineHeight: 1.8, padding: '6px 0' }}>
              <div>1. Sell structured product to client → long delta</div>
              <div>2. Sell perp to neutralise delta exposure</div>
              <div>3. As BTC moves, gamma shifts delta → rehedge</div>
              <div style={{ color: '#555', marginTop: 4 }}>New Delta = Old Delta + (Gamma × ΔS)</div>
              <div style={{ color: '#555' }}>Hedge = Delta × Position Size in perps</div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="metrics cols-4">
            <div className={`metric ${pricePnl >= 0 ? 'g' : 'r'}`}>
              <span className="m-label">PRICE P&L</span>
              <span className={`m-val ${pricePnl >= 0 ? 'green' : 'red'}`}>{fmt(pricePnl)}</span>
            </div>
            <div className={`metric ${side === 'long' ? 'r' : 'g'}`}>
              <span className="m-label">FUNDING P&L</span>
              <span className={`m-val ${side === 'long' ? 'red' : 'green'}`}>{fmt(fundingPnl)}</span>
            </div>
            <div className={`metric ${totalPnl >= 0 ? 'g' : 'r'}`}>
              <span className="m-label">TOTAL P&L</span>
              <span className={`m-val ${totalPnl >= 0 ? 'green' : 'red'}`}>{fmt(totalPnl)}</span>
            </div>
            <div className={`metric ${+roe >= 0 ? 'g' : 'r'}`}>
              <span className="m-label">ROE</span>
              <span className={`m-val ${+roe >= 0 ? 'green' : 'red'}`}>{roe}%</span>
            </div>
          </div>

          <div className="panel" style={{ flex: 1 }}>
            <div className="panel-head">
              <span>P&L vs BTC PRICE — {side.toUpperCase()} {size} BTC × {leverage}x</span>
              <span className="c-muted" style={{ fontSize: 10 }}>LIQ: {fmt(liqPrice)}</span>
            </div>
            <div className="panel-body">
              <div className="chart-wrap" style={{ height: 260 }}>
                <canvas ref={canvasRef} role="img" aria-label="Perp P&L" />
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">FUNDING RATE MECHANISM</div>
            <div className="panel-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div style={{ background: 'rgba(245,158,11,.06)', border: '1px solid rgba(245,158,11,.2)', padding: 10 }}>
                  <div style={{ fontSize: 10, color: '#f59e0b', marginBottom: 6, fontWeight: 'bold' }}>PERP &gt; SPOT</div>
                  <div style={{ fontSize: 10, color: '#888', lineHeight: 1.8 }}>
                    Longs pay shorts<br />
                    → discourages longs<br />
                    → perp price falls toward spot<br />
                    <span style={{ color: '#555' }}>Market: overly bullish</span>
                  </div>
                </div>
                <div style={{ background: 'rgba(239,68,68,.06)', border: '1px solid rgba(239,68,68,.2)', padding: 10 }}>
                  <div style={{ fontSize: 10, color: '#ef4444', marginBottom: 6, fontWeight: 'bold' }}>PERP &lt; SPOT</div>
                  <div style={{ fontSize: 10, color: '#888', lineHeight: 1.8 }}>
                    Shorts pay longs<br />
                    → discourages shorts<br />
                    → perp price rises toward spot<br />
                    <span style={{ color: '#555' }}>Market: overly bearish</span>
                  </div>
                </div>
              </div>
              <div style={{ marginTop: 8, fontSize: 10, color: '#555', textAlign: 'center', borderTop: '1px solid #1a1a1a', paddingTop: 8 }}>
                Funding Payment = Position Size × Funding Rate &nbsp;·&nbsp; Current: {fmtPct(fundingRate)}/8h = {(fundingRate * 3 * 365).toFixed(1)}% p.a.
              </div>
            </div>
          </div>

          <div className="narrative">
            <span className="narr-tag" style={{ color: side === 'long' ? '#00d4aa' : '#ef4444' }}>
              {side.toUpperCase()}
            </span>
            <span className="narr-text">
              You are {side} {size} BTC at {fmt(entry)} with {leverage}x leverage. Margin posted: {fmt(margin)}.
              Liquidation at {fmt(liqPrice)} — a {((Math.abs(liqPrice - entry) / entry) * 100).toFixed(1)}% adverse move.
              Over {hours}h, you {side === 'long' ? 'pay' : 'receive'} {fmt(Math.abs(fundingPnl))} in funding ({fundingPeriods.toFixed(0)} intervals × {fmt(fundingPerInterval)}).
              At current price {fmt(currentPrice)}, total P&L is {fmt(totalPnl)} — ROE of {roe}% on margin.
            </span>
          </div>
        </div>
      </div>
    </>
  )
}
