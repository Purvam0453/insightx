import { useState } from "react";
import {
  Activity, ArrowRight, ArrowUpRight, BarChart3, BrainCircuit, Check, Copy,
  Database, FileSpreadsheet, LayoutGrid, MessageSquare, ShieldCheck, Sparkles,
  Table2, Upload, X,
} from "lucide-react";

import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/700.css";
import "./LandingPage.css";

const PIPELINE = [
  { label: "SOURCES", icon: Database },
  { label: "UPLOAD", icon: Upload },
  { label: "CLEANING", icon: ShieldCheck },
  { label: "ANALYTICS", icon: BarChart3 },
  { label: "DASHBOARD", icon: LayoutGrid },
];

const BEFORE = [
  "Data scattered across many spreadsheets",
  "Manual counting and copy-paste reports",
  "Missing values noticed too late",
  "Duplicate rows inflating the totals",
  "No quick way to ask a question",
];

const AFTER = [
  "One dataset you review before using",
  "Totals and averages calculated for you",
  "Missing values found on upload",
  "Duplicates removed with your approval",
  "An assistant that answers in seconds",
];

const SERVICES = [
  { icon: Upload, title: "Smart Data Upload", text: "Bring in spreadsheets by drag and drop.", tags: ["CSV", "XLSX", "XLS"] },
  { icon: ShieldCheck, title: "Data Cleaning", text: "See the problems first, then decide what to fix.", tags: ["Median fill", "Mode fill", "Duplicate removal"] },
  { icon: BarChart3, title: "Interactive Analytics", text: "Summaries and charts for every column.", tags: ["Averages", "Median", "Top categories"] },
  { icon: LayoutGrid, title: "Business Dashboard", text: "Key numbers appear when your columns have them.", tags: ["Sales", "Profit", "Customers"] },
  { icon: MessageSquare, title: "Data Assistant", text: "Type a question about the dataset you uploaded.", tags: ["Totals", "Maximum", "Unique values"] },
  { icon: Copy, title: "Data Profiling", text: "A quality score that shows how usable the file is.", tags: ["Missing values", "Duplicates", "Negatives"] },
];

const STAGES = [
  { name: "Data Sources", icon: Database, text: "Start with exports from the tools you already use, saved as spreadsheet files.", tools: ["Excel sheets", "CSV exports", "Flat files"], solves: "Gets your records into one place.", result: "A file that is ready to upload." },
  { name: "Upload", icon: Upload, text: "Drop the file in. The server reads it and checks every column.", tools: ["FastAPI", "pandas", "openpyxl"], solves: "No manual import or column setup.", result: "A preview and a quality report." },
  { name: "Review & Cleaning", icon: ShieldCheck, text: "Choose how to treat missing and duplicate data, or keep the original.", tools: ["Median", "Mode", "De-duplication"], solves: "Stops silent changes to your data.", result: "A dataset you have approved." },
  { name: "Analytics", icon: BarChart3, text: "Numeric summaries and category charts are built from the approved data.", tools: ["pandas", "NumPy", "Recharts"], solves: "Replaces hand-made formulas and charts.", result: "A clear view of each column." },
  { name: "Ask & Explore", icon: Sparkles, text: "Use the dashboard and ask the assistant follow-up questions.", tools: ["Dashboard", "Assistant", "Search"], solves: "Finds a number without digging through rows.", result: "Answers you can act on." },
];

/* Train that carries the data through each step. */
function DataTrain() {
  const wheel = (x) => (
    <g className="wheel" key={x}>
      <circle cx={x} cy="62" r="9" fill="#172238" />
      <path d={`M${x - 6} 62h12M${x} 56v12`} stroke="#fff" strokeWidth="2" />
    </g>
  );

  return (
    <div className="train-track" aria-hidden="true">
      <svg className="train" viewBox="0 0 390 76">
        {[["CSV", "#12606b"], ["CLEAN", "#0e7c86"], ["CHARTS", "#172238"]].map(([label, color], i) => (
          <g key={label} transform={`translate(${i * 92} 0)`}>
            <rect x="4" y="22" width="80" height="34" rx="8" fill={color} />
            <text x="44" y="44" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700">{label}</text>
            <path d="M84 48h12" stroke="#5a6578" strokeWidth="4" />
            {wheel(22)}
            {wheel(66)}
          </g>
        ))}
        <g transform="translate(280 0)">
          <rect x="4" y="10" width="40" height="46" rx="7" fill="#f29f0f" />
          <rect x="12" y="18" width="24" height="16" rx="3" fill="#fff" />
          <rect x="40" y="28" width="52" height="28" rx="10" fill="#f29f0f" />
          <rect x="68" y="12" width="13" height="18" fill="#172238" />
          <path d="M90 44l16 16H88z" fill="#172238" />
          {wheel(22)}
          {wheel(52)}
          {wheel(78)}
          {[0, 1, 2].map((n) => (
            <circle key={n} className="smoke" cx="74" cy="9" r="6" fill="#aab4c4"
              style={{ animationDelay: `${n * 0.4}s` }} />
          ))}
        </g>
      </svg>
    </div>
  );
}

export default function LandingPage({ onEnter }) {
  const [active, setActive] = useState(0);
  const stage = STAGES[active];

  return (
    <div className="landing-page">
      <nav className="lp-nav">
        <div className="lp-logo"><Activity size={25} /> <span>Insight<em>X</em></span></div>
        <div className="lp-links">
          <a href="#why">Why InsightX</a>
          <a href="#features">Features</a>
          <a href="#workflow">Workflow</a>
        </div>
        <button className="lp-btn small" onClick={onEnter}>Open Platform <ArrowUpRight size={15} /></button>
      </nav>

      <header className="lp-hero">
        <div className="lp-hero-inner">
          <div>
            <span className="lp-eyebrow">AI POWERED DATA ANALYTICS</span>
            <h1>Your analytics partner for Data and Insights</h1>
            <p>
              InsightX cleans your spreadsheets, builds interactive dashboards and
              answers questions, so raw rows turn into clear decisions.
            </p>
            <div className="lp-actions">
              <button className="lp-btn" onClick={onEnter}>Explore InsightX <ArrowUpRight size={17} /></button>
              <a className="lp-btn ghost" href="#workflow">See how it works</a>
            </div>
          </div>

          <div className="lp-scene" aria-hidden="true">
            <div className="lp-card tools">
              <div className="lp-tags">
                {["CSV", "Excel", "Python", "FastAPI", "React"].map((t) => <span key={t}>{t}</span>)}
              </div>
            </div>
            <span className="lp-orb o1"><Database size={18} /></span>
            <span className="lp-orb o2"><BrainCircuit size={18} /></span>
            <span className="lp-orb o3"><Table2 size={18} /></span>
            <span className="lp-orb o4"><FileSpreadsheet size={18} /></span>
            <div className="lp-card insights">
              <small>SAMPLE PREVIEW</small>
              <div className="lp-metrics">
                <div><strong>12.4k</strong><span>Rows</span></div>
                <div><strong>96%</strong><span>Quality</span></div>
              </div>
              <div className="lp-mini">
                <div className="lp-bars">
                  {[35, 62, 48, 90, 72].map((h, i) => <i key={i} style={{ height: `${h}%`, animationDelay: `${i * 0.12}s` }} />)}
                </div>
                <div className="lp-ring" />
              </div>
              <button className="lp-btn small" tabIndex={-1} onClick={onEnter}>Try it now</button>
            </div>
            <DataTrain />
          </div>
        </div>

        <div className="lp-pipeline">
          {PIPELINE.map(({ label, icon: Icon }, i) => (
            <div className="lp-node-wrap" key={label}>
              <div className="lp-node">
                <div><Icon size={24} /></div>
                <span>{label}</span>
              </div>
              {i < PIPELINE.length - 1 && <div className="lp-wire"><b style={{ animationDelay: `${i * 0.45}s` }} /></div>}
            </div>
          ))}
        </div>
      </header>

      <section className="lp-section soft" id="why">
        <div className="lp-head">
          <span className="lp-eyebrow">THE PROBLEM</span>
          <h2>From messy files to one clear picture</h2>
          <p>Most people already have the data. What is missing is a simple way to trust and read it.</p>
        </div>
        <div className="lp-compare">
          <div className="lp-panel">
            <small>BEFORE</small>
            <ul>{BEFORE.map((t) => <li key={t}><X size={15} />{t}</li>)}</ul>
          </div>
          <div className="lp-panel after">
            <small>AFTER</small>
            <ul>{AFTER.map((t) => <li key={t}><Check size={15} />{t}</li>)}</ul>
          </div>
        </div>
      </section>

      <section className="lp-section soft" id="features">
        <div className="lp-head">
          <span className="lp-eyebrow">WHAT YOU GET</span>
          <h2>Everything your data needs</h2>
        </div>
        <div className="lp-grid">
          {SERVICES.map(({ icon: Icon, title, text, tags }) => (
            <button className="lp-service" key={title} onClick={onEnter}>
              <span className="lp-icon"><Icon size={20} /></span>
              <ArrowUpRight className="lp-arrow" size={19} />
              <h3>{title}</h3>
              <p>{text}</p>
              <span className="lp-tags">{tags.map((t) => <span key={t}>{t}</span>)}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="lp-section" id="workflow">
        <div className="lp-head">
          <span className="lp-eyebrow">HOW IT WORKS</span>
          <h2>From raw data to business answers</h2>
          <p>Five connected stages. Select one to see what happens there.</p>
        </div>
        <div className="lp-stages">
          <div className="lp-tabs">
            {STAGES.map(({ name, icon: Icon }, i) => (
              <button key={name} className={i === active ? "active" : ""}
                aria-pressed={i === active} onClick={() => setActive(i)}>
                <Icon size={17} /> {name}
              </button>
            ))}
          </div>
          <div className="lp-detail" key={stage.name}>
            <small className="lp-eyebrow">STAGE 0{active + 1}</small>
            <h3>{stage.name}</h3>
            <p>{stage.text}</p>
            <div className="lp-detail-cols">
              <div>
                <small>TOOLS USED</small>
                <div className="lp-tags">{stage.tools.map((t) => <span key={t}>{t}</span>)}</div>
              </div>
              <div>
                <small>WHAT IT SOLVES</small>
                <p>{stage.solves}</p>
                <strong>{stage.result}</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="lp-cta">
        <h2>Ready to explore your data?</h2>
        <p>Upload your first file and see the dashboard.</p>
        <button className="lp-btn" onClick={onEnter}>Launch InsightX <ArrowRight size={17} /></button>
      </section>

      <footer className="lp-footer">
        <strong>InsightX</strong>
        <span>AI-Powered Data Analytics Platform</span>
        <span>© 2026 InsightX</span>
      </footer>
    </div>
  );
}