const ITEMS = [
  { id: 'dashboard', tag: 'HOME', name: 'DASHBOARD', desc: 'Product overview' },
  { id: 'dcp', tag: 'YIELD', name: 'DUAL CURRENCY', desc: 'Short call or put' },
  { id: 'accumulator', tag: 'YIELD', name: 'ACCUMULATOR', desc: 'Daily short puts' },
  { id: 'vanilla', tag: 'OPTIONS', name: 'VANILLA OPTIONS', desc: 'Call & put simulator' },
  { id: 'barrier', tag: 'OPTIONS', name: 'BARRIER OPTIONS', desc: 'KO & KI simulator' },
  { id: 'perp', tag: 'HEDGING', name: 'PERP SIMULATOR', desc: 'Funding & delta hedge' },
]

export default function Nav({ page, setPage }) {
  return (
    <nav className="nav">
      <div className="nav-section">PRODUCTS</div>
      {ITEMS.map(item => (
        <div
          key={item.id}
          className={`nav-item ${page === item.id ? 'active' : ''}`}
          onClick={() => setPage(item.id)}
        >
          <span className="nav-tag">{item.tag}</span>
          <span className="nav-name">{item.name}</span>
          <span className="nav-desc">{item.desc}</span>
        </div>
      ))}
    </nav>
  )
}
