
import { useCallback, useEffect, useRef, useState } from "react";

import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  Database,
  FileSpreadsheet,
  Home,
  LayoutDashboard,
  Loader2,
  Menu,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  User,
  Users,
  IndianRupee,
  ShoppingCart,
  Rows3,
  Columns3,
  AlertTriangle,
  Copy,
  X,
  ArrowRight,
} from "lucide-react";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import LandingPage from "./LandingPage.jsx";
import "./App.css";

/* ==================================================
   BACKEND CONFIGURATION
================================================== */

const API = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");

/* ==================================================
   API HELPER
================================================== */

async function fetchAPI(endpoint, options = {}) {
  let response;

  try {
    response = await fetch(`${API}${endpoint}`, options);
  } catch {
    throw new Error(
      "Cannot connect to backend. Check your internet connection or backend URL."
    );
  }

  const responseText = await response.text();

  let data = {};

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = { detail: responseText };
    }
  }

  if (!response.ok) {
    throw new Error(
      typeof data?.detail === "string"
        ? data.detail
        : `Request failed with status ${response.status}`
    );
  }

  return data;
}

/* ==================================================
   CONSTANTS
================================================== */

const PAGES = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, needsData: false },
  { id: "upload", label: "Upload Data", icon: Upload, needsData: false },
  { id: "review", label: "Data Processing", icon: ShieldCheck, needsData: false },
  { id: "analytics", label: "Analytics", icon: BarChart3, needsData: true },
  { id: "assistant", label: "AI Assistant", icon: Bot, needsData: true },
  { id: "settings", label: "Settings", icon: Settings, needsData: false },
  { id: "profile", label: "My Profile", icon: User, needsData: false, hidden: true },
];

const SUGGESTIONS = [
  "Give me a dataset summary",
  "How many rows are there?",
  "Are there missing values?",
  "What are the averages?",
  "Show maximum values",
];

const GREETING = {
  role: "assistant",
  text: "Hi! Ask me about your dataset: rows, columns, missing values, averages, totals and more.",
};

const DEFAULT_PROFILE = {
  name: "Guest User",
  email: "",
  role: "",
  photo: "",
};

const formatNumber = (value) =>
  typeof value === "number"
    ? value.toLocaleString("en-IN", { maximumFractionDigits: 2 })
    : value ?? "—";

/* ==================================================
   PROFILE HELPERS
================================================== */

function loadProfile() {
  try {
    const saved = localStorage.getItem("insightx-profile");

    return saved
      ? { ...DEFAULT_PROFILE, ...JSON.parse(saved) }
      : DEFAULT_PROFILE;
  } catch {
    return DEFAULT_PROFILE;
  }
}

async function toSmallPhoto(file) {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);

  const canvas = document.createElement("canvas");
  canvas.width = 200;
  canvas.height = 200;

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Unable to process image.");
  }

  context.drawImage(
    image,
    (image.width - side) / 2,
    (image.height - side) / 2,
    side,
    side,
    0,
    0,
    200,
    200
  );

  return canvas.toDataURL("image/jpeg", 0.85);
}

/* ==================================================
   REUSABLE COMPONENTS
================================================== */

function Avatar({ profile, large = false }) {
  return (
    <span className={`profile-avatar ${large ? "large" : ""}`}>
      {profile.photo ? (
        <img src={profile.photo} alt="Profile" />
      ) : (
        <User size={large ? 34 : 18} />
      )}
    </span>
  );
}

function SectionHeader({ title, text, children }) {
  return (
    <div className="section-header">
      <div>
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
      {children}
    </div>
  );
}

function StatCard({ icon: Icon, color = "", label, value, hint }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}>
        <Icon size={21} />
      </div>

      <div style={{ minWidth: 0 }}>
        <p>{label}</p>
        <h2>{formatNumber(value)}</h2>
        <span>{hint}</span>
      </div>
    </div>
  );
}

function DataTable({ columns = [], rows = [], filter = "" }) {
  const query = filter.trim().toLowerCase();

  const visible = query
    ? rows.filter((row) =>
        columns.some((column) =>
          String(row[column] ?? "").toLowerCase().includes(query)
        )
      )
    : rows;

  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column}>{column}</th>
            ))}
          </tr>
        </thead>

        <tbody>
          {visible.map((row, index) => (
            <tr key={index}>
              {columns.map((column) => (
                <td key={column}>{String(row[column] ?? "—")}</td>
              ))}
            </tr>
          ))}

          {!visible.length && (
            <tr>
              <td colSpan={Math.max(columns.length, 1)}>
                No matching rows.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function EmptyState({ title, text, action, onAction }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <Database size={32} />
      </div>

      <h2>{title}</h2>
      <p>{text}</p>

      {action && (
        <button className="primary-btn" onClick={onAction}>
          {action}
          <ArrowRight size={16} />
        </button>
      )}
    </div>
  );
}

function ChartCard({ title, chart, color }) {
  const labels = Array.isArray(chart?.labels) ? chart.labels : [];
  const values = Array.isArray(chart?.values) ? chart.values : [];

  const chartData = labels.map((name, index) => ({
    name,
    value: Number(values[index]) || 0,
  }));

  return (
    <div className="chart-card">
      <h4>{title}</h4>

      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={chartData} margin={{ left: 5, right: 5 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />

          <XAxis dataKey="name" tick={{ fontSize: 11 }} />

          <YAxis
            tick={{ fontSize: 11 }}
            width={60}
            tickFormatter={(value) =>
              Intl.NumberFormat("en", {
                notation: "compact",
              }).format(value)
            }
          />

          <Tooltip formatter={(value) => formatNumber(value)} />

          <Bar
            dataKey="value"
            fill={color}
            radius={[6, 6, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ==================================================
   DASHBOARD
================================================== */

function DashboardPage({ dashboard, dataset, search, goTo, pending }) {
  if (!dashboard) {
    return (
      <>
        <SectionHeader
          title="Dashboard"
          text="Your data overview appears here."
        />

        <EmptyState
          title={pending ? "Your dataset is waiting for review" : "No dataset yet"}
          text={
            pending
              ? "Approve cleaning or keep the original data to build the dashboard."
              : "Upload a CSV or Excel file to get started."
          }
          action={pending ? "Review data" : "Upload data"}
          onAction={() => goTo(pending ? "review" : "upload")}
        />
      </>
    );
  }

  const d = dashboard;

  const business = [
    d.total_sales != null && {
      icon: IndianRupee,
      color: "green",
      label: "Total Sales",
      value: d.total_sales,
    },
    d.total_profit != null && {
      icon: Activity,
      color: "blue",
      label: "Total Profit",
      value: d.total_profit,
    },
    d.total_customers != null && {
      icon: Users,
      color: "orange",
      label: "Customers",
      value: d.total_customers,
    },
    (d.total_sales != null || d.total_profit != null) && {
      icon: ShoppingCart,
      label: "Total Orders",
      value: d.total_orders,
    },
  ].filter(Boolean);

  return (
    <>
      <SectionHeader
        title="Dashboard"
        text={`Overview of ${d.filename}`}
      >
        <span className="status-pill">Dataset active</span>
      </SectionHeader>

      <div className="stats-grid">
        <StatCard
          icon={Rows3}
          label="Total Rows"
          value={d.total_rows}
          hint="Records"
        />

        <StatCard
          icon={Columns3}
          color="blue"
          label="Columns"
          value={d.total_columns}
          hint={`${d.numeric_columns} numeric, ${d.categorical_columns} categorical`}
        />

        <StatCard
          icon={AlertTriangle}
          color="orange"
          label="Missing Values"
          value={d.total_missing_values}
          hint="Empty cells"
        />

        <StatCard
          icon={Copy}
          color="green"
          label="Duplicate Rows"
          value={d.duplicate_rows}
          hint="Repeated records"
        />
      </div>

      {business.length > 0 && (
        <>
          <h3 className="section-heading">Business metrics</h3>

          <div className="stats-grid">
            {business.map((item) => (
              <StatCard
                key={item.label}
                {...item}
                hint="From your data"
              />
            ))}
          </div>
        </>
      )}

      {dataset && (
        <div className="content-card">
          <div className="card-heading">
            <div>
              <h3>
                <Database size={18} /> Data preview
              </h3>
              <p className="muted-text">
                First 10 rows. Search filters these rows.
              </p>
            </div>

            <button
              className="text-btn"
              onClick={() => goTo("analytics")}
            >
              View analytics
            </button>
          </div>

          <DataTable
            columns={dataset.columns}
            rows={dataset.preview}
            filter={search}
          />
        </div>
      )}

      <div className="quick-actions">
        {[
          ["upload", Upload, "Upload new data", "Replace the current dataset"],
          ["analytics", BarChart3, "Explore charts", "Summaries and graphs"],
          ["assistant", Bot, "Ask the assistant", "Questions about your data"],
        ].map(([id, Icon, title, description]) => (
          <button key={id} onClick={() => goTo(id)}>
            <Icon size={22} />

            <span>
              <strong>{title}</strong>
              <small>{description}</small>
            </span>

            <ArrowRight size={16} />
          </button>
        ))}
      </div>
    </>
  );
}

/* ==================================================
   UPLOAD PAGE
================================================== */

function UploadPage({ busy, filename, onUpload }) {
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);

  function acceptFile(selectedFile) {
    if (!selectedFile) return;

    const valid = /\.(csv|xlsx|xls)$/i.test(selectedFile.name);

    if (valid) {
      setFile(selectedFile);
    }
  }

  return (
    <>
      <SectionHeader
        title="Upload Data"
        text="CSV, XLSX and XLS files are supported."
      />

      <div
        className={`upload-box ${dragging ? "dragging" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          acceptFile(event.dataTransfer.files[0]);
        }}
      >
        <div className="upload-icon">
          <Upload size={32} />
        </div>

        <h2>Drag and drop your file here</h2>
        <p>or choose it from your computer</p>

        <label className="outline-btn file-select-btn">
          Choose file

          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            hidden
            onChange={(event) => {
              acceptFile(event.target.files[0]);
              event.target.value = "";
            }}
          />
        </label>

        <span className="file-support">
          Uploading a new file replaces the current dataset.
        </span>
      </div>

      {file && (
        <div className="selected-file-card">
          <div className="file-icon">
            <FileSpreadsheet size={23} />
          </div>

          <div className="file-details">
            <strong>{file.name}</strong>
            <span>{(file.size / 1024).toFixed(1)} KB</span>
          </div>

          <button
            className="outline-btn"
            onClick={() => setFile(null)}
            disabled={busy}
          >
            Remove
          </button>

          <button
            className="primary-btn"
            onClick={() => onUpload(file)}
            disabled={busy}
          >
            {busy ? (
              <Loader2 size={16} className="spin" />
            ) : (
              <Upload size={16} />
            )}

            {busy ? "Uploading..." : "Upload and analyze"}
          </button>
        </div>
      )}

      {filename && (
        <div className="current-dataset-card">
          <div className="file-icon">
            <Database size={23} />
          </div>

          <div className="file-details">
            <strong>{filename}</strong>
            <span>Current file on the server</span>
          </div>
        </div>
      )}
    </>
  );
}

/* ==================================================
   DATA PROCESSING PAGE
================================================== */

function ReviewPage({
  report,
  pending,
  busy,
  onApprove,
  onReject,
  changes,
  goTo,
}) {
  const [options, setOptions] = useState({
    remove_duplicates: true,
    fill_missing_numeric: true,
    fill_missing_categorical: true,
  });

  if (!report) {
    return (
      <>
        <SectionHeader
          title="Data Processing"
          text="Review data quality before using it."
        />

        <EmptyState
          title="Nothing to review"
          text="Upload a dataset first."
          action="Upload data"
          onAction={() => goTo("upload")}
        />
      </>
    );
  }

  const choices = [
    ["remove_duplicates", "Remove duplicate rows", `${report.duplicate_rows} found`],
    ["fill_missing_numeric", "Fill missing numbers", "Uses the column median"],
    ["fill_missing_categorical", "Fill missing text values", "Uses the most common value"],
  ];

  return (
    <>
      <SectionHeader
        title="Data Processing"
        text={
          pending
            ? "Review the report, then choose how to continue."
            : "This dataset has been processed."
        }
      />

      <div className="dataset-summary">
        <div className="file-icon">
          <FileSpreadsheet size={23} />
        </div>

        <div>
          <strong>{report.filename}</strong>
          <span>
            {formatNumber(report.total_rows)} rows · {report.total_columns} columns
          </span>
        </div>

        <div className="quality-score">
          <span>Quality score</span>
          <strong>{formatNumber(report.quality_score)}%</strong>
        </div>
      </div>

      <div className="info-grid">
        {[
          [AlertTriangle, "Missing values", report.total_missing_values],
          [Copy, "Duplicate rows", report.duplicate_rows],
          [Columns3, "Numeric columns", report.numeric_columns],
        ].map(([Icon, title, value]) => (
          <div className="info-card" key={title}>
            <Icon size={22} />
            <h3>{title}</h3>
            <p>{formatNumber(value)}</p>
          </div>
        ))}
      </div>

      {(report.negative_value_warnings || []).length > 0 && (
        <div className="warning-card">
          <AlertTriangle size={20} />

          <div>
            <strong>Negative values (not changed automatically)</strong>

            {report.negative_value_warnings.map((warning) => (
              <p key={warning.column}>
                {warning.column}: {warning.negative_values}
              </p>
            ))}
          </div>
        </div>
      )}

      {(report.missing_columns || []).length > 0 && (
        <div className="content-card">
          <h3>Columns with missing values (before cleaning)</h3>

          <DataTable
            columns={["column", "missing", "percentage"]}
            rows={report.missing_columns}
          />
        </div>
      )}

      <div className="content-card">
        <h3>Original data preview</h3>

        <DataTable
          columns={report.columns || []}
          rows={report.preview || []}
        />
      </div>

      {pending ? (
        <div className="content-card">
          <h3>
            <Sparkles size={18} /> Cleaning options
          </h3>

          <div className="cleaning-options">
            {choices.map(([key, title, description]) => (
              <label key={key}>
                <input
                  type="checkbox"
                  checked={options[key]}
                  onChange={(event) =>
                    setOptions((current) => ({
                      ...current,
                      [key]: event.target.checked,
                    }))
                  }
                />

                <div>
                  <strong>{title}</strong>
                  <span>{description}</span>
                </div>
              </label>
            ))}
          </div>

          <div className="action-row">
            <button
              className="primary-btn"
              disabled={busy}
              onClick={() => onApprove(options)}
            >
              Approve cleaning
            </button>

            <button
              className="outline-btn"
              disabled={busy}
              onClick={onReject}
            >
              Keep original data
            </button>
          </div>
        </div>
      ) : (
        <div className="content-card">
          <h3>
            <ShieldCheck size={18} /> Processing complete
          </h3>

          {changes && (
            <p className="muted-text">
              Duplicates removed: {changes.duplicates_removed ?? 0}.
              {" "}Columns filled:{" "}
              {Object.keys(changes.numeric_missing_filled || {}).length +
                Object.keys(changes.categorical_missing_filled || {}).length}.
            </p>
          )}

          <div className="action-row">
            <button
              className="primary-btn"
              onClick={() => goTo("dashboard")}
            >
              Open dashboard
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/* ==================================================
   ANALYTICS PAGE
================================================== */

function AnalyticsPage({ analytics, charts, search }) {
  if (!analytics || !charts) {
    return (
      <EmptyState
        title="Analytics unavailable"
        text="Upload and approve a dataset to view analytics."
      />
    );
  }

  const query = search.trim().toLowerCase();

  const matches = ([name]) =>
    name.toLowerCase().includes(query);

  const summary = Object.entries(analytics.numeric_summary || {})
    .filter(matches)
    .map(([name, stats]) => ({
      Column: name,
      Count: formatNumber(stats.count),
      Total: formatNumber(stats.sum),
      Average: formatNumber(stats.average),
      Median: formatNumber(stats.median),
      Min: formatNumber(stats.minimum),
      Max: formatNumber(stats.maximum),
      "Std Dev": formatNumber(stats.standard_deviation),
    }));

  const groups = [
    [
      "Numeric columns",
      Object.entries(charts.numeric_charts || {}).filter(matches),
      "#2563eb",
    ],
    [
      "Categories (top 10)",
      Object.entries(charts.categorical_charts || {}).filter(matches),
      "#60a5fa",
    ],
  ];

  return (
    <>
      <SectionHeader
        title="Analytics"
        text="The search box filters by column name."
      />

      {summary.length > 0 && (
        <div className="content-card">
          <h3>
            <Activity size={18} /> Numerical summary
          </h3>

          <DataTable
            columns={Object.keys(summary[0])}
            rows={summary}
          />
        </div>
      )}

      {groups.map(([title, entries, color]) =>
        entries.length > 0 ? (
          <div key={title}>
            <h3 className="section-heading">{title}</h3>

            <div className="chart-grid" style={{ marginTop: 14 }}>
              {entries.map(([name, chart]) => (
                <ChartCard
                  key={name}
                  title={name}
                  chart={chart}
                  color={color}
                />
              ))}
            </div>
          </div>
        ) : null
      )}

      {!summary.length &&
        groups.every(([, entries]) => !entries.length) && (
          <EmptyState
            title="No matching columns"
            text="Try a different search."
          />
        )}
    </>
  );
}

/* ==================================================
   AI ASSISTANT
================================================== */

function AssistantPage({ messages, setMessages }) {
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const listRef = useRef(null);

  useEffect(() => {
    listRef.current?.scrollTo({
      top: listRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, sending]);

  async function ask(text) {
    const question = text.trim();

    if (!question || sending) return;

    setInput("");
    setError("");
    setSending(true);

    setMessages((list) => [
      ...list,
      { role: "user", text: question },
    ]);

    try {
      const result = await fetchAPI("/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ question }),
      });

      setMessages((list) => [
        ...list,
        {
          role: "assistant",
          text: result.answer || "No answer was returned.",
        },
      ]);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="chat-container">
      <div className="chat-heading">
        <div className="assistant-avatar">
          <Bot size={22} />
        </div>

        <div>
          <strong>InsightX Assistant</strong>
          <span>
            <i className="online-dot" />
            Answers from your current dataset
          </span>
        </div>
      </div>

      <div className="chat-messages" ref={listRef}>
        {messages.map((message, index) => (
          <div
            key={index}
            className={`chat-message ${message.role}`}
          >
            {message.role === "assistant" && (
              <div className="message-avatar">
                <Bot size={16} />
              </div>
            )}

            <div className="message-bubble">
              {message.text}
            </div>
          </div>
        ))}

        {sending && (
          <div className="chat-message assistant">
            <div className="message-avatar">
              <Bot size={16} />
            </div>

            <div className="message-bubble typing">
              Thinking...
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="chat-error">
          {error}
        </div>
      )}

      <div className="suggestion-list">
        {SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            disabled={sending}
            onClick={() => ask(suggestion)}
          >
            {suggestion}
          </button>
        ))}
      </div>

      <form
        className="chat-input-area"
        onSubmit={(event) => {
          event.preventDefault();
          ask(input);
        }}
      >
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask about your data..."
          aria-label="Question"
        />

        <button
          type="submit"
          disabled={sending || !input.trim()}
          aria-label="Send"
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  );
}

/* ==================================================
   SETTINGS
================================================== */

function SettingsPage({
  connected,
  filename,
  busy,
  onCheck,
  onClear,
}) {
  return (
    <>
      <SectionHeader
        title="Settings"
        text="Connection and dataset controls."
      />

      <div className="content-card settings-card">
        <div className="settings-row">
          <div>
            <strong>Backend server</strong>
            <p>{API}</p>
          </div>

          <span className={`status-pill ${connected ? "" : "inactive"}`}>
            {connected ? "Connected" : "Offline"}
          </span>
        </div>

        <div className="settings-row">
          <div>
            <strong>Current dataset</strong>
            <p>{filename || "No dataset uploaded"}</p>
          </div>
        </div>

        <div className="settings-actions">
          <button
            className="outline-btn"
            onClick={onCheck}
            disabled={busy}
          >
            Check connection
          </button>

          <button
            className="danger-btn"
            disabled={busy || !filename}
            onClick={() =>
              window.confirm("Clear the current dataset?") && onClear()
            }
          >
            <Trash2 size={16} />
            Clear dataset
          </button>
        </div>

        <div className="about-version">
          InsightX v3.0.0
        </div>
      </div>
    </>
  );
}

/* ==================================================
   PROFILE
================================================== */

function ProfilePage({ profile, onSave }) {
  const [form, setForm] = useState(profile);
  const [message, setMessage] = useState("");

  function change(key, value) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));

    setMessage("");
  }

  async function choosePhoto(event) {
    const file = event.target.files[0];
    event.target.value = "";

    if (!file) return;

    try {
      change("photo", await toSmallPhoto(file));
    } catch {
      setMessage("This image could not be read. Try a JPG or PNG.");
    }
  }

  function submit(event) {
    event.preventDefault();

    const saved = onSave({
      ...form,
      name: form.name.trim() || DEFAULT_PROFILE.name,
    });

    setMessage(
      saved
        ? "Profile saved."
        : "The browser could not save your profile."
    );
  }

  return (
    <>
      <SectionHeader
        title="My Profile"
        text="Your details are saved in this browser only."
      />

      <form
        className="content-card settings-card profile-form"
        onSubmit={submit}
      >
        <div className="profile-photo-row">
          <Avatar profile={form} large />

          <label className="outline-btn file-select-btn">
            Change photo

            <input
              type="file"
              accept="image/*"
              hidden
              onChange={choosePhoto}
            />
          </label>

          {form.photo && (
            <button
              type="button"
              className="danger-btn"
              onClick={() => change("photo", "")}
            >
              Remove
            </button>
          )}
        </div>

        {[
          ["name", "Full name", "text", "Your name"],
          ["email", "Email", "email", "you@example.com"],
          ["role", "Role", "text", "Student, Analyst..."],
        ].map(([key, label, type, placeholder]) => (
          <label key={key}>
            <span>{label}</span>

            <input
              type={type}
              value={form[key]}
              placeholder={placeholder}
              onChange={(event) =>
                change(key, event.target.value)
              }
            />
          </label>
        ))}

        <div className="action-row">
          <button type="submit" className="primary-btn">
            Save profile
          </button>
        </div>

        {message && (
          <p className="muted-text" role="status">
            {message}
          </p>
        )}
      </form>
    </>
  );
}

/* ==================================================
   MAIN APPLICATION
================================================== */

export default function App() {
  const [entered, setEntered] = useState(false);
  const [page, setPage] = useState("dashboard");

  const [menuOpen, setMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);

  const [profile, setProfile] = useState(loadProfile);

  const [connected, setConnected] = useState(false);
  const [status, setStatus] = useState("idle");
  const [filename, setFilename] = useState(null);

  const [report, setReport] = useState(null);
  const [changes, setChanges] = useState(null);

  const [data, setData] = useState(null);
  const [messages, setMessages] = useState([GREETING]);

  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  /* ---------- Load dataset information ---------- */

  const loadData = useCallback(async () => {
    const endpoints = [
      "/dashboard",
      "/dataset",
      "/analytics",
      "/charts",
    ];

    const [dashboard, dataset, analytics, charts] =
      await Promise.all(
        endpoints.map((endpoint) => fetchAPI(endpoint))
      );

    setData({
      dashboard,
      dataset,
      analytics,
      charts,
    });
  }, []);

  /* ---------- Check backend connection ---------- */

  const sync = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const health = await fetchAPI("/health");

      setConnected(true);
      setStatus(health.processing_status || "idle");
      setFilename(health.filename || null);

      if (health.dataset_loaded) {
        const reportData = await fetchAPI("/process/report");
        setReport(reportData);
        await loadData();
      } else {
        setReport(null);
        setData(null);
      }
    } catch (err) {
      setConnected(false);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [loadData]);

  useEffect(() => {
    if (entered) {
      sync();
    }
  }, [entered, sync]);

  /* ---------- Shared action handler ---------- */

  async function run(action) {
    setBusy(true);
    setError("");

    try {
      await action();
      setConnected(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  /* ---------- Reset frontend dataset state ---------- */

  function resetDataset() {
    setData(null);
    setChanges(null);
    setSearch("");
    setMessages([GREETING]);
  }

  /* ---------- Upload dataset ---------- */

  const upload = (file) =>
    run(async () => {
      const form = new FormData();

      form.append("file", file);

      const result = await fetchAPI("/upload", {
        method: "POST",
        body: form,
      });

      resetDataset();

      setFilename(result.filename);
      setStatus(result.status);
      setReport(result.report);

      goTo("review");
    });

  /* ---------- Approve cleaning ---------- */

  const approve = (options) =>
    run(async () => {
      const result = await fetchAPI("/process/approve", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(options),
      });

      setStatus(result.status);
      setChanges(result.changes);

      await loadData();

      goTo("dashboard");
    });

  /* ---------- Keep original dataset ---------- */

  const reject = () =>
    run(async () => {
      const result = await fetchAPI("/process/reject", {
        method: "POST",
      });

      setStatus(result.status);

      await loadData();

      goTo("dashboard");
    });

  /* ---------- Clear dataset ---------- */

  const clear = () =>
    run(async () => {
      await fetchAPI("/clear-dataset", {
        method: "DELETE",
      });

      resetDataset();

      setFilename(null);
      setReport(null);
      setStatus("idle");
    });

  /* ---------- Save profile ---------- */

  function saveProfile(next) {
    setProfile(next);

    try {
      localStorage.setItem(
        "insightx-profile",
        JSON.stringify(next)
      );

      return true;
    } catch {
      return false;
    }
  }

  /* ---------- Navigation ---------- */

  function goTo(id) {
    setProfileOpen(false);
    setPage(id);
    setSearch("");
    setMenuOpen(false);
    setNotificationsOpen(false);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  /* ---------- Landing page ---------- */

  if (!entered) {
    return (
      <LandingPage onEnter={() => setEntered(true)} />
    );
  }

  const pending = status === "pending_review";

  const current =
    PAGES.find((item) => item.id === page) || PAGES[0];

  const needsData = current.needsData && !data;

  /* ==================================================
     MAIN UI
  ================================================== */

  return (
    <div className="app-shell">

      {menuOpen && (
        <div
          className="mobile-overlay"
          onClick={() => setMenuOpen(false)}
        />
      )}

      {/* SIDEBAR */}

      <aside className={`sidebar ${menuOpen ? "mobile-open" : ""}`}>

        <div className="sidebar-brand">
          <div className="brand-icon">
            <Activity size={23} />
          </div>

          <span>
            Insight<span className="brand-highlight">X</span>
          </span>

          <button
            className="mobile-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="workspace-label">
          WORKSPACE
        </div>

        <nav className="sidebar-nav">
          {PAGES.filter((item) => !item.hidden).map(
            ({ id, label, icon: Icon, needsData: locked }) => (
              <button
                key={id}
                disabled={locked && !data}
                onClick={() => goTo(id)}
                className={`nav-item ${
                  page === id ? "active" : ""
                } ${
                  locked && !data ? "disabled" : ""
                }`}
              >
                <Icon size={19} />

                {label}

                {page === id && (
                  <span className="active-indicator" />
                )}
              </button>
            )
          )}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-status">
            <span
              className={`connection-dot ${
                connected ? "connected" : ""
              }`}
            />

            {connected
              ? "Backend connected"
              : "Backend offline"}
          </div>

          <button
            className="back-home-btn"
            onClick={() => setEntered(false)}
          >
            <Home size={17} />
            Back to home
          </button>
        </div>
      </aside>

      {/* MAIN AREA */}

      <div className="main-area">

        {/* TOPBAR */}

        <header className="topbar">

          <div className="topbar-left">
            <button
              className="mobile-menu-btn"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>

            <div>
              <h1>{current.label}</h1>
              <p>{filename || "No dataset"}</p>
            </div>
          </div>

          <div className="topbar-actions">

            {(page === "dashboard" || page === "analytics") &&
              data && (
                <label className="top-search">
                  <Search size={17} />

                  <input
                    value={search}
                    onChange={(event) =>
                      setSearch(event.target.value)
                    }
                    placeholder="Search..."
                    aria-label="Search"
                  />
                </label>
              )}

            {/* Notifications */}

            <div className="notification-wrap">
              <button
                className="top-icon-btn"
                aria-label="Notifications"
                onClick={() => {
                  setNotificationsOpen((open) => !open);
                  setProfileOpen(false);
                }}
              >
                <Bell size={18} />

                {pending && (
                  <span className="notification-dot" />
                )}
              </button>

              {notificationsOpen && (
                <div className="notification-popover">
                  <strong>Notifications</strong>

                  <p>
                    {pending
                      ? `${filename} is waiting for review.`
                      : "You're all caught up."}
                  </p>

                  {pending && (
                    <button
                      className="text-btn"
                      onClick={() => goTo("review")}
                    >
                      Review now
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Profile menu */}

            <div className="notification-wrap">
              <button
                className="profile-button"
                aria-label="Profile menu"
                aria-expanded={profileOpen}
                onClick={() => {
                  setProfileOpen((open) => !open);
                  setNotificationsOpen(false);
                }}
              >
                <Avatar profile={profile} />
              </button>

              {profileOpen && (
                <div className="notification-popover profile-menu">
                  <strong>{profile.name}</strong>

                  <p>
                    {profile.email || "No email added"}
                  </p>

                  <button onClick={() => goTo("profile")}>
                    <User size={16} />
                    My Profile
                  </button>

                  <button onClick={() => goTo("settings")}>
                    <Settings size={16} />
                    Settings
                  </button>

                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      setEntered(false);
                    }}
                  >
                    <Home size={16} />
                    Back to home
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* ERROR MESSAGE */}

        {error && (
          <div className="error-banner" role="alert">
            <AlertTriangle size={19} />

            <span>{error}</span>

            {!connected && (
              <button onClick={sync}>
                Retry
              </button>
            )}

            <button
              onClick={() => setError("")}
              aria-label="Dismiss"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* WORKSPACE */}

        <main className="workspace-content">
          <div className="page-content">

            {loading ? (
              <div className="loading-state">
                <Loader2 size={34} className="spin" />
                <span>Loading your workspace...</span>
              </div>
            ) : needsData ? (
              <EmptyState
                title="No approved dataset"
                text="Upload and review a dataset first."
                action="Upload data"
                onAction={() => goTo("upload")}
              />
            ) : page === "dashboard" ? (
              <DashboardPage
                dashboard={data?.dashboard}
                dataset={data?.dataset}
                search={search}
                goTo={goTo}
                pending={pending}
              />
            ) : page === "upload" ? (
              <UploadPage
                busy={busy}
                filename={filename}
                onUpload={upload}
              />
            ) : page === "review" ? (
              <ReviewPage
                key={filename}
                report={report}
                pending={pending}
                busy={busy}
                changes={changes}
                onApprove={approve}
                onReject={reject}
                goTo={goTo}
              />
            ) : page === "analytics" ? (
              <AnalyticsPage
                analytics={data.analytics}
                charts={data.charts}
                search={search}
              />
            ) : page === "assistant" ? (
              <AssistantPage
                messages={messages}
                setMessages={setMessages}
              />
            ) : page === "profile" ? (
              <ProfilePage
                profile={profile}
                onSave={saveProfile}
              />
            ) : (
              <SettingsPage
                connected={connected}
                filename={filename}
                busy={busy}
                onCheck={sync}
                onClear={clear}
              />
            )}
          </div>
        </main>

        {/* FOOTER */}

        <footer className="workspace-footer">
          <span>© 2026 InsightX</span>
          <span>AI-Powered Data Analytics Platform</span>
        </footer>

      </div>
    </div>
  );
}
