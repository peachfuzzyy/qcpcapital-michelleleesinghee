import { useState, useEffect } from 'react'
import './App.css'
import Nav from './components/Nav.jsx'
import Dashboard from './components/Dashboard.jsx'
import DCP from './components/DCP.jsx'
import Accumulator from './components/Accumulator.jsx'
import VanillaOptions from './components/VanillaOptions.jsx'
import BarrierOptions from './components/BarrierOptions.jsx'
import PerpSimulator from './components/PerpSimulator.jsx'

const PAGES = {
  dashboard: { label: 'DASHBOARD', formula: 'QCP CAPITAL — STRUCTURED PRODUCTS SUITE — BTC/USD' },
  dcp: { label: 'DCP', formula: 'DCP = Cash Deposit + Short Option  ·  Yield = Premium / Principal × (365/T) × 100' },
  accumulator: { label: 'ACCUMULATOR', formula: 'ACCUM = Σ(daily short puts)  ·  Max Gain = (S₀−K)×Q×T  ·  Max Loss = (K−S_floor)×2Q×T_rem' },
  vanilla: { label: 'VANILLA OPTIONS', formula: 'Option Price = f(S, K, T, IV)  ·  Call: max(S−K, 0)  ·  Put: max(K−S, 0)' },
  barrier: { label: 'BARRIER OPTIONS', formula: 'KO = Vanilla × Survival(barrier)  ·  KI = Vanilla × Activation(barrier)  ·  KO + KI = Vanilla' },
  perp: { label: 'PERP SIMULATOR', formula: 'Funding P&L = Position × Funding Rate  ·  Liq Price (Long) = Entry × (1 − 1/Leverage)' },
}

export default function App() {
  const [page, setPage] = useState('dashboard')
  const [time, setTime] = useState(new Date())
  useEffect(() => { const t = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(t) }, [])

  const current = PAGES[page]

  return (
    <div className="suite">
      <div className="topbar">
        <div className="tb-left">
          <span className="tb-logo">▶ QCP</span>
          <span className="tb-sep">|</span>
          <span className="tb-title">STRUCTURED PRODUCTS SUITE</span>
          <span className="tb-sep">|</span>
          <span className="tb-sub">{current.label}</span>
        </div>
        <div className="tb-right">
          <span className="tb-attr">PREPARED FOR <span>QCP CAPITAL</span> — ELBERT</span>
          <span className="tb-sep">|</span>
          <span className="tb-dot" />
          <span className="tb-time">{time.toLocaleTimeString('en-SG', { hour12: false })} SGT</span>
        </div>
      </div>

      <div className="fbar">
        <span className="fbar-label">MODEL</span>
        <span className="fbar-val">{current.formula}</span>
      </div>

      <div className="main-layout">
        <Nav page={page} setPage={setPage} />
        <div className="content">
          {page === 'dashboard'   && <Dashboard setPage={setPage} />}
          {page === 'dcp'         && <DCP />}
          {page === 'accumulator' && <Accumulator />}
          {page === 'vanilla'     && <VanillaOptions />}
          {page === 'barrier'     && <BarrierOptions />}
          {page === 'perp'        && <PerpSimulator />}
        </div>
      </div>

      <div className="statusbar">
        <span className="sb-green">● LIVE</span>
        <span className="sb-sep">|</span>
        <span>QCP SUITE v1.0</span>
        <span className="sb-sep">|</span>
        <span>UNDERLYING: BTC/USD</span>
        <span className="sb-sep">|</span>
        <span>OTC DESK: STRUCTURED PRODUCTS</span>
        <span className="sb-right">PREPARED FOR QCP CAPITAL — ELBERT</span>
      </div>
    </div>
  )
}
