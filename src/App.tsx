import React, { useMemo, useRef, useState, useEffect, useCallback } from 'react';
import Hero from './components/Hero';
import CodePane from './components/CodePane';
import { obfuscate, minifyOnly, metrics } from './engine/obfuscator';
import { BRAND, HERO_CREDIT } from './lib/brand';
import { readInitialSource, persistSource, buildShareUrl } from './lib/share';
import { SAMPLES } from './lib/samples';

type Mode = 'obfuscate' | 'minify';

const App: React.FC = () => {
  const [source, setSource] = useState(() => readInitialSource(SAMPLES[0].code));
  const [mode, setMode] = useState<Mode>('obfuscate');
  const [substitute, setSubstitute] = useState(true);
  const [decoys, setDecoys] = useState(true);
  const [useSeed, setUseSeed] = useState(false);
  const [seed, setSeed] = useState(42);
  const [toast, setToast] = useState<string | null>(null);

  const studioRef = useRef<HTMLDivElement>(null);

  const result = useMemo(() => {
    if (mode === 'minify') return { output: minifyOnly(source), macros: [] as { alias: string; keyword: string; decoy: boolean }[] };
    return obfuscate(source, { seed: useSeed ? seed : null, substituteKeywords: substitute, decoys });
  }, [source, mode, substitute, decoys, useSeed, seed]);

  const stat = useMemo(() => metrics(source, result.output), [source, result.output]);

  useEffect(() => { persistSource(source); }, [source]);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2000);
  }, []);

  const scrollToStudio = () => studioRef.current?.scrollIntoView({ behavior: 'smooth' });

  const copyOutput = async () => {
    try { await navigator.clipboard.writeText(result.output); flash('Output copied'); }
    catch { flash('Copy failed'); }
  };
  const downloadOutput = () => {
    const blob = new Blob([result.output], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = mode === 'minify' ? 'minified.cpp' : 'submit.cpp'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const share = async () => {
    const url = buildShareUrl(source);
    try { await navigator.clipboard.writeText(url); window.history.replaceState(null, '', url); flash('Shareable link copied'); }
    catch { flash('Copy failed'); }
  };

  const realMacros = result.macros.filter((m) => !m.decoy);

  return (
    <div className="app">
      <Hero onLaunch={scrollToStudio} />

      <header className="app-header" ref={studioRef}>
        <div className="app-header-left">
          <div className="app-logo">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="url(#lg)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#f472b6" /><stop offset="100%" stopColor="#a855f7" /></linearGradient></defs>
              <polyline points="4 17 10 11 4 5" /><line x1="12" y1="19" x2="20" y2="19" />
            </svg>
          </div>
          <div className="app-title-group">
            <h1 className="app-title">{BRAND.name}</h1>
            <span className="app-subtitle">C++ Obfuscator &amp; Minifier</span>
          </div>
        </div>
        <div className="app-header-right">
          <select
            className="sample-select"
            value=""
            onChange={(e) => {
              const s = SAMPLES.find((x) => x.name === e.target.value);
              if (s) { setSource(s.code); scrollToStudio(); }
            }}
          >
            <option value="" disabled>Load a sample…</option>
            {SAMPLES.map((s) => <option key={s.name} value={s.name}>{s.name} · {s.blurb}</option>)}
          </select>
          <a className="btn btn-ghost btn-sm" href={BRAND.repo} target="_blank" rel="noreferrer">GitHub</a>
        </div>
      </header>

      {/* Control bar */}
      <div className="control-bar">
        <div className="mode-switch">
          <button className={`seg-btn ${mode === 'obfuscate' ? 'active' : ''}`} onClick={() => setMode('obfuscate')}>Obfuscate</button>
          <button className={`seg-btn ${mode === 'minify' ? 'active' : ''}`} onClick={() => setMode('minify')}>Minify only</button>
        </div>

        {mode === 'obfuscate' && (
          <div className="options">
            <label className={`opt-toggle ${substitute ? 'on' : ''}`}>
              <input type="checkbox" checked={substitute} onChange={(e) => setSubstitute(e.target.checked)} />
              Keyword macros
            </label>
            <label className={`opt-toggle ${decoys ? 'on' : ''}`}>
              <input type="checkbox" checked={decoys} onChange={(e) => setDecoys(e.target.checked)} />
              Decoy noise
            </label>
            <label className={`opt-toggle ${useSeed ? 'on' : ''}`}>
              <input type="checkbox" checked={useSeed} onChange={(e) => setUseSeed(e.target.checked)} />
              Fixed seed
            </label>
            {useSeed && (
              <input
                className="seed-input"
                type="number"
                value={seed}
                onChange={(e) => setSeed(Number(e.target.value) || 0)}
                title="RNG seed"
              />
            )}
          </div>
        )}

        <div className="metrics">
          <span className="metric"><b>{stat.inLines}</b>→<b>{stat.outLines}</b> lines</span>
          <span className="metric-sep">·</span>
          <span className="metric"><b>{stat.inBytes}</b>→<b>{stat.outBytes}</b> B</span>
          <span className="metric-sep">·</span>
          <span className={`metric ${stat.reductionPct >= 0 ? 'good' : 'bad'}`}>
            {stat.reductionPct >= 0 ? '−' : '+'}{Math.abs(stat.reductionPct)}%
          </span>
        </div>
      </div>

      <div className="forge-grid">
        <CodePane
          title="Source C++"
          value={source}
          onChange={setSource}
          placeholder="Paste your clean C++ here…"
          actions={<button className="chip-btn" onClick={share}>Share</button>}
        />
        <CodePane
          title={mode === 'minify' ? 'Minified output' : 'Obfuscated output'}
          value={result.output}
          readOnly
          actions={
            <>
              <button className="chip-btn" onClick={copyOutput}>Copy</button>
              <button className="chip-btn" onClick={downloadOutput}>Download</button>
            </>
          }
        />
      </div>

      {mode === 'obfuscate' && result.macros.length > 0 && (
        <div className="macro-legend">
          <div className="macro-legend-title">
            Macro map <span className="macro-count">{realMacros.length} real · {result.macros.length - realMacros.length} decoy</span>
          </div>
          <div className="macro-chips">
            {result.macros.map((m) => (
              <span key={m.alias} className={`macro-chip ${m.decoy ? 'decoy' : ''}`} title={m.decoy ? 'Decoy — never used' : `${m.alias} = ${m.keyword}`}>
                <code>{m.alias}</code><span className="macro-arrow">→</span><code>{m.keyword}</code>
              </span>
            ))}
          </div>
        </div>
      )}

      <footer className="app-footer">
        <span>
          {BRAND.name} — {BRAND.tagline} Built by{' '}
          <a href="https://github.com/shahriar-ahmed-seam" target="_blank" rel="noreferrer">shahriar-ahmed-seam</a>.
        </span>
        <span className="app-footer-credit">
          Hero photo by <a href={HERO_CREDIT.href} target="_blank" rel="noreferrer">{HERO_CREDIT.author}</a> on{' '}
          <a href={HERO_CREDIT.platformHref} target="_blank" rel="noreferrer">{HERO_CREDIT.platform}</a>.
        </span>
      </footer>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};

export default App;
