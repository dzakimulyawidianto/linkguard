'use client';

import { useState, useEffect } from 'react';

const DEFAULT_STATS = {
  totals: {
    'A+': 842,
    'A': 1920,
    'B': 1105,
    'C': 640,
    'D': 412,
    'E': 290,
    'F': 3180,
    'R': 950,
  },
  recent: [
    { domain: 'github.com', grade: 'A+' },
    { domain: 'vercel.com', grade: 'A+' },
    { domain: 'portofolio-dzaki-2026.vercel.app', grade: 'A+' },
    { domain: 'linkguardoffc.vercel.app', grade: 'A+' },
    { domain: 'neverssl.com', grade: 'C' },
    { domain: 'g00gle.com', grade: 'F' },
    { domain: 'paypa1.com', grade: 'F' },
    { domain: 'example.com', grade: 'A' },
    { domain: 'httpbin.org', grade: 'B' },
  ],
  trusted: [
    { domain: 'github.com', grade: 'A+' },
    { domain: 'google.com', grade: 'A+' },
    { domain: 'vercel.com', grade: 'A+' },
    { domain: 'cloudflare.com', grade: 'A+' },
    { domain: 'microsoft.com', grade: 'A+' },
    { domain: 'bca.co.id', grade: 'A+' },
    { domain: 'bri.co.id', grade: 'A+' },
    { domain: 'tokopedia.com', grade: 'A+' },
    { domain: 'shopee.co.id', grade: 'A+' },
  ],
  risky: [
    { domain: 'g00gle.com', grade: 'F' },
    { domain: 'paypa1.com', grade: 'F' },
    { domain: 'faceb00k.com', grade: 'F' },
    { domain: 'bca-login-verify.xyz', grade: 'F' },
    { domain: 'dana-kaget-claim.top', grade: 'F' },
    { domain: 'microsoft-secure-update.click', grade: 'F' },
    { domain: 'neverssl.com', grade: 'C' },
    { domain: 'http://github.com', grade: 'B' },
    { domain: 'bit.ly', grade: 'A' },
  ],
};

function scoreToGrade(riskScore) {
  if (riskScore === 0) return 'A+';
  if (riskScore <= 15) return 'A';
  if (riskScore <= 25) return 'B';
  if (riskScore <= 40) return 'C';
  if (riskScore <= 55) return 'D';
  if (riskScore <= 70) return 'E';
  return 'F';
}

function getHeroColorHex(grade) {
  if (!grade) return '#2563eb';
  if (grade === 'A+' || grade === 'A') return '#1f9d00';
  if (grade === 'B') return '#65a30d';
  if (grade === 'C') return '#ca8a04';
  if (grade === 'D') return '#ea580c';
  if (grade === 'R') return '#475569';
  return '#dc2626';
}

function getHeroThemeClass(grade) {
  if (!grade) return 'theme-blue';
  if (grade === 'A+' || grade === 'A') return 'theme-green';
  if (grade === 'B') return 'theme-lime';
  if (grade === 'C') return 'theme-amber';
  if (grade === 'D') return 'theme-orange';
  if (grade === 'R') return 'theme-gray';
  return 'theme-red';
}

const MODAL_INFO = {
  who: {
    title: 'Who, Why & How',
    html: '<p><strong>LinkGuard</strong> menganalisis tautan mencurigakan, menelusuri rantai redirect tersembunyi (HTTP 301/302), dan mendeteksi teknik phishing seperti <em>Typosquatting</em> serta <em>IDN Homograph</em> sebelum pengguna membuka halaman tujuan.</p>',
  },
  faq: {
    title: 'Frequently Asked Questions (FAQ)',
    html: '<p><strong>Bagaimana cara kerja LinkGuard?</strong><br>Server melakukan penelusuran HTTP secara terisolasi per lompatan (hop-by-hop) dengan proteksi Anti-SSRF tanpa mengeksekusi JavaScript berbahaya di browser Anda.</p>',
  },
  apikeys: {
    title: 'API Keys',
    html: '<p>Endpoint publik LinkGuard tersedia langsung tanpa memerlukan API Key untuk pengujian standar dan edukasi keamanan siber.</p>',
  },
  terms: {
    title: 'Terms of Use',
    html: '<p>Gunakan alat ini hanya untuk analisis keamanan URL publik dan pencegahan phishing. Pemindaian otomatis berlebihan dilarang.</p>',
  },
  docs: {
    title: 'API Documentation',
    html: '<p>Kirim request HTTP POST ke endpoint berikut untuk menganalisis rantai redirect dalam format JSON:</p><code>POST /api/analyze<br>Body: { "url": "https://example.com" }</code>',
  },
};

export default function HomePage() {
  const [url, setUrl] = useState('');
  const [hideResults, setHideResults] = useState(false);
  const [followRedirects, setFollowRedirects] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [reportTime, setReportTime] = useState('');
  const [stats, setStats] = useState(DEFAULT_STATS);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [activeModal, setActiveModal] = useState(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('linkguard_stats_v1');
      if (saved) setStats(JSON.parse(saved));
    } catch {}
  }, []);

  const currentGrade = result ? scoreToGrade(result.riskScore) : null;
  const heroColorHex = getHeroColorHex(currentGrade);
  const heroThemeClass = getHeroThemeClass(currentGrade);

  const runScan = async (targetUrl) => {
    const cleanTarget = (targetUrl || url).trim();
    if (!cleanTarget) return;

    setUrl(cleanTarget);
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: cleanTarget }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Terjadi kesalahan saat menganalisis URL.');
      }

      const nowUtc = new Date().toUTCString().replace('GMT', 'UTC');
      setReportTime(nowUtc);
      setResult(data);

      const grade = scoreToGrade(data.riskScore);
      if (!hideResults) {
        setStats((prev) => {
          const updated = {
            ...prev,
            totals: {
              ...prev.totals,
              [grade]: (prev.totals[grade] || 0) + 1,
            },
            recent: [
              { domain: data.finalDomain, grade },
              ...prev.recent.filter((i) => i.domain !== data.finalDomain),
            ].slice(0, 9),
          };
          try {
            localStorage.setItem('linkguard_stats_v1', JSON.stringify(updated));
          } catch {}
          return updated;
        });
      }
    } catch (err) {
      setError(err.message);
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    runScan(url);
  };

  const showHome = () => {
    setResult(null);
    setError('');
  };

  const gradeClass = (g) => 'g-' + g.replace('+', 'plus');
  const totalScansSum = Object.values(stats.totals).reduce((a, b) => a + b, 0);

  return (
    <>
      {/* Hero & Navbar */}
      <header className={`hero ${heroThemeClass}`} onClick={() => setOpenDropdown(null)}>
        <div className="container">
          <nav className="navbar">
            <a
              href="#"
              className="brand"
              onClick={(e) => {
                e.preventDefault();
                showHome();
              }}
            >
              <div className="brand-icon" aria-hidden="true">
                <svg
                  viewBox="0 0 36 36"
                  fill="none"
                  stroke={heroColorHex}
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="11 11 5 18 11 25" />
                  <line x1="20.5" y1="9" x2="15.5" y2="27" />
                  <polyline points="25 11 31 18 25 25" />
                </svg>
              </div>
              <div className="brand-text">
                <div className="brand-title">LinkGuard</div>
                <div className="brand-sub">Phishing URL &amp; Redirect Analyzer</div>
              </div>
            </a>

            <div className="nav-links">
              <div className="nav-item">
                <button type="button" className="nav-btn" onClick={showHome}>
                  Home
                </button>
              </div>

              <div className="nav-item">
                <button
                  type="button"
                  className="nav-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenDropdown(openDropdown === 'about' ? null : 'about');
                  }}
                >
                  About &#9662;
                </button>
                {openDropdown === 'about' && (
                  <div className="dropdown-menu">
                    <button type="button" onClick={() => setActiveModal('who')}>
                      Who, Why &amp; How
                    </button>
                    <button type="button" onClick={() => setActiveModal('faq')}>
                      FAQ
                    </button>
                  </div>
                )}
              </div>

              <div className="nav-item">
                <button
                  type="button"
                  className="nav-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenDropdown(openDropdown === 'api' ? null : 'api');
                  }}
                >
                  API &#9662;
                </button>
                {openDropdown === 'api' && (
                  <div className="dropdown-menu">
                    <button type="button" onClick={() => setActiveModal('apikeys')}>
                      API Keys
                    </button>
                    <button type="button" onClick={() => setActiveModal('terms')}>
                      Terms
                    </button>
                    <button type="button" onClick={() => setActiveModal('docs')}>
                      Docs
                    </button>
                  </div>
                )}
              </div>
            </div>
          </nav>

          <div className="scan-box">
            <h1>Inspect any link now</h1>
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <input
                  type="text"
                  className="url-input"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="enter link or shortlink here"
                  spellCheck="false"
                  autoComplete="off"
                  required
                />
                <button type="submit" className="scan-btn" disabled={loading}>
                  {loading ? 'Scanning...' : 'Scan'}
                </button>
              </div>
              <div className="options-row">
                <label>
                  <input
                    type="checkbox"
                    checked={hideResults}
                    onChange={(e) => setHideResults(e.target.checked)}
                  />
                  Hide results
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={followRedirects}
                    onChange={(e) => setFollowRedirects(e.target.checked)}
                  />
                  Follow redirects
                </label>
              </div>
            </form>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-content container">
        {loading && (
          <div className="status-msg loading">
            Tracing redirect chain &amp; analyzing phishing indicators...
          </div>
        )}

        {error && <div className="status-msg error">{error}</div>}

        {/* Dashboard 4 Kolom */}
        {!result && (
          <section className="dashboard-grid">
            <div className="card">
              <div className="card-header">Grand Totals</div>
              <div className="card-body">
                <ul className="stat-list">
                  {['A+', 'A', 'B', 'C', 'D', 'E', 'F', 'R'].map((g) => (
                    <li key={g}>
                      <span className={`grade-text ${gradeClass(g)}`}>{g}</span>
                      <span className="count-val">
                        {(stats.totals[g] || 0).toLocaleString('en-US')}
                      </span>
                    </li>
                  ))}
                  <li className="total-row">
                    <span>Total</span>
                    <span>{totalScansSum.toLocaleString('en-US')}</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="card">
              <div className="card-header">Recent Scans</div>
              <div className="card-body">
                <ul className="stat-list">
                  {stats.recent.map((item, i) => (
                    <li key={i}>
                      <button
                        type="button"
                        className="domain-link"
                        title={item.domain}
                        onClick={() => runScan(item.domain)}
                      >
                        {item.domain}
                      </button>
                      <span className={`grade-text ${gradeClass(item.grade)}`}>
                        {item.grade}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="card">
              <div className="card-header">Trusted Domains</div>
              <div className="card-body">
                <ul className="stat-list">
                  {stats.trusted.map((item, i) => (
                    <li key={i}>
                      <button
                        type="button"
                        className="domain-link"
                        title={item.domain}
                        onClick={() => runScan(item.domain)}
                      >
                        {item.domain}
                      </button>
                      <span className={`grade-text ${gradeClass(item.grade)}`}>
                        {item.grade}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="card">
              <div className="card-header">Phishing &amp; Risk Samples</div>
              <div className="card-body">
                <ul className="stat-list">
                  {stats.risky.map((item, i) => (
                    <li key={i}>
                      <button
                        type="button"
                        className="domain-link"
                        title={item.domain}
                        onClick={() => runScan(item.domain)}
                      >
                        {item.domain}
                      </button>
                      <span className={`grade-text ${gradeClass(item.grade)}`}>
                        {item.grade}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}

        {/* Hasil Analisis Detail */}
        {result && (
          <section>
            <div className="back-home-bar">
              <button type="button" className="back-btn" onClick={showHome}>
                &larr; Kembali ke Dashboard
              </button>
            </div>

            {/* 1. Link Security Report Summary */}
            <div className="card">
              <div className="card-header">Link Security Report Summary</div>
              <div className="card-body">
                <div className="summary-layout">
                  <div
                    className={`grade-box grade-${currentGrade.replace('+', 'plus')}`}
                  >
                    {currentGrade}
                  </div>
                  <table className="summary-table">
                    <tbody>
                      <tr>
                        <th>Final Destination:</th>
                        <td>
                          {hideResults ? (
                            'Hidden'
                          ) : (
                            <a
                              href={result.finalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {result.finalUrl}
                            </a>
                          )}
                        </td>
                      </tr>
                      <tr>
                        <th>Page Title:</th>
                        <td>{hideResults ? 'Hidden' : result.pageTitle}</td>
                      </tr>
                      <tr>
                        <th>Report Time:</th>
                        <td>{reportTime}</td>
                      </tr>
                      <tr>
                        <th>Security Checks:</th>
                        <td>
                          <div className="badges-wrap">
                            <span
                              className={`badge ${
                                result.finalUrl.startsWith('https://')
                                  ? 'badge-pass'
                                  : 'badge-fail'
                              }`}
                            >
                              {result.finalUrl.startsWith('https://') ? '✓' : '✕'} HTTPS Protocol
                            </span>
                            <span
                              className={`badge ${
                                result.totalHops <= 3 ? 'badge-pass' : 'badge-warn'
                              }`}
                            >
                              ✓ Redirect Hops ({result.totalHops})
                            </span>
                            <span
                              className={`badge ${
                                result.riskScore < 50 ? 'badge-pass' : 'badge-fail'
                              }`}
                            >
                              {result.riskScore < 50 ? '✓' : '✕'} Anti-Typosquatting
                            </span>
                            <span className="badge badge-pass">
                              ✓ Anti-SSRF Protected
                            </span>
                          </div>
                        </td>
                      </tr>
                      <tr>
                        <th>Evaluation:</th>
                        <td>
                          <strong>{result.verdict}</strong> (Risk Score:{' '}
                          {result.riskScore}/100) —{' '}
                          {result.riskScore === 0
                            ? 'Wow, amazing grade! No phishing or suspicious redirect indicators were detected.'
                            : 'Review the heuristic findings and redirect chain below before opening this link.'}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* 2. Redirect Chain Trace */}
            <div className="card">
              <div className="card-header">
                Redirect Chain Trace ({result.totalHops} {result.totalHops > 1 ? 'Hops' : 'Hop'})
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                <div className="table-scroll">
                  <table className="detail-table">
                    <tbody>
                      {result.chain.map((hop) => (
                        <tr key={hop.step}>
                          <th
                            className={
                              hop.status === 200
                                ? 'hdr-good'
                                : hop.status >= 300 && hop.status < 400
                                ? 'hdr-warn'
                                : 'hdr-bad'
                            }
                          >
                            Hop #{hop.step} (HTTP {hop.status} {hop.statusText})
                          </th>
                          <td className="mono-val">
                            {hideResults ? 'Hidden' : hop.url}{' '}
                            <span style={{ color: '#64748b' }}>({hop.durationMs} ms)</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* 3. Heuristic & Phishing Findings */}
            <div className="card">
              <div className="card-header">Heuristic &amp; Phishing Analysis</div>
              <div className="card-body" style={{ padding: 0 }}>
                <div className="table-scroll">
                  <table className="detail-table">
                    <tbody>
                      {result.findings.map((item, idx) => (
                        <tr key={idx}>
                          <th
                            className={
                              item.level === 'danger'
                                ? 'hdr-bad'
                                : item.level === 'warning'
                                ? 'hdr-warn'
                                : 'hdr-good'
                            }
                          >
                            {item.level === 'danger'
                              ? '✕ High Risk Alert'
                              : item.level === 'warning'
                              ? '! Warning'
                              : '✓ Passed Check'}
                          </th>
                          <td>{item.text}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* 4. Additional Information */}
            <div className="card">
              <div className="card-header">Additional Information</div>
              <div className="card-body" style={{ padding: 0 }}>
                <div className="table-scroll">
                  <table className="detail-table">
                    <tbody>
                      <tr>
                        <th className="hdr-info">initial-url</th>
                        <td className="mono-val">{hideResults ? 'Hidden' : result.initialUrl}</td>
                      </tr>
                      <tr>
                        <th className="hdr-info">resolved-domain</th>
                        <td className="mono-val">{hideResults ? 'Hidden' : result.finalDomain}</td>
                      </tr>
                      <tr>
                        <th className="hdr-good">server</th>
                        <td>
                          Server header detected (<code>{result.serverHeader}</code>).
                        </td>
                      </tr>
                      <tr>
                        <th className="hdr-good">sandbox-isolation</th>
                        <td>
                          LinkGuard fetched metadata safely on the server side without executing client-side scripts or tracking pixels.
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-left">
            A{' '}
            <a
              href="https://linkguardoffc.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
            >
              LinkGuard
            </a>{' '}
            project by{' '}
            <a
              href="https://portofolio-dzaki-2026.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
            >
              DzakiMW
            </a>
          </div>

          <div className="footer-center">
            Powered by{' '}
            <a
              href="https://portofolio-dzaki-2026.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
            >
              Dzaki MW
            </a>
          </div>

          <div className="footer-right">
            <a
              href="mailto:dzakimw261209@gmail.com"
              className="social-circle"
              title="Email: dzakimw261209@gmail.com"
              aria-label="Email"
            >
              <svg viewBox="0 0 24 24">
                <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z" />
              </svg>
            </a>
            <a
              href="https://instagram.com/__dzakimw09"
              target="_blank"
              rel="noopener noreferrer"
              className="social-circle"
              title="Instagram: @__dzakimw09"
              aria-label="Instagram"
            >
              <svg viewBox="0 0 24 24">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
              </svg>
            </a>
            <a
              href="https://www.linkedin.com/in/dzakimulyawidianto"
              target="_blank"
              rel="noopener noreferrer"
              className="social-circle"
              title="LinkedIn: dzakimulyawidianto"
              aria-label="LinkedIn"
            >
              <svg viewBox="0 0 24 24">
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
              </svg>
            </a>
          </div>
        </div>
      </footer>

      {/* Modal Info */}
      {activeModal && MODAL_INFO[activeModal] && (
        <div className="modal-backdrop" onClick={() => setActiveModal(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{MODAL_INFO[activeModal].title}</h3>
              <button
                type="button"
                className="modal-close"
                onClick={() => setActiveModal(null)}
              >
                &times;
              </button>
            </div>
            <div
              className="modal-body"
              dangerouslySetInnerHTML={{ __html: MODAL_INFO[activeModal].html }}
            />
          </div>
        </div>
      )}
    </>
  );
}