import { useState, useRef, useEffect } from 'react'
import Chart from 'chart.js/auto'

const MONO = { family: "'Courier New', monospace", size: 10 }
const GRID = 'rgba(255,255,255,0.04)'
const TICK = '#555'
function fmt(n) { const abs = Math.abs(Math.round(n)); return (n < 0 ? '-$' : '$') + abs.toLocaleString() }

function cdf(x) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x))
  const d = 0.3989423 * Math.exp(-x * x / 2)
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.7814779 + t * (-1.8212560 + t * 1.3302744))))
  return x >= 0 ? 1 - p : p
}
function vanillaPrice(S, K, T, IV, type) {
  if (T <= 0) return type === 'call' ? Math.max(S - K, 0) : Math.max(K - S, 0)
  const sigma = IV / 100
  const d1 = (Math.log(S / K) + 0.5 * sigma * sigma * T) / (sigma * Math.sqrt(T))
  const d2 = d1 - sigma * Math.sqrt(T)
  if (type === 'call') return S * cdf(d1) - K * cdf(d2)
  return K * cdf(-d2) - S * cdf(-d1)
}

// Simplified barrier pricing: approximate KO discount based on barrier proximity
function barrierDiscount(S, barrier, T, IV, isKO) {
  const sigma = IV / 100
  const dist = Math.abs(Math.log(S / barrier)) / (sigma * Math.sqrt(T))
  // Probability of touching barrier (approximate)
  const pTouch = 2 * (1 - cdf(dist))
  return isKO ? Math.max(0.05, 1 - pTouch) : Math.max(0.05, pTouch)
}

export default function BarrierOptions() {
  const [barrierType, setBarrierType] = useState('KO')
  const [optType, setOptType] = useState('call')
  const [S, setS] = useState(100000)
  const [K, setK] = useState(105000)
  const [barrier, setBarrier] = useState(85000)
  const [T, setT] = useState(30)
  const [IV, setIV] = useState(70)
  const [qty, setQty] = useState(1)
  const [touched, setTouched] = useState(false)
  const [touchPrice, setTouchPrice] = useState(84000)
  const canvasRef = useRef(null)
  const chartRef = useRef(null)

  const Tyears = T / 365
  const vanilla = vanillaPrice(S, K, Tyears, IV, optType)
  const discount = barrierDiscount(S, barrier, Tyears, IV, barrierType === 'KO')
  const barrierPrice = vanilla * discount
  const saving = vanilla - barrierPrice

  // Scenario outcomes
  const isKO = barrierType === 'KO'
  const barrierTriggered = isKO
    ? (optType === 'call' ? touchPrice <= barrier : touchPrice >= barrier)
    : (optType === 'call' ? touchPrice <= barrier : touchPrice >= barrier)

  const koActive = isKO && touched && barrierTriggered
  const kiActive = !isKO && touched && barrierTriggered
  const optionAlive = isKO ? !koActive : kiActive

  useEffect(() => {
    if (!canvasRef.current) return
    if (chartRef.current) chartRef.current.destroy()
    const range = Array.from({ length: 60 }, (_, i) => S * 0.55 + i * (S * 0.9 / 59))

    const vanillaPayoff = range.map(s => ((optType === 'call' ? Math.max(s - K, 0) : Math.max(K - s, 0)) - vanilla) * qty)

    const barrierPayoff = range.map(s => {
      const intrinsic = optType === 'call' ? Math.max(s - K, 0) : Math.max(K - s, 0)
      if (isKO) {
        // KO: option is active if barrier not touched during life
        const triggered = optType === 'call' ? Math.min(...range.slice(0, range.indexOf(s) + 1)) <= barrier : false
        return (intrinsic - barrierPrice) * qty
      } else {
        return (intrinsic - barrierPrice) * qty
      }
    })

    chartRef.current = new Chart(canvasRef.current, {
      type: 'line',
      data: {
        labels: range.map(s => '$' + (s / 1000).toFixed(0) + 'k'),
        datasets: [
          { label: 'Vanilla P&L at expiry', data: vanillaPayoff, borderColor: '#555', borderWidth: 1.5, pointRadius: 0, tension: 0.1, borderDash: [5, 4], fill: false },
          { label: barrierType + ' ' + optType + ' P&L at expiry', data: barrierPayoff, borderColor: '#3b82f6', borderWidth: 2, pointRadius: 0, tension: 0.1, fill: false },
          { label: 'Break-even', data: range.map(() => 0), borderColor: '#333', borderWidth: 1, pointRadius: 0, fill: false },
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
  }, [barrierType, optType, S, K, barrier, T, IV, qty])

  return (
    <>
      <div className="panel-row cols-2">
        <div className="panel">
          <div className="panel-head">BARRIER PARAMETERS</div>
          <div className="panel-body">

            <div className="sec-head">BARRIER TYPE</div>
            <div className="scn-row cols-2" style={{ marginBottom: 10 }}>
              <button className={`scn-btn ${barrierType === 'KO' ? 'act-red' : ''}`} onClick={() => setBarrierType('KO')}>
                <span className="scn-tag c-red">KNOCK-OUT</span>
                <span className="scn-name">KO OPTION</span>
                <span className="scn-desc">Dies if barrier touched</span>
              </button>
              <button className={`scn-btn ${barrierType === 'KI' ? 'act-green' : ''}`} onClick={() => setBarrierType('KI')}>
                <span className="scn-tag c-green">KNOCK-IN</span>
                <span className="scn-name">KI OPTION</span>
                <span className="scn-desc">Lives only if touched</span>
              </button>
            </div>

            <div className="sec-head">OPTION TYPE</div>
            <div className="scn-row cols-2" style={{ marginBottom: 10 }}>
              <button className={`scn-btn ${optType === 'call' ? 'act-green' : ''}`} onClick={() => { setOptType('call'); setBarrier(85000) }}>
                <span className="scn-tag c-green">CALL</span>
                <span className="scn-name">CALL</span>
                <span className="scn-desc">Right to buy</span>
              </button>
              <button className={`scn-btn ${optType === 'put' ? 'act-red' : ''}`} onClick={() => { setOptType('put'); setBarrier(115000) }}>
                <span className="scn-tag c-red">PUT</span>
                <span className="scn-name">PUT</span>
                <span className="scn-desc">Right to sell</span>
              </button>
            </div>

            <div className="sec-head">INPUTS</div>
            <table className="ptable">
              <tbody>
                <tr><td className="pt-l">SPOT S</td><td><input className="pt-input" type="number" value={S} step={1000} onChange={e => setS(+e.target.value)} /></td><td className="pt-u">USD</td></tr>
                <tr><td className="pt-l">STRIKE K</td><td><input className="pt-input" type="number" value={K} step={1000} onChange={e => setK(+e.target.value)} /></td><td className="pt-u">USD</td></tr>
                <tr><td className={`pt-l ${barrierType === 'KO' ? 'red' : 'green'}`}>BARRIER</td><td><input className={`pt-input ${barrierType === 'KO' ? 'red' : ''}`} type="number" value={barrier} step={1000} onChange={e => setBarrier(+e.target.value)} /></td><td className="pt-u">USD</td></tr>
                <tr><td className="pt-l">EXPIRY T</td><td><input className="pt-input" type="number" value={T} step={1} onChange={e => setT(+e.target.value)} /></td><td className="pt-u">days</td></tr>
                <tr><td className="pt-l">IMPLIED VOL</td><td><input className="pt-input" type="number" value={IV} step={1} onChange={e => setIV(+e.target.value)} /></td><td className="pt-u">% IV</td></tr>
                <tr><td className="pt-l">QUANTITY</td><td><input className="pt-input" type="number" value={qty} step={0.1} onChange={e => setQty(+e.target.value)} /></td><td className="pt-u">BTC</td></tr>
              </tbody>
            </table>

            <div className="sec-head" style={{ marginTop: 12 }}>PRICING</div>
            <table className="ptable">
              <tbody>
                <tr><td className="pt-l">VANILLA PRICE</td><td className="pt-v c-muted">{fmt(vanilla)}</td><td className="pt-u">per BTC</td></tr>
                <tr><td className={`pt-l ${barrierType === 'KO' ? 'red' : 'green'}`}>{barrierType} PRICE</td><td className="pt-v c-amber">{fmt(barrierPrice)}</td><td className="pt-u">per BTC</td></tr>
                <tr><td className="pt-l green">SAVING</td><td className="pt-v c-green">{fmt(saving)}</td><td className="pt-u">vs vanilla</td></tr>
                <tr><td className="pt-l">DISCOUNT</td><td className="pt-v c-green">{((saving / vanilla) * 100).toFixed(1)}%</td><td className="pt-u">cheaper</td></tr>
                <tr><td className="pt-l">TOTAL COST</td><td className="pt-v c-amber">{fmt(barrierPrice * qty)}</td><td className="pt-u">for {qty} BTC</td></tr>
              </tbody>
            </table>

            <div className="sec-head" style={{ marginTop: 12 }}>BARRIER SCENARIO TEST</div>
            <table className="ptable">
              <tbody>
                <tr>
                  <td className="pt-l">TOUCHED?</td>
                  <td>
                    <select className="pt-select" value={touched ? 'yes' : 'no'} onChange={e => setTouched(e.target.value === 'yes')}>
                      <option value="no">NO — never touched</option>
                      <option value="yes">YES — touched during life</option>
                    </select>
                  </td>
                  <td className="pt-u"></td>
                </tr>
                {touched && <tr><td className="pt-l">TOUCH PRICE</td><td><input className="pt-input" type="number" value={touchPrice} step={1000} onChange={e => setTouchPrice(+e.target.value)} /></td><td className="pt-u">USD</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="metrics cols-3">
            <div className="metric a"><span className="m-label">{barrierType} PRICE</span><span className="m-val amber">{fmt(barrierPrice * qty)}</span></div>
            <div className="metric g"><span className="m-label">SAVING VS VANILLA</span><span className="m-val green">{fmt(saving * qty)}</span></div>
            <div className={`metric ${touched ? (isKO ? (barrierTriggered ? 'r' : 'g') : (barrierTriggered ? 'g' : 'r')) : 'b'}`}>
              <span className="m-label">OPTION STATUS</span>
              <span className={`m-val ${touched ? (optionAlive ? 'green' : 'red') : 'blue'}`}>
                {!touched ? 'ACTIVE' : optionAlive ? 'ACTIVE' : isKO ? 'KNOCKED OUT' : 'NOT YET ACTIVE'}
              </span>
            </div>
          </div>

          <div className="panel" style={{ flex: 1 }}>
            <div className="panel-head">
              <span>P&L DIAGRAM — {barrierType} {optType.toUpperCase()}</span>
              <span className="c-muted" style={{ fontSize: 10 }}>vs vanilla · barrier {fmt(barrier)}</span>
            </div>
            <div className="panel-body">
              <div className="chart-wrap" style={{ height: 260 }}>
                <canvas ref={canvasRef} role="img" aria-label="Barrier option P&L" />
              </div>
            </div>
          </div>

          <div className="narrative">
            <span className="narr-tag" style={{ color: barrierType === 'KO' ? '#ef4444' : '#00d4aa' }}>{barrierType}</span>
            <span className="narr-text">
              {isKO
                ? `You bought a KO ${optType} for ${fmt(barrierPrice * qty)} vs ${fmt(vanilla * qty)} for vanilla — saving ${fmt(saving * qty)} (${((saving / vanilla) * 100).toFixed(1)}%). The option is ACTIVE now. If BTC touches ${fmt(barrier)} at any point before expiry, the option instantly disappears — regardless of where BTC ends up. That's the risk you accepted for the cheaper premium.`
                : `You bought a KI ${optType} for ${fmt(barrierPrice * qty)} vs ${fmt(vanilla * qty)} for vanilla — saving ${fmt(saving * qty)} (${((saving / vanilla) * 100).toFixed(1)}%). The option does NOT exist yet. It only activates if BTC touches ${fmt(barrier)}. If the barrier is never touched, you lose your ${fmt(barrierPrice * qty)} premium and the option expires worthless — your hedge never turned on.`}
            </span>
          </div>

          <div className="panel">
            <div className="panel-head">KO + KI = VANILLA — THE KEY RELATIONSHIP</div>
            <div className="panel-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                <div style={{ textAlign: 'center', padding: '8px', background: '#111', border: '1px solid #1e1e1e' }}>
                  <div style={{ fontSize: 10, color: '#ef4444', marginBottom: 4 }}>KO {optType.toUpperCase()}</div>
                  <div style={{ fontSize: 14, color: '#f0f0f0' }}>{fmt(barrierPrice)}</div>
                  <div style={{ fontSize: 9, color: '#555' }}>barrier risk premium</div>
                </div>
                <div style={{ textAlign: 'center', padding: '8px', background: '#111', border: '1px solid #1e1e1e', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontSize: 18, color: '#555' }}>+</span>
                </div>
                <div style={{ textAlign: 'center', padding: '8px', background: '#111', border: '1px solid #1e1e1e' }}>
                  <div style={{ fontSize: 10, color: '#00d4aa', marginBottom: 4 }}>KI {optType.toUpperCase()}</div>
                  <div style={{ fontSize: 14, color: '#f0f0f0' }}>{fmt(vanilla - barrierPrice)}</div>
                  <div style={{ fontSize: 9, color: '#555' }}>activation premium</div>
                </div>
              </div>
              <div style={{ textAlign: 'center', marginTop: 8, fontSize: 11, color: '#888', borderTop: '1px solid #1e1e1e', paddingTop: 8 }}>
                = VANILLA {optType.toUpperCase()} &nbsp;{fmt(vanilla)} &nbsp;·&nbsp; they are two halves of the same option split by the barrier
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
