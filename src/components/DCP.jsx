import { useState, useRef, useEffect } from 'react'
import Chart from 'chart.js/auto'

const MONO = { family: "'Courier New', monospace", size: 10 }
const GRID = 'rgba(255,255,255,0.04)'
const TICK = '#555'

function fmt(n) {
  const abs = Math.abs(Math.round(n))
  return (n < 0 ? '-$' : '$') + abs.toLocaleString()
}

function annualYield(premium, principal, days) {
  return ((premium / principal) * (365 / days) * 100).toFixed(2)
}

export default function DCP() {
  const [version, setVersion] = useState('call') // call = short call, put = short put
  const [principal, setPrincipal] = useState(100000)
  const [spot, setSpot] = useState(100000)
  const [strike, setStrike] = useState(105000)
  const [premium, setPremium] = useState(767)
  const [days, setDays] = useState(7)
  const [expiry, setExpiry] = useState(102000)
  const canvasRef = useRef(null)
  const chartRef = useRef(null)

  const yld = annualYield(premium, principal, days)
  const btcAmount = (principal + premium) / strike

  // Scenario A: expires safe
  const safeReturn = principal + premium
  // Scenario B: expires breached
  const btcValue = btcAmount * expiry
  const missedUpside = version === 'call'
    ? Math.max(0, (expiry - strike) * btcAmount)
    : Math.max(0, (strike - expiry) * btcAmount)

  useEffect(() => {
    if (!canvasRef.current) return
    if (chartRef.current) chartRef.current.destroy()

    // Build payoff curve
    const range = version === 'call'
      ? Array.from({ length: 60 }, (_, i) => spot * 0.7 + i * (spot * 0.9 / 59))
      : Array.from({ length: 60 }, (_, i) => spot * 0.5 + i * (spot * 1.0 / 59))

    const payoff = range.map(s => {
      if (version === 'call') {
        // If s < strike: get back principal + premium in USDT
        if (s <= strike) return principal + premium
        // If s > strike: get back (principal+premium)/strike BTC, worth s each
        return ((principal + premium) / strike) * s
      } else {
        // short put: if s > strike, get back full USDT
        if (s >= strike) return principal + premium
        // if s < strike: receive BTC at strike, worth less
        return ((principal + premium) / strike) * s
      }
    })

    const breakeven = range.map(() => principal)
    const strikeLine = range.map(() => principal + premium)

    chartRef.current = new Chart(canvasRef.current, {
      type: 'line',
      data: {
        labels: range.map(s => '$' + (s / 1000).toFixed(0) + 'k'),
        datasets: [
          { label: 'Client Return ($)', data: payoff, borderColor: '#3b82f6', borderWidth: 2, pointRadius: 0, tension: 0.2, fill: false },
          { label: 'Principal', data: breakeven, borderColor: '#555', borderWidth: 1, borderDash: [4, 3], pointRadius: 0, fill: false },
          { label: 'Principal + Premium', data: strikeLine, borderColor: '#00d4aa', borderWidth: 1, borderDash: [4, 3], pointRadius: 0, fill: false },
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
          y: { ticks: { color: TICK, font: MONO, callback: v => '$' + (v / 1000).toFixed(0) + 'k' }, grid: { color: GRID } },
        },
      },
    })
  }, [version, principal, spot, strike, premium, days])

  return (
    <>
      <div className="panel-row cols-2">

        {/* LEFT — inputs */}
        <div className="panel">
          <div className="panel-head">CONTRACT PARAMETERS</div>
          <div className="panel-body">

            <div className="sec-head">VERSION</div>
            <div className="scn-row cols-2" style={{ marginBottom: 12 }}>
              <button className={`scn-btn ${version === 'call' ? 'act-amber' : ''}`} onClick={() => { setVersion('call'); setStrike(105000) }}>
                <span className="scn-tag c-amber">SHORT CALL</span>
                <span className="scn-name">VERSION 1</span>
                <span className="scn-desc">Miss rally above K</span>
              </button>
              <button className={`scn-btn ${version === 'put' ? 'act-red' : ''}`} onClick={() => { setVersion('put'); setStrike(95000) }}>
                <span className="scn-tag c-red">SHORT PUT</span>
                <span className="scn-name">VERSION 2</span>
                <span className="scn-desc">Receive BTC if crash</span>
              </button>
            </div>

            <div className="sec-head">INPUTS</div>
            <table className="ptable">
              <tbody>
                <tr><td className="pt-l">PRINCIPAL</td><td><input className="pt-input" type="number" value={principal} step={10000} onChange={e => setPrincipal(+e.target.value)} /></td><td className="pt-u">USDT</td></tr>
                <tr><td className="pt-l">SPOT S₀</td><td><input className="pt-input" type="number" value={spot} step={1000} onChange={e => setSpot(+e.target.value)} /></td><td className="pt-u">USD</td></tr>
                <tr><td className={`pt-l ${version === 'call' ? 'amber' : 'red'}`}>STRIKE K</td><td><input className={`pt-input ${version === 'call' ? 'amber' : 'red'}`} type="number" value={strike} step={1000} onChange={e => setStrike(+e.target.value)} /></td><td className="pt-u">USD</td></tr>
                <tr><td className="pt-l">PREMIUM</td><td><input className="pt-input" type="number" value={premium} step={100} onChange={e => setPremium(+e.target.value)} /></td><td className="pt-u">USDT</td></tr>
                <tr><td className="pt-l">DURATION T</td><td><input className="pt-input" type="number" value={days} step={1} onChange={e => setDays(+e.target.value)} /></td><td className="pt-u">days</td></tr>
                <tr><td className="pt-l">EXPIRY PRICE</td><td><input className="pt-input" type="number" value={expiry} step={1000} onChange={e => setExpiry(+e.target.value)} /></td><td className="pt-u">USD</td></tr>
              </tbody>
            </table>

            <div className="sec-head" style={{ marginTop: 12 }}>DERIVED</div>
            <table className="ptable">
              <tbody>
                <tr><td className="pt-l">ANNUAL YIELD</td><td className="pt-v c-amber">{yld}%</td><td className="pt-u">p.a.</td></tr>
                <tr><td className="pt-l">BTC RECEIVED</td><td className="pt-v">{btcAmount.toFixed(4)}</td><td className="pt-u">BTC</td></tr>
                <tr><td className="pt-l">BTC VALUE</td><td className="pt-v">{fmt(btcValue)}</td><td className="pt-u">at expiry</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* RIGHT — results + chart */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>

          <div className="metrics cols-3">
            <div className="metric g">
              <span className="m-label">SCENARIO A — SAFE</span>
              <span className="m-val green">{fmt(safeReturn)}</span>
            </div>
            <div className={`metric ${version === 'call' ? 'a' : 'r'}`}>
              <span className="m-label">SCENARIO B — BREACHED</span>
              <span className={`m-val ${version === 'call' ? 'amber' : 'red'}`}>{fmt(btcValue)}</span>
            </div>
            <div className="metric r">
              <span className="m-label">{version === 'call' ? 'MISSED UPSIDE' : 'CAPITAL LOSS'}</span>
              <span className="m-val red">−{fmt(missedUpside)}</span>
            </div>
          </div>

          <div className="panel" style={{ flex: 1 }}>
            <div className="panel-head">
              <span>CLIENT RETURN PAYOFF — {version === 'call' ? 'SHORT CALL' : 'SHORT PUT'}</span>
              <span className="c-muted" style={{ fontSize: 10 }}>at expiry vs BTC price</span>
            </div>
            <div className="panel-body">
              <div className="chart-wrap" style={{ height: 240 }}>
                <canvas ref={canvasRef} role="img" aria-label="DCP payoff diagram" />
              </div>
            </div>
          </div>

          <div className="narrative">
            <span className="narr-tag" style={{ color: version === 'call' ? '#f59e0b' : '#ef4444' }}>
              {version === 'call' ? 'SHORT CALL' : 'SHORT PUT'}
            </span>
            <span className="narr-text">
              {version === 'call'
                ? `You deposit ${fmt(principal)} USDT for ${days} days and collect ${fmt(premium)} premium (${yld}% annualised). If BTC stays below ${fmt(strike)} at expiry, you receive ${fmt(safeReturn)} USDT. If BTC is above ${fmt(strike)}, you receive ${btcAmount.toFixed(4)} BTC — missing the rally above the strike. At ${fmt(expiry)}, your BTC is worth ${fmt(btcValue)}, and you gave up ${fmt(missedUpside)} of upside to QCP.`
                : `You deposit ${fmt(principal)} USDT for ${days} days and collect ${fmt(premium)} premium (${yld}% annualised). If BTC stays above ${fmt(strike)} at expiry, you receive ${fmt(safeReturn)} USDT. If BTC is below ${fmt(strike)}, you receive ${btcAmount.toFixed(4)} BTC at the strike rate. At expiry price ${fmt(expiry)}, that BTC is worth ${fmt(btcValue)}, a capital loss of ${fmt(missedUpside)}.`}
            </span>
          </div>

        </div>
      </div>
    </>
  )
}
