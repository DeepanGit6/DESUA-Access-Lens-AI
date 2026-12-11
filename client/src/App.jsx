import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, ChevronDown,
  CircleAlert, CircleCheck, Clock3, Eye, Globe2, LoaderCircle,
  Menu, ScanSearch, ShieldCheck, Sparkles, X
} from "lucide-react";
import "./App.css";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";
const rotatingWords = ["everyone.", "every mind.", "every ability."];
const contactEmail = "deepandeepan52594@gmail.com";

async function readJson(response, fallbackMessage) {
  let data;
  try {
    data = await response.json();
  } catch {
    const statusMessage = response.ok ? "The scanner returned an unreadable response." : `${fallbackMessage} (HTTP ${response.status}).`;
    throw new Error(statusMessage);
  }
  if (!response.ok) {
    throw new Error(data.error || fallbackMessage);
  }
  return data;
}

function App() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [scan, setScan] = useState(null);
  const [error, setError] = useState("");
  const [aiText, setAiText] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [activeWord, setActiveWord] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const reduceMotion = useReducedMotion();

  const summary = useMemo(() => {
    if (!scan) return { critical: 0, serious: 0, moderate: 0, minor: 0 };
    return scan.issues.reduce((totals, issue) => {
      totals[issue.impact] = (totals[issue.impact] || 0) + 1;
      return totals;
    }, { critical: 0, serious: 0, moderate: 0, minor: 0 });
  }, [scan]);

  useEffect(() => {
    if (reduceMotion) return undefined;
    const timer = window.setInterval(() => {
      setActiveWord((index) => (index + 1) % rotatingWords.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [reduceMotion]);

  async function runScan(event) {
    event.preventDefault();
    setError("");
    setScan(null);
    setAiText("");
    setSelectedIssue(null);
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/scan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() })
      });
      setScan(await readJson(response, "The scan could not be completed."));
    } catch (requestError) {
      setError(requestError instanceof TypeError
        ? `Could not reach the scanner API at ${API_BASE}. Check that the server is running and try again.`
        : requestError.message || "Could not connect to the scanner API.");
    } finally {
      setLoading(false);
    }
  }

  async function explainIssue(issue) {
    setSelectedIssue(issue);
    setAiText("");
    setAiLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/ai/explain`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ issue })
      });
      const data = await readJson(response, "AI explanation unavailable.");
      setAiText(data.explanation);
    } catch (requestError) {
      setAiText(requestError.message || "Could not connect to the explanation service.");
    } finally {
      setAiLoading(false);
    }
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  const reveal = reduceMotion
    ? {}
    : {
      initial: { opacity: 0, y: 30, scale: 0.97, filter: "blur(7px)" },
      whileInView: { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" },
      transition: { duration: 0.85, ease: [0.22, 1, 0.36, 1] },
      viewport: { once: true, amount: 0.18 }
    };
  const revealItem = (delay) => reduceMotion ? {} : {
    initial: { opacity: 0, y: 22, scale: 0.97 },
    whileInView: { opacity: 1, y: 0, scale: 1 },
    transition: { duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] },
    viewport: { once: true, amount: 0.2 }
  };
  const scannerReveal = reduceMotion ? {} : {
    initial: { opacity: 0, y: 38, scale: 0.94, rotateX: 4, filter: "blur(6px)" },
    whileInView: { opacity: 1, y: 0, scale: 1, rotateX: 0, filter: "blur(0px)" },
    transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] },
    viewport: { once: true, amount: 0.18 }
  };
  const sideReveal = reduceMotion ? {} : {
    initial: { opacity: 0, x: 34, filter: "blur(5px)" },
    whileInView: { opacity: 1, x: 0, filter: "blur(0px)" },
    transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] },
    viewport: { once: true, amount: 0.18 }
  };

  return (
    <div className="app-shell">
      <header className="navbar">
        <a className="brand" href="#top" aria-label="Deepan A, home" onClick={closeMenu}>
          <img className="brand-logo" src="/logo.png" alt="" />
          <span className="brand-name">Deepan <b>A</b></span>
        </a>
        <button
          className="menu-toggle"
          type="button"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <nav className={`nav-links${menuOpen ? " is-open" : ""}`} id="primary-navigation" aria-label="Main navigation">
          <a href="#approach" onClick={closeMenu}>Approach</a>
          <a href="#scanner" onClick={closeMenu}>Scanner</a>
          <a href="#how-it-works" onClick={closeMenu}>How it works</a>
          <a className="nav-cta" href={`mailto:${contactEmail}`}>Let&apos;s talk <ArrowUpRight size={14} /></a>
        </nav>
      </header>

      <main id="top">
        <section className="hero">
          <div className="hero-grain" aria-hidden="true" />
          <div className="hero-copy">
            <motion.h1
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08, duration: 0.7 }}
            >
              Make the web
              <span className="hero-title-accent"> work for{" "}
                <span className="rotating-word">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={reduceMotion ? "everyone." : rotatingWords[activeWord]}
                      initial={reduceMotion ? false : { opacity: 0, y: 14, filter: "blur(5px)" }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      exit={reduceMotion ? undefined : { opacity: 0, y: -10, filter: "blur(5px)" }}
                      transition={{ duration: 0.35 }}
                    >
                      {reduceMotion ? "everyone." : rotatingWords[activeWord]}
                    </motion.span>
                  </AnimatePresence>
                </span>
              </span>
            </motion.h1>
            <motion.p
              className="hero-description"
              initial={reduceMotion ? false : { opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.7 }}
            >
              Find digital barriers with evidence-led accessibility testing, then turn the findings into clearer next steps.
            </motion.p>
            <motion.div
              className="hero-actions"
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.7 }}
            >
              <a className="button button-gold" href="#scanner">Explore the scanner <ArrowDownRight size={17} /></a>
              <a className="text-link" href="#approach">A considered approach <ArrowUpRight size={15} /></a>
            </motion.div>
            <div className="hero-note"><ShieldCheck size={16} /> Practical insights. People-first by design.</div>
          </div>

          <motion.div
            className="hero-visual-wrap"
            initial={reduceMotion ? false : { opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.18 }}
            aria-hidden="true"
          >
            <div className="hero-sculpture">
              <div className="sculpture-aura" />
              <div className="sculpture-orbit sculpture-orbit-wide"><span className="orbit-bead" /></div>
              <div className="sculpture-orbit sculpture-orbit-tilt"><span className="orbit-bead" /></div>
              <div className="sculpture-prism">
                <span className="prism-facet prism-crown-left" />
                <span className="prism-facet prism-crown-right" />
                <span className="prism-facet prism-base-left" />
                <span className="prism-facet prism-base-right" />
                <span className="prism-glass-edge" />
                <span className="prism-sheen" />
              </div>
              <span className="prism-shard prism-shard-one" />
              <span className="prism-shard prism-shard-two" />
              <span className="prism-star prism-star-one" />
              <span className="prism-star prism-star-two" />
            </div>
          </motion.div>
        </section>

        <section className="trust-strip" aria-label="Scanner principles">
          <span>BUILT AROUND</span>
          <b>Evidence, not assumptions</b><i />
          <b>People, not checklists</b><i />
          <b>Progress, not perfection</b>
        </section>

        <motion.section className="section approach-section" id="approach" {...reveal}>
          <div className="approach-top">
            <div className="section-intro">
              <h2>Make the complex <em>clear.</em></h2>
            </div>
            <p className="approach-lede">Accessibility is part of a good experience—not a box to tick at the end. AccessLens helps make the first pass focused, understandable, and useful.</p>
          </div>
          <div className="feature-grid">
            <motion.article className="feature-card" {...revealItem(0)}>
              <span className="feature-index">01 / DISCOVER</span>
              <span className="feature-icon"><ScanSearch size={21} /></span>
              <h3>Focused checks</h3>
              <p>Run established axe-core rules against a rendered public page to surface issues worth a closer look.</p>
              <span className="feature-line" />
            </motion.article>
            <motion.article className="feature-card" {...revealItem(0.1)}>
              <span className="feature-index">02 / UNDERSTAND</span>
              <span className="feature-icon"><Eye size={21} /></span>
              <h3>Evidence in context</h3>
              <p>Review each rule, its impact, and the affected page elements—not just a score without explanation.</p>
              <span className="feature-line" />
            </motion.article>
            <motion.article className="feature-card" {...revealItem(0.2)}>
              <span className="feature-index">03 / IMPROVE</span>
              <span className="feature-icon"><Sparkles size={21} /></span>
              <h3>Guidance that helps</h3>
              <p>Use axe-core guidance or optional AI explanations to make technical findings easier to act on.</p>
              <span className="feature-line" />
            </motion.article>
          </div>
        </motion.section>

        <section className="scanner-section" id="scanner">
          <motion.div
            className={`scanner-panel${loading ? " is-scanning" : ""}`}
            aria-busy={loading}
            {...scannerReveal}
          >
            <div className="scanner-heading">
              <span className="section-kicker">ACCESSLENS AI / LIVE TOOL</span>
              <h2>Start with a closer look.</h2>
              <p>Enter a public website URL to run an automated accessibility scan.</p>
            </div>
            <form className="scan-form" onSubmit={runScan}>
              <label className="sr-only" htmlFor="website-url">Website URL</label>
              <Globe2 size={19} aria-hidden="true" />
              <input
                id="website-url"
                name="url"
                type="url"
                inputMode="url"
                autoComplete="url"
                required
                placeholder="https://yourwebsite.com"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                aria-describedby="scan-disclaimer"
              />
              <button className="button button-gold scan-button" type="submit" disabled={loading}>
                {loading
                  ? <><LoaderCircle className="spin" size={17} /> Scanning</>
                  : <>Start scan <ArrowRight size={17} /></>}
              </button>
            </form>
            <p className="scan-disclaimer" id="scan-disclaimer">Paste a live public URL. Only scan sites you own or have permission to test; automated checks do not replace manual testing.</p>
            {error && <div className="error-box" role="alert"><CircleAlert size={17} /> {error}</div>}
            {loading && <div className="loading-line" role="status"><span /> Fetching the live page, then running axe-core checks…</div>}
          </motion.div>

          {scan && <section className="results-panel" aria-live="polite">
            <div className="results-heading">
              <div><span className="section-kicker">SCAN RESULTS</span><h2>Findings for your page</h2><p className="result-url">{scan.url}</p></div>
              <span className="result-time"><Clock3 size={14} /> {scan.durationMs} ms</span>
            </div>
            <div className="summary-grid">
              <div className="summary-card total"><small>TOTAL ISSUES</small><strong>{scan.issues.length}</strong></div>
              {["critical", "serious", "moderate", "minor"].map((level) => (
                <div className={`summary-card ${level}`} key={level}><small>{level.toUpperCase()}</small><strong>{summary[level]}</strong></div>
              ))}
            </div>
            {scan.issues.length === 0
              ? <div className="empty-state"><CircleCheck size={24} /><b>No automated violations found.</b><p>This is encouraging, but it is not proof of full WCAG compliance. Manual testing is still important.</p></div>
              : <div className="issue-list">{scan.issues.map((issue, index) => (
                <article className="issue-card" key={`${issue.id}-${index}`}>
                  <div className="issue-main">
                    <span className={`impact impact-${issue.impact}`}>{issue.impact}</span>
                    <h3>{issue.help || issue.id}</h3>
                    <p>{issue.description}</p>
                    <code>{issue.id}</code>
                    {issue.elements?.length > 0 && <details className="affected-elements">
                      <summary>Affected elements <ChevronDown size={14} /></summary>
                      {issue.elements.map((element, elementIndex) => (
                        <div className="element-detail" key={`${issue.id}-${elementIndex}`}>
                          <code>{element.target?.join(", ") || "Page element"}</code>
                          <pre>{element.html}</pre>
                          {element.failureSummary && <p>{element.failureSummary}</p>}
                        </div>
                      ))}
                    </details>}
                  </div>
                  <div className="issue-actions">
                    <span>{issue.nodes} affected element(s)</span>
                    <button type="button" onClick={() => explainIssue(issue)}>Explain with AI <Sparkles size={14} /></button>
                  </div>
                </article>
              ))}</div>}
            {selectedIssue && <div className="ai-explanation" aria-live="polite">
              <div className="ai-title"><Sparkles size={17} /> Accessibility explanation
                <button type="button" onClick={() => { setSelectedIssue(null); setAiText(""); }} aria-label="Close explanation"><X size={17} /></button>
              </div>
              {aiLoading ? <p><LoaderCircle className="spin" size={16} /> Preparing explanation…</p> : <p>{aiText}</p>}
            </div>}
            <p className="results-note">Powered by axe-core automated rules. Results are a starting point, not a compliance certification.</p>
          </section>}
        </section>

        <motion.section className="section how-section" id="how-it-works" {...sideReveal}>
          <div className="how-heading">
            <h2>From URL to useful insight.</h2>
          </div>
          <div className="steps-row">
            <motion.article {...revealItem(0)}><span>01</span><h3>Choose a page</h3><p>Enter a public URL you own or have permission to test.</p></motion.article>
            <motion.article {...revealItem(0.1)}><span>02</span><h3>Run the checks</h3><p>A real browser renders the page before axe-core checks it.</p></motion.article>
            <motion.article {...revealItem(0.2)}><span>03</span><h3>Review the evidence</h3><p>Inspect impact, affected elements, and practical guidance.</p></motion.article>
          </div>
        </motion.section>

        <section className="contact-section" id="contact">
          <motion.div className="contact-card" {...reveal}>
            <div className="contact-orb" aria-hidden="true" />
            <div>
              <span className="section-kicker">A MORE INCLUSIVE WEB, TOGETHER</span>
              <h2>Good work should work for <em>everyone.</em></h2>
              <p>Have a question about the scanner or accessibility? I&apos;d be glad to hear from you.</p>
            </div>
            <a className="button button-light" href={`mailto:${contactEmail}?subject=${encodeURIComponent("Hello, Deepan")}`}>
              Email Deepan <ArrowUpRight size={16} />
            </a>
          </motion.div>
        </section>
      </main>

      <footer className="footer">
        <a className="brand footer-brand" href="#top" aria-label="Deepan A, back to top">
          <img className="brand-logo" src="/logo.png" alt="" />
          <span className="brand-name">Deepan <b>A</b></span>
        </a>
        <a className="footer-email" href={`mailto:${contactEmail}`}>{contactEmail}</a>
        <span className="copyright">© 2026 Deepan A. All Rights Reserved.</span>
      </footer>
    </div>
  );
}

export default App;
