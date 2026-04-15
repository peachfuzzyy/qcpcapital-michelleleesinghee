const CARDS = [
  {
    id: 'dcp',
    tag: 'YIELD PRODUCT',
    name: 'DUAL CURRENCY',
    type: 'c-amber',
    typeLabel: 'Short Call / Short Put',
    desc: 'Client deposits USDT and earns yield by selling QCP an option. If BTC crosses strike at expiry, they receive the other currency.',
    formula: 'Yield = Call Premium / Principal × (365/T) × 100',
    risk: 'Conversion risk at expiry',
  },
  {
    id: 'accumulator',
    tag: 'YIELD PRODUCT',
    name: 'ACCUMULATOR',
    type: 'c-red',
    typeLabel: 'Daily Short Put Series',
    desc: 'Client accumulates BTC daily at a discount. Knock-out barrier terminates early. Doubling barrier doubles daily obligation.',
    formula: 'Max Loss = (K − S_floor) × 2Q × T_remaining',
    risk: 'Doubling clause in crash',
  },
  {
    id: 'vanilla',
    tag: 'OPTIONS',
    name: 'VANILLA OPTIONS',
    type: 'c-green',
    typeLabel: 'Call & Put',
    desc: 'Standard options giving the right to buy (call) or sell (put) BTC at a fixed strike. Premium priced off implied volatility.',
    formula: 'Price = f(S, K, T, IV)  ·  Intrinsic + Time Value',
    risk: 'Premium at risk for buyer',
  },
  {
    id: 'barrier',
    tag: 'OPTIONS',
    name: 'BARRIER OPTIONS',
    type: 'c-blue',
    typeLabel: 'Knock-Out / Knock-In',
    desc: 'Cheaper than vanilla. KO disappears if barrier is touched. KI activates only when barrier is touched. KO + KI = Vanilla.',
    formula: 'KO Price < Vanilla  ·  KI Price < Vanilla',
    risk: 'KO: brief wick kills trade',
  },
  {
    id: 'perp',
    tag: 'HEDGING',
    name: 'PERP SIMULATOR',
    type: 'c-amber',
    typeLabel: 'Perpetual Futures',
    desc: 'No expiry futures contract. Funding rate keeps price anchored to spot. QCP uses perps to delta hedge structured product books.',
    formula: 'Funding P&L = Position × Rate  ·  Liq = Entry × (1 − 1/Lev)',
    risk: 'Funding cost + liquidation',
  },
];

export default function Dashboard({ setPage }) {
  return (
    <>
      <div className="panel">
        <div className="panel-head">
          <span>CANDIDATE PROFILE — MICHELLE LEE SING HEE</span>
          <span style={{ color: '#f59e0b', fontSize: 10 }}>
            PREPARED FOR QCP CAPITAL — ELBERT
          </span>
        </div>
        <div
          className="panel-body"
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            gap: 20,
          }}
        >
          <div>
            <div
              style={{
                fontSize: 9,
                color: '#f59e0b',
                letterSpacing: '1.2px',
                marginBottom: 8,
                borderBottom: '1px solid #1e1e1e',
                paddingBottom: 4,
              }}
            >
              BACKGROUND
            </div>
            <p style={{ fontSize: 11, color: '#bbb', lineHeight: 2.0 }}>
              Equity Trader at{' '}
              <span style={{ color: '#fff' }}>Oasis Asia Capital</span>,
              executing discretionary and quant strategies across SG, HK, TH and
              US markets. Direct collaboration with CIO on order flow, macro,
              and execution.
            </p>
            <p
              style={{
                fontSize: 11,
                color: '#bbb',
                lineHeight: 2.0,
                marginTop: 8,
              }}
            >
              Ex-national athlete —{' '}
              <span style={{ color: '#00d4aa' }}>Ranked #3, 7× Champion</span>.
              BSc Economics (Honours), NTU.
            </p>
            <div
              style={{
                marginTop: 12,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              {[
                ['Minite & To Be Filmed', '$130K profit', '4 Years'],
                ['Lara Boulangerie', '$120K profit', '1 Year'],
                ['NQ1! CFD', '200K profit', '3 Months'],
              ].map(([co, result, period]) => (
                <div
                  key={co}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    borderBottom: '1px solid #141414',
                    paddingBottom: 5,
                  }}
                >
                  <span style={{ fontSize: 10, color: '#555', minWidth: 140 }}>
                    {co}
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      color: '#00d4aa',
                      fontWeight: 'bold',
                      flex: 1,
                    }}
                  >
                    {result}
                  </span>
                  <span style={{ fontSize: 10, color: '#444' }}>{period}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div
              style={{
                fontSize: 9,
                color: '#f59e0b',
                letterSpacing: '1.2px',
                marginBottom: 8,
                borderBottom: '1px solid #1e1e1e',
                paddingBottom: 4,
              }}
            >
              TRADING TRACK RECORD
            </div>

            {/* Headline numbers */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 8,
                marginBottom: 10,
              }}
            >
              <div
                style={{
                  background: 'rgba(0,212,170,0.06)',
                  border: '1px solid rgba(0,212,170,0.2)',
                  padding: '10px 12px',
                }}
              >
                <div
                  style={{
                    fontSize: 9,
                    color: '#555',
                    letterSpacing: '0.5px',
                    marginBottom: 4,
                  }}
                >
                  PORTFOLIO SIZE
                </div>
                <div
                  style={{
                    fontSize: 20,
                    color: '#00d4aa',
                    fontWeight: 'bold',
                    letterSpacing: '-0.5px',
                  }}
                >
                  $200K
                </div>
                <div style={{ fontSize: 9, color: '#555', marginTop: 2 }}>
                  personal capital
                </div>
              </div>
              <div
                style={{
                  background: 'rgba(245,158,11,0.06)',
                  border: '1px solid rgba(245,158,11,0.2)',
                  padding: '10px 12px',
                }}
              >
                <div
                  style={{
                    fontSize: 9,
                    color: '#555',
                    letterSpacing: '0.5px',
                    marginBottom: 4,
                  }}
                >
                  NOTIONAL EXPOSURE
                </div>
                <div
                  style={{
                    fontSize: 20,
                    color: '#f59e0b',
                    fontWeight: 'bold',
                    letterSpacing: '-0.5px',
                  }}
                >
                  $20M
                </div>
                <div style={{ fontSize: 9, color: '#555', marginTop: 2 }}>
                  1:100 leverage · USTEC
                </div>
              </div>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tbody>
                {[
                  ['NQ1! CFD strategy', '200% in 3 months'],
                  ['AAPL / META options', '1,000% ROI (2025)'],
                  ['TSLA options', '1,900% gain (2025)'],
                  ['Capital compound', '400% (H2 2022)'],
                  ['XAUUSD discretionary', '80%+ win rate, 1:5 RR'],
                ].map(([label, val]) => (
                  <tr key={label} style={{ borderBottom: '1px solid #141414' }}>
                    <td
                      style={{ color: '#888', padding: '5px 0', fontSize: 10 }}
                    >
                      {label}
                    </td>
                    <td
                      style={{
                        color: '#00d4aa',
                        textAlign: 'right',
                        padding: '5px 0',
                        fontSize: 10,
                        fontWeight: 'bold',
                      }}
                    >
                      {val}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <div
              style={{
                fontSize: 9,
                color: '#f59e0b',
                letterSpacing: '1.2px',
                marginBottom: 8,
                borderBottom: '1px solid #1e1e1e',
                paddingBottom: 4,
              }}
            >
              TECHNICAL STACK + PROJECTS
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {[
                ['PLATFORMS', 'Bloomberg BQuant / BQL · StackBlitz · Vercel'],
                ['LANGUAGES', 'Python · VBA · Pine Script · MQL5 · React/Vite'],
                [
                  'TRADING',
                  'L2 Order Flow · CVD Divergence · GEX · RVOL/ATR · Macro',
                ],
                [
                  'DCE CRUSH TERMINAL',
                  'Real-time crush margin · Z-Score arb · Sharpe 1.8',
                ],
                [
                  'NQ LIVE TERMINAL',
                  'GEX regimes · Bias engine · NLP sentiment · MAG7 flow',
                ],
                [
                  'THIS SUITE',
                  'DCP · Accumulator · Vanilla · Barrier · Perp simulators',
                ],
              ].map(([label, val]) => (
                <div
                  key={label}
                  style={{
                    borderBottom: '1px solid #141414',
                    paddingBottom: 5,
                  }}
                >
                  <div
                    style={{
                      fontSize: 9,
                      color: '#555',
                      marginBottom: 2,
                      letterSpacing: '0.5px',
                    }}
                  >
                    {label}
                  </div>
                  <div style={{ fontSize: 10, color: '#ccc' }}>{val}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="dash-grid">
        {CARDS.map((c) => (
          <div key={c.id} className="dash-card" onClick={() => setPage(c.id)}>
            <span className="dc-tag">{c.tag}</span>
            <span className="dc-name">{c.name}</span>
            <span className={`dc-type ${c.type}`}>{c.typeLabel}</span>
            <span className="dc-desc">{c.desc}</span>
            <span className="dc-formula">{c.formula}</span>
            <div
              style={{
                marginTop: 8,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span style={{ fontSize: 9, color: '#ef4444' }}>
                RISK: {c.risk}
              </span>
              <span style={{ fontSize: 9, color: '#f59e0b' }}>OPEN →</span>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
