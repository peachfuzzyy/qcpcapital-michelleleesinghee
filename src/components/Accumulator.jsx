import { useState, useRef, useEffect } from 'react'
import Chart from 'chart.js/auto'

const MONO = { family: "'Courier New', monospace", size: 10 }
const GRID = 'rgba(255,255,255,0.04)'
const TICK = '#555'

function fmt(n) {
  const abs = Math.abs(Math.round(n))
  return (n < 0 ? '-$' : '$') + abs.toLocaleString()
}
function fmtK(n) {
  if (Math.abs(n) >= 1000000) return (n < 0 ? '-$' : '$') + (Math.abs(n) / 1000000).toFixed(2) + 'M'
  if (Math.abs(n) >= 1000) return (n < 0 ? '-$' : '$') + (Math.abs(n) / 1000).toFixed(1) + 'K'
  return fmt(n)
}

function generatePath(scenario, { spot, duration, ko, db }) {
  const prices = [spot]
  const ed = Math.floor(duration * 0.22)
  for (let d = 1; d <= duration; d++) {
    const p = prices[d - 1]
    if (scenario === 'A') {
      // stays in normal zone, gentle oscillation between barriers
      prices.push(Math.max(db + 2000, Math.min(ko - 2000,
        p + Math.sin(d / 8) * 2000 + Math.cos(d / 12) * 1500
      )))
    } else if (scenario === 'B') {
      // rallies through KO
      prices.push(d <= ed ? p + ((ko - spot) / ed) * 1.15 : ko + 2000)
    } else {
      // crashes through doubling barrier
      prices.push(d <= ed ? p + ((db - 15000 - spot) / ed) : Math.max(db - 25000, p - 200))
    }
  }
  return prices
}

function simulate(prices, { strike, qty, duration, ko, db }) {
  let active = true
  let koDay = null
  let doubling = false
  let doublingDay = null
  let cum = 0
  const pnl = [0]
  const zones = []

  for (let d = 1; d <= duration; d++) {
    if (!active) {
      pnl.push(cum)
      zones.push('term')
      continue
    }
    const s = prices[d]

    // knock-out: contract terminates
    if (s >= ko) {
      active = false
      koDay = d
      pnl.push(cum)
      zones.push('ko')
      continue
    }

    // doubling clause activates
    if (s <= db && !doubling) {
      doubling = true
      doublingDay = d
    }

    const q = doubling ? qty * 2 : qty
    // client buys at strike (below spot) — saving = (spot - strike) * qty per day
    // but spot here is the current market price s
    // client accumulates BTC at strike price, so daily P&L = q * (s - strike)
    // if s > strike: positive (they bought cheap)
    // if s < strike and doubling: large negative (forced to buy at strike above market)
    cum += q * (s - strike)
    pnl.push(cum)
    zones.push(doubling ? 'dbl' : 'norm')
  }

  return { pnl, zones, koDay, doublingDay, final: cum }
}

const SCNS = {
  A: { label: 'SCN-A', name: 'CALM MARKET', desc: 'BTC holds normal zone', color: '#00d4aa', cls: 'act-green' },
  B: { label: 'SCN-B', name: 'RALLY + KO', desc: 'Knock-out triggered', color: '#f59e0b', cls: 'act-amber' },
  C: { label: 'SCN-C', name: 'CRASH + DBL', desc: 'Doubling activated', color: '#ef4444', cls: 'act-red' },
}

export default function Accumulator() {
  const [inp, setInp] = useState({
    spot: 100000, strike: 97000, qty: 0.1, duration: 90, ko: 110000, db: 85000
  })
  const [scn, setScn] = useState(null)
  const [res, setRes] = useState(null)

  const priceRef = useRef(null)
  const pnlRef = useRef(null)
  const zoneRef = useRef(null)
  const pC = useRef(null)
  const lC = useRef(null)
  const zC = useRef(null)

  function upd(k, v) { setInp(p => ({ ...p, [k]: parseFloat(v) || 0 })) }

  function run(s) {
    setScn(s)
    const prices = generatePath(s, inp)
    const result = simulate(prices, inp)
    setRes({ ...result, prices })
  }

  // theoretical max saving if contract runs full duration in normal zone
  const maxSaving = (inp.spot - inp.strike) * inp.qty * inp.duration
  const discount = (((inp.spot - inp.strike) / inp.spot) * 100).toFixed(2)
  const dailySaving = (inp.spot - inp.strike) * inp.qty

  // displayed final P&L:
  // SCN-A: use maxSaving (theoretical, since path stays in normal zone)
  // SCN-B: use res.final (partial accumulation until KO day)
  // SCN-C: use res.final (includes doubled losses)
  const displayPnl = res
    ? (scn === 'A' ? maxSaving : res.final)
    : 0

  useEffect(() => {
    if (!res) return
    const { prices, pnl, zones } = res
    const labels = Array.from({ length: inp.duration + 1 }, (_, i) =>
      i % 15 === 0 ? 'D' + i : ''
    )

    if (pC.current) pC.current.destroy()
    if (lC.current) lC.current.destroy()
    if (zC.current) zC.current.destroy()

    pC.current = new Chart(priceRef.current, {
      type: 'line',
      data: {
        labels,
        datasets: [
          { label: 'BTC/USD', data: prices, borderColor: '#3b82f6', borderWidth: 2, pointRadius: 0, tension: 0.3, fill: false },
          { label: 'KO ' + fmt(inp.ko), data: Array(prices.length).fill(inp.ko), borderColor: '#f59e0b', borderWidth: 1, borderDash: [5, 4], pointRadius: 0, fill: false },
          { label: 'DBL ' + fmt(inp.db), data: Array(prices.length).fill(inp.db), borderColor: '#ef4444', borderWidth: 1, borderDash: [5, 4], pointRadius: 0, fill: false },
          { label: 'STK ' + fmt(inp.strike), data: Array(prices.length).fill(inp.strike), borderColor: '#00d4aa', borderWidth: 1, borderDash: [5, 4], pointRadius: 0, fill: false },
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false, animation: { duration: 400 },
        plugins: {
          legend: { display: true, position: 'bottom', labels: { color: '#666', font: MONO, boxWidth: 16, padding: 8 } }
        },
        scales: {
          x: { ticks: { color: TICK, font: MONO }, grid: { color: GRID } },
          y: { ticks: { color: TICK, font: MONO, callback: v => '$' + (v / 1000).toFixed(0) + 'k' }, grid: { color: GRID } }
        },
      },
    })

    // for P&L chart in SCN-A use theoretical flat line based on maxSaving
    const pnlData = scn === 'A'
      ? Array.from({ length: inp.duration + 1 }, (_, i) => dailySaving * i)
      : pnl

    lC.current = new Chart(pnlRef.current, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'P&L', data: pnlData, borderWidth: 2, pointRadius: 0, tension: 0.3,
            fill: { target: { value: 0 }, above: 'rgba(0,212,170,.1)', below: 'rgba(239,68,68,.1)' },
            segment: { borderColor: ctx => ctx.p1.parsed.y < 0 ? '#ef4444' : '#00d4aa' }
          },
          { data: Array(pnlData.length).fill(0), borderColor: 'rgba(255,255,255,.1)', borderWidth: 1, pointRadius: 0, fill: false },
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false, animation: { duration: 400 },
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: TICK, font: MONO }, grid: { color: GRID } },
          y: { ticks: { color: TICK, font: MONO, callback: v => (v < 0 ? '-$' : '$') + Math.abs(v / 1000).toFixed(0) + 'k' }, grid: { color: GRID } }
        },
      },
    })

    const counts = ['norm', 'dbl', 'ko', 'term'].map(z => zones.filter(x => x === z).length)
    zC.current = new Chart(zoneRef.current, {
      type: 'bar',
      data: {
        labels: ['NORMAL', 'DOUBLING', 'KO', 'TERM'],
        datasets: [{
          data: counts,
          backgroundColor: ['rgba(0,212,170,.5)', 'rgba(239,68,68,.5)', 'rgba(245,158,11,.5)', 'rgba(80,80,80,.5)'],
          borderColor: ['#00d4aa', '#ef4444', '#f59e0b', '#555'],
          borderWidth: 1
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false, animation: { duration: 400 },
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: TICK, font: MONO }, grid: { display: false } },
          y: { ticks: { color: TICK, font: MONO }, grid: { color: GRID } }
        },
      },
    })
  }, [res])

  return (
    <>
      <div className="panel-row cols-2">

        {/* LEFT: parameters */}
        <div className="panel">
          <div className="panel-head">CONTRACT PARAMETERS</div>
          <div className="panel-body">
            <div className="sec-head">INPUTS</div>
            <table className="ptable">
              <tbody>
                <tr>
                  <td className="pt-l">SPOT S₀</td>
                  <td><input className="pt-input" type="number" value={inp.spot} step={1000} onChange={e => upd('spot', e.target.value)} /></td>
                  <td className="pt-u">USD</td>
                </tr>
                <tr>
                  <td className="pt-l">STRIKE K</td>
                  <td><input className="pt-input" type="number" value={inp.strike} step={1000} onChange={e => upd('strike', e.target.value)} /></td>
                  <td className="pt-u">USD</td>
                </tr>
                <tr>
                  <td className="pt-l">DISCOUNT</td>
                  <td className="pt-v c-green">{discount}%</td>
                  <td className="pt-u">daily</td>
                </tr>
                <tr>
                  <td className="pt-l">QTY Q</td>
                  <td><input className="pt-input" type="number" value={inp.qty} step={0.01} onChange={e => upd('qty', e.target.value)} /></td>
                  <td className="pt-u">BTC/day</td>
                </tr>
                <tr>
                  <td className="pt-l">DURATION T</td>
                  <td><input className="pt-input" type="number" value={inp.duration} step={1} onChange={e => upd('duration', e.target.value)} /></td>
                  <td className="pt-u">days</td>
                </tr>
              </tbody>
            </table>

            <div className="sec-head" style={{ marginTop: 12 }}>BARRIER LEVELS</div>
            <table className="ptable">
              <tbody>
                <tr>
                  <td className="pt-l amber">KNOCK-OUT</td>
                  <td><input className="pt-input amber" type="number" value={inp.ko} step={1000} onChange={e => upd('ko', e.target.value)} /></td>
                  <td className="pt-u">USD</td>
                </tr>
                <tr>
                  <td className="pt-l red">DOUBLING</td>
                  <td><input className="pt-input red" type="number" value={inp.db} step={1000} onChange={e => upd('db', e.target.value)} /></td>
                  <td className="pt-u">USD</td>
                </tr>
              </tbody>
            </table>

            <div className="sec-head" style={{ marginTop: 12 }}>SUMMARY</div>
            <table className="ptable">
              <tbody>
                <tr>
                  <td className="pt-l">MAX SAVING</td>
                  <td className="pt-v c-green">{fmtK(maxSaving)}</td>
                  <td className="pt-u"></td>
                </tr>
                <tr>
                  <td className="pt-l">TOTAL BTC</td>
                  <td className="pt-v">{(inp.qty * inp.duration).toFixed(2)} BTC</td>
                  <td className="pt-u"></td>
                </tr>
                <tr>
                  <td className="pt-l">DAILY SAVING</td>
                  <td className="pt-v c-green">{fmt(dailySaving)}</td>
                  <td className="pt-u"></td>
                </tr>
                <tr>
                  <td className="pt-l">MAX DBL LOSS</td>
                  <td className="pt-v c-red">−{fmt((inp.strike - inp.db) * inp.qty * 2)}/day</td>
                  <td className="pt-u"></td>
                </tr>
              </tbody>
            </table>

            <div className="sec-head" style={{ marginTop: 12 }}>ZONE MAP</div>
            <div className="zone-stack">
              <div className="zs amber">
                <span className="zs-label">▲ KO ZONE</span>
                <span className="zs-price">S &gt; {fmt(inp.ko)}</span>
                <span className="zs-note">terminates</span>
              </div>
              <div className="zs green">
                <span className="zs-label">● NORMAL</span>
                <span className="zs-price">{fmt(inp.db)}–{fmt(inp.ko)}</span>
                <span className="zs-note">{inp.qty} BTC/day</span>
              </div>
              <div className="zs red">
                <span className="zs-label">▼ DOUBLING</span>
                <span className="zs-price">S &lt; {fmt(inp.db)}</span>
                <span className="zs-note">{(inp.qty * 2).toFixed(2)} BTC/day</span>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: scenarios + charts */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>

          <div className="scn-row cols-3">
            {['A', 'B', 'C'].map(s => (
              <button key={s} className={`scn-btn ${scn === s ? SCNS[s].cls : ''}`} onClick={() => run(s)}>
                <span className="scn-tag" style={{ color: SCNS[s].color }}>{SCNS[s].label}</span>
                <span className="scn-name">{SCNS[s].name}</span>
                <span className="scn-desc">{SCNS[s].desc}</span>
              </button>
            ))}
          </div>

          {res && (
            <div className="metrics cols-4">
              <div className={`metric ${displayPnl < 0 ? 'r' : 'g'}`}>
                <span className="m-label">FINAL P&L</span>
                <span className={`m-val ${displayPnl < 0 ? 'red' : 'green'}`}>{fmtK(displayPnl)}</span>
              </div>
              <div className="metric">
                <span className="m-label">CONTRACT END</span>
                <span className="m-val">{res.koDay ? 'DAY ' + res.koDay : 'DAY ' + inp.duration}</span>
              </div>
              <div className={`metric ${res.doublingDay ? 'r' : ''}`}>
                <span className="m-label">DOUBLING</span>
                <span className={`m-val ${res.doublingDay ? 'red' : ''}`}>
                  {res.doublingDay ? 'DAY ' + res.doublingDay : 'N/A'}
                </span>
              </div>
              <div className="metric g">
                <span className="m-label">NORMAL DAYS</span>
                <span className="m-val green">{res.zones.filter(z => z === 'norm').length}</span>
              </div>
            </div>
          )}

          <div className="panel" style={{ flex: 'none' }}>
            <div className="panel-head">
              <span>BTC/USD PRICE PATH</span>
              {scn && <span style={{ color: SCNS[scn].color, fontSize: 10 }}>{SCNS[scn].name}</span>}
            </div>
            <div className="panel-body">
              <div className="chart-wrap" style={{ height: 180 }}>
                {!res
                  ? <div className="chart-empty">SELECT SCENARIO</div>
                  : <canvas ref={priceRef} role="img" aria-label="Price path" />
                }
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="panel">
              <div className="panel-head">CUMULATIVE P&L</div>
              <div className="panel-body">
                <div className="chart-wrap" style={{ height: 150 }}>
                  {!res ? <div className="chart-empty">—</div> : <canvas ref={pnlRef} role="img" aria-label="P&L" />}
                </div>
              </div>
            </div>
            <div className="panel">
              <div className="panel-head">ZONE DISTRIBUTION</div>
              <div className="panel-body">
                <div className="chart-wrap" style={{ height: 150 }}>
                  {!res ? <div className="chart-empty">—</div> : <canvas ref={zoneRef} role="img" aria-label="Zones" />}
                </div>
              </div>
            </div>
          </div>

          {res && scn && (
            <div className="narrative">
              <span className="narr-tag" style={{ color: SCNS[scn].color }}>{SCNS[scn].label}</span>
              <span className="narr-text">
                {scn === 'A' && `BTC holds normal zone all ${inp.duration} days. ${(inp.qty * inp.duration).toFixed(1)} BTC accumulated at ${fmt(inp.strike)}/BTC. Total saving vs spot: ${fmtK(maxSaving)}.`}
                {scn === 'B' && `BTC rallies through KO barrier ${fmt(inp.ko)} on day ${res.koDay}. Contract terminates. ${(inp.qty * (res.koDay || 0)).toFixed(2)} BTC accumulated. Remaining ${inp.duration - (res.koDay || 0)} days cancelled. P&L: ${fmtK(displayPnl)}.`}
                {scn === 'C' && `BTC crashes through doubling barrier ${fmt(inp.db)} on day ${res.doublingDay}. Obligation doubles: ${inp.qty} → ${(inp.qty * 2).toFixed(2)} BTC/day at ${fmt(inp.strike)}. Final P&L: ${fmtK(displayPnl)}.`}
              </span>
            </div>
          )}

        </div>
      </div>
    </>
  )
}
