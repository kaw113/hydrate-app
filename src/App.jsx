import { registerSW, subscribeToPush, sendPush } from "./usePush.js";
import { useState, useEffect, useRef, useCallback } from "react";

const BOTTLE_SIZES = [
  { label: "8 oz", oz: 8 },
  { label: "12 oz", oz: 12 },
  { label: "16 oz", oz: 16 },
  { label: "20 oz", oz: 20 },
  { label: "32 oz", oz: 32 },
];

const DAILY_GOAL_OPTIONS = [48, 64, 80, 96, 128];

const PRESET_SCHEDULES = [
  { label: "Morning", startTime: "07:00", endTime: "10:00", intervalMin: 30, triggerOz: 0, icon: "🌅" },
  { label: "Midday", startTime: "11:00", endTime: "14:00", intervalMin: 45, triggerOz: 16, icon: "☀️" },
  { label: "Afternoon", startTime: "14:00", endTime: "17:00", intervalMin: 45, triggerOz: 32, icon: "🌤️" },
  { label: "Evening", startTime: "17:00", endTime: "21:00", intervalMin: 60, triggerOz: 48, icon: "🌙" },
];

function to24(timeStr) {
  const [h, m] = timeStr.split(":").map(Number);
  return h * 60 + m;
}

function nowMinutes() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

function fmt12(timeStr) {
  if (!timeStr) return "";
  const [h, m] = timeStr.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${m.toString().padStart(2, "0")} ${ampm}`;
}

function isInWindow(startTime, endTime) {
  const now = nowMinutes();
  const start = to24(startTime);
  const end = to24(endTime);
  if (start <= end) return now >= start && now < end;
  return now >= start || now < end;
}

function WaveFill({ percent }) {
  const clamp = Math.min(100, Math.max(0, percent));
  const fillHeight = clamp;
  return (
    <svg viewBox="0 0 200 200" style={{ display: "block", width: "100%", height: "100%" }}>
      <defs>
        <clipPath id="bottle-clip">
          <path d="M70,20 L70,10 Q70,5 75,5 L125,5 Q130,5 130,10 L130,20 Q145,25 150,40 L155,60 Q160,70 160,85 L160,175 Q160,195 140,195 L60,195 Q40,195 40,175 L40,85 Q40,70 45,60 L50,40 Q55,25 70,20 Z" />
        </clipPath>
        <linearGradient id="water-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#0ea5e9" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="bottle-grad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="rgba(186,230,253,0.35)" />
          <stop offset="40%" stopColor="rgba(224,242,254,0.15)" />
          <stop offset="100%" stopColor="rgba(186,230,253,0.25)" />
        </linearGradient>
      </defs>
      <path d="M70,20 L70,10 Q70,5 75,5 L125,5 Q130,5 130,10 L130,20 Q145,25 150,40 L155,60 Q160,70 160,85 L160,175 Q160,195 140,195 L60,195 Q40,195 40,175 L40,85 Q40,70 45,60 L50,40 Q55,25 70,20 Z" fill="url(#bottle-grad)" stroke="rgba(186,230,253,0.6)" strokeWidth="2" />
      <g clipPath="url(#bottle-clip)">
        <rect x="0" y={200 - fillHeight * 1.9} width="200" height={fillHeight * 1.9 + 10} fill="url(#water-grad)" style={{ transition: "y 0.8s cubic-bezier(0.34,1.56,0.64,1)" }} />
        <path d={`M0,${200 - fillHeight * 1.9} Q25,${200 - fillHeight * 1.9 - 6} 50,${200 - fillHeight * 1.9} Q75,${200 - fillHeight * 1.9 + 6} 100,${200 - fillHeight * 1.9} Q125,${200 - fillHeight * 1.9 - 6} 150,${200 - fillHeight * 1.9} Q175,${200 - fillHeight * 1.9 + 6} 200,${200 - fillHeight * 1.9} L200,210 L0,210 Z`} fill="rgba(125,211,252,0.5)">
          <animate attributeName="d" dur="2s" repeatCount="indefinite"
            values={`M0,${200 - fillHeight * 1.9} Q25,${200 - fillHeight * 1.9 - 6} 50,${200 - fillHeight * 1.9} Q75,${200 - fillHeight * 1.9 + 6} 100,${200 - fillHeight * 1.9} Q125,${200 - fillHeight * 1.9 - 6} 150,${200 - fillHeight * 1.9} Q175,${200 - fillHeight * 1.9 + 6} 200,${200 - fillHeight * 1.9} L200,210 L0,210 Z;M0,${200 - fillHeight * 1.9 + 5} Q25,${200 - fillHeight * 1.9 - 4} 50,${200 - fillHeight * 1.9 + 5} Q75,${200 - fillHeight * 1.9 + 9} 100,${200 - fillHeight * 1.9 + 4} Q125,${200 - fillHeight * 1.9 - 4} 150,${200 - fillHeight * 1.9 + 5} Q175,${200 - fillHeight * 1.9 + 9} 200,${200 - fillHeight * 1.9 + 4} L200,210 L0,210 Z;M0,${200 - fillHeight * 1.9} Q25,${200 - fillHeight * 1.9 - 6} 50,${200 - fillHeight * 1.9} Q75,${200 - fillHeight * 1.9 + 6} 100,${200 - fillHeight * 1.9} Q125,${200 - fillHeight * 1.9 - 6} 150,${200 - fillHeight * 1.9} Q175,${200 - fillHeight * 1.9 + 6} 200,${200 - fillHeight * 1.9} L200,210 L0,210 Z`} />
        </path>
        <ellipse cx="72" cy={200 - fillHeight * 1.9 + 10} rx="10" ry="3" fill="rgba(255,255,255,0.25)" />
      </g>
      <path d="M65,40 Q60,80 62,140" stroke="rgba(255,255,255,0.3)" strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function Ripple({ x, y, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 600); return () => clearTimeout(t); }, [onDone]);
  return <span style={{ position: "absolute", left: x - 20, top: y - 20, width: 40, height: 40, borderRadius: "50%", background: "rgba(56,189,248,0.4)", pointerEvents: "none", animation: "ripple 0.6s ease-out forwards" }} />;
}

function TimelineBar({ startTime, endTime, active }) {
  const startMin = to24(startTime);
  const endMin = to24(endTime);
  const nowMin = nowMinutes();
  const total = 24 * 60;
  const startPct = (startMin / total) * 100;
  const widthPct = Math.max(2, ((endMin - startMin + total) % total) / total * 100);
  const nowPct = (nowMin / total) * 100;

  return (
    <div style={{ position: "relative", height: 28, background: "rgba(255,255,255,0.05)", borderRadius: 999, overflow: "hidden", marginTop: 8 }}>
      <div style={{ position: "absolute", top: 0, left: `${startPct}%`, width: `${widthPct}%`, height: "100%", background: active ? "linear-gradient(90deg,rgba(14,165,233,0.5),rgba(56,189,248,0.4))" : "rgba(255,255,255,0.08)", borderRadius: 999, transition: "background 0.3s" }} />
      <div style={{ position: "absolute", top: 2, bottom: 2, left: `calc(${nowPct}% - 1px)`, width: 2, background: "#f59e0b", borderRadius: 999, boxShadow: "0 0 6px rgba(245,158,11,0.8)" }} />
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 8px", fontSize: 10, color: "rgba(224,242,254,0.5)", pointerEvents: "none", fontWeight: 600 }}>
        <span>{fmt12(startTime)}</span>
        <span style={{ color: "rgba(245,158,11,0.85)", fontSize: 9 }}>▲ now</span>
        <span>{fmt12(endTime)}</span>
      </div>
    </div>
  );
}

export default function WaterTracker() {
  const [intake, setIntake] = useState(0);
  const [goal, setGoal] = useState(64);
  const [bottleSize, setBottleSize] = useState(16);
  const [log, setLog] = useState([]);
  const [tab, setTab] = useState("track");
  const [ripples, setRipples] = useState([]);
  const [notification, setNotification] = useState(null);
  const [expandedAlert, setExpandedAlert] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  const [alerts, setAlerts] = useState([
    { id: 1, label: "Morning Hydration", icon: "🌅", startTime: "07:00", endTime: "10:00", intervalMin: 30, triggerOz: 0, enabled: true },
    { id: 2, label: "Afternoon Push", icon: "☀️", startTime: "13:00", endTime: "17:00", intervalMin: 45, triggerOz: 32, enabled: true },
  ]);

  const [pushSub, setPushSub] = useState(null);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushLoading, setPushLoading] = useState(false);
  const [pushError, setPushError] = useState(null);

  const alertTimers = useRef({});
  const notifTimeout = useRef(null);

  useEffect(() => {
    const t = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  // Register service worker and restore push subscription on mount
  useEffect(() => {
    registerSW().then(async (reg) => {
      const existing = await reg.pushManager.getSubscription();
      if (existing) {
        setPushSub(existing);
        setPushEnabled(true);
      }
    }).catch(() => {});
  }, []);

  async function enablePush() {
    setPushLoading(true);
    setPushError(null);
    try {
      const reg = await registerSW();
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') throw new Error('Permission denied. Enable notifications in your browser settings.');
      const sub = await subscribeToPush(reg);
      setPushSub(sub);
      setPushEnabled(true);
    } catch (err) {
      setPushError(err.message);
    } finally {
      setPushLoading(false);
    }
  }

  async function disablePush() {
    if (pushSub) await pushSub.unsubscribe();
    setPushSub(null);
    setPushEnabled(false);
  }

  const percent = Math.min(100, (intake / goal) * 100);
  const remaining = Math.max(0, goal - intake);

  const fireAlert = useCallback((alert) => {
    if (notifTimeout.current) clearTimeout(notifTimeout.current);
    setNotification({ label: alert.label, icon: alert.icon, id: Date.now() });
    notifTimeout.current = setTimeout(() => setNotification(null), 5000);
    // Also send background push if subscribed
    if (pushSub) {
      sendPush(pushSub, `${alert.icon} ${alert.label}`, "Time to drink some water! 💧").catch(() => {});
    }
  }, [pushSub]);

  useEffect(() => {
    function checkAlerts() {
      alerts.forEach((alert) => {
        if (!alert.enabled) {
          if (alertTimers.current[alert.id]) { clearInterval(alertTimers.current[alert.id]); delete alertTimers.current[alert.id]; }
          return;
        }
        const inWindow = isInWindow(alert.startTime, alert.endTime);
        const ozMet = intake >= alert.triggerOz;
        const shouldFire = inWindow && ozMet;

        if (shouldFire && !alertTimers.current[alert.id]) {
          alertTimers.current[alert.id] = setInterval(() => {
            if (isInWindow(alert.startTime, alert.endTime)) fireAlert(alert);
            else { clearInterval(alertTimers.current[alert.id]); delete alertTimers.current[alert.id]; }
          }, alert.intervalMin * 60 * 1000);
        } else if (!shouldFire && alertTimers.current[alert.id]) {
          clearInterval(alertTimers.current[alert.id]);
          delete alertTimers.current[alert.id];
        }
      });
    }
    checkAlerts();
    return () => { Object.values(alertTimers.current).forEach(clearInterval); alertTimers.current = {}; };
  }, [alerts, intake, fireAlert]);

  function addWater(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    setRipples((r) => [...r, { id: Date.now(), x: e.clientX - rect.left, y: e.clientY - rect.top }]);
    setIntake((i) => i + bottleSize);
    setLog((l) => [{ time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), oz: bottleSize }, ...l]);
  }

  function undoLast() {
    if (!log.length) return;
    setIntake((i) => Math.max(0, i - log[0].oz));
    setLog((l) => l.slice(1));
  }

  function updateAlert(id, field, value) {
    setAlerts((a) => a.map((al) => al.id === id ? { ...al, [field]: value } : al));
  }

  function deleteAlert(id) {
    if (alertTimers.current[id]) { clearInterval(alertTimers.current[id]); delete alertTimers.current[id]; }
    setAlerts((a) => a.filter((al) => al.id !== id));
    if (expandedAlert === id) setExpandedAlert(null);
  }

  function addAlert() {
    const id = Date.now();
    setAlerts((a) => [...a, { id, label: "New Alert", icon: "💧", startTime: "09:00", endTime: "17:00", intervalMin: 60, triggerOz: 0, enabled: true }]);
    setExpandedAlert(id);
  }

  function addPreset(preset) {
    const id = Date.now();
    setAlerts((a) => [...a, { id, ...preset, enabled: true }]);
    setExpandedAlert(id);
  }

  const ICONS = ["💧", "🌅", "☀️", "🌤️", "🌙", "⚡", "🏃", "💪", "🎯", "⏰"];
  const status = percent >= 100 ? "🎉 Goal reached!" : percent >= 75 ? "Almost there!" : percent >= 50 ? "Halfway done" : percent >= 25 ? "Keep it up" : "Stay hydrated!";

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", minHeight: "100vh", background: "linear-gradient(135deg, #0f172a 0%, #0c2340 50%, #0f2a3f 100%)", color: "#e0f2fe", display: "flex", flexDirection: "column", alignItems: "center", paddingBottom: 48 }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=Playfair+Display:wght@700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        @keyframes ripple { 0%{transform:scale(0);opacity:1} 100%{transform:scale(4);opacity:0} }
        @keyframes slideDown { from{transform:translateY(-30px) translateX(-50%);opacity:0} to{transform:translateY(0) translateX(-50%);opacity:1} }
        @keyframes pulse { 0%,100%{box-shadow:0 6px 30px rgba(14,165,233,0.45)} 50%{box-shadow:0 6px 40px rgba(14,165,233,0.75)} }
        @keyframes fadeIn { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:translateY(0)} }
        .tab-btn { background:none; border:none; cursor:pointer; padding:10px 20px; border-radius:999px; font-family:inherit; font-size:14px; font-weight:600; letter-spacing:0.03em; transition:all 0.2s; color:#7dd3fc; }
        .tab-btn.active { background:rgba(56,189,248,0.15); color:#38bdf8; box-shadow:0 0 0 1px rgba(56,189,248,0.3); }
        .add-btn { position:relative; overflow:hidden; background:linear-gradient(135deg,#0ea5e9,#38bdf8); border:none; border-radius:18px; padding:18px 36px; font-family:inherit; font-size:17px; font-weight:700; color:#0f172a; cursor:pointer; transition:transform 0.15s; animation:pulse 2.5s infinite; letter-spacing:0.01em; }
        .add-btn:hover { transform:translateY(-2px); }
        .add-btn:active { transform:translateY(1px); }
        .size-btn { background:rgba(255,255,255,0.05); border:1px solid rgba(56,189,248,0.2); border-radius:10px; padding:8px 14px; font-family:inherit; font-size:13px; color:#7dd3fc; cursor:pointer; transition:all 0.2s; }
        .size-btn.selected { background:rgba(56,189,248,0.15); border-color:#38bdf8; color:#e0f2fe; }
        .goal-btn { background:rgba(255,255,255,0.05); border:1px solid rgba(56,189,248,0.15); border-radius:8px; padding:6px 12px; font-family:inherit; font-size:12px; color:#7dd3fc; cursor:pointer; transition:all 0.2s; }
        .goal-btn.selected { background:rgba(56,189,248,0.15); border-color:#38bdf8; color:#e0f2fe; }
        .alert-card { background:rgba(255,255,255,0.04); border:1px solid rgba(56,189,248,0.12); border-radius:18px; margin-bottom:12px; overflow:hidden; transition:border-color 0.2s; }
        .alert-card.active-card { border-color:rgba(56,189,248,0.4); box-shadow:0 0 16px rgba(56,189,248,0.08); }
        .alert-input { background:rgba(255,255,255,0.07); border:1px solid rgba(56,189,248,0.2); border-radius:8px; padding:8px 11px; font-family:inherit; font-size:13px; color:#e0f2fe; width:100%; outline:none; }
        .alert-input:focus { border-color:#38bdf8; background:rgba(56,189,248,0.08); }
        input[type="time"].alert-input { color-scheme:dark; }
        .toggle { position:relative; width:42px; height:24px; flex-shrink:0; }
        .toggle input { opacity:0; width:0; height:0; }
        .slider { position:absolute; inset:0; background:rgba(255,255,255,0.15); border-radius:999px; cursor:pointer; transition:0.3s; }
        .slider:before { content:''; position:absolute; height:18px; width:18px; left:3px; top:3px; background:white; border-radius:50%; transition:0.3s; }
        input:checked + .slider { background:#0ea5e9; }
        input:checked + .slider:before { transform:translateX(18px); }
        .icon-btn { background:rgba(255,255,255,0.06); border:1px solid rgba(56,189,248,0.15); border-radius:8px; padding:6px 9px; font-size:16px; cursor:pointer; transition:all 0.15s; }
        .icon-btn:hover { background:rgba(56,189,248,0.12); border-color:#38bdf8; transform:scale(1.1); }
        .icon-btn.sel { background:rgba(56,189,248,0.18); border-color:#38bdf8; }
        .log-item { display:flex; justify-content:space-between; padding:10px 14px; border-radius:10px; background:rgba(255,255,255,0.03); border:1px solid rgba(56,189,248,0.08); margin-bottom:8px; font-size:14px; }
        .notif { position:fixed; top:20px; left:50%; background:linear-gradient(135deg,#0ea5e9,#38bdf8); color:#0f172a; padding:14px 24px; border-radius:16px; font-weight:700; font-size:15px; animation:slideDown 0.4s ease; box-shadow:0 8px 30px rgba(14,165,233,0.5); z-index:999; white-space:nowrap; }
        .preset-pill { background:rgba(255,255,255,0.05); border:1px solid rgba(56,189,248,0.15); border-radius:10px; padding:7px 13px; font-family:inherit; font-size:12px; color:#7dd3fc; cursor:pointer; transition:all 0.2s; display:flex; align-items:center; gap:5px; }
        .preset-pill:hover { background:rgba(56,189,248,0.1); border-color:rgba(56,189,248,0.35); color:#e0f2fe; }
        .expand-section { animation:fadeIn 0.2s ease; }
        .fl { font-size:10px; color:#7dd3fc; letter-spacing:0.07em; text-transform:uppercase; margin-bottom:5px; font-weight:600; }
      `}</style>

      {notification && (
        <div className="notif" key={notification.id}>
          {notification.icon} {notification.label} — Time to drink!
        </div>
      )}

      {/* Header */}
      <div style={{ width: "100%", maxWidth: 420, padding: "32px 24px 0" }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
            <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 32, fontWeight: 700, color: "#e0f2fe", letterSpacing: "-0.02em" }}>Hydrate</h1>
            <span style={{ fontSize: 22 }}>💧</span>
          </div>
          <div style={{ fontSize: 12, color: "#7dd3fc", fontWeight: 600, background: "rgba(255,255,255,0.05)", padding: "5px 10px", borderRadius: 8 }}>
            {currentTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </div>
        </div>
        <p style={{ fontSize: 12, color: "#7dd3fc", letterSpacing: "0.05em", textTransform: "uppercase", fontWeight: 500, marginTop: 2 }}>Daily Water Tracker</p>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, margin: "20px 0 0", background: "rgba(255,255,255,0.04)", borderRadius: "999px", padding: "4px" }}>
        {[["track", "📊 Track"], ["alerts", "🔔 Alerts"], ["log", "📋 Log"]].map(([t, label]) => (
          <button key={t} className={`tab-btn${tab === t ? " active" : ""}`} onClick={() => setTab(t)}>{label}</button>
        ))}
      </div>

      <div style={{ width: "100%", maxWidth: 420, padding: "0 20px" }}>

        {/* ── TRACK ── */}
        {tab === "track" && (
          <div style={{ paddingTop: 24 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 24 }}>
              {[["Consumed", `${intake} oz`, true], ["Remaining", `${remaining} oz`, false], ["Goal", `${goal} oz`, false]].map(([label, value, hi]) => (
                <div key={label} style={{ background: hi ? "rgba(14,165,233,0.12)" : "rgba(255,255,255,0.04)", border: `1px solid ${hi ? "rgba(56,189,248,0.35)" : "rgba(255,255,255,0.08)"}`, borderRadius: 14, padding: "12px 10px", textAlign: "center" }}>
                  <div style={{ fontSize: 18, fontWeight: 700, color: hi ? "#38bdf8" : "#e0f2fe" }}>{value}</div>
                  <div style={{ fontSize: 11, color: "#7dd3fc", marginTop: 2, letterSpacing: "0.05em" }}>{label}</div>
                </div>
              ))}
            </div>

            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 20 }}>
              <div style={{ width: 160, height: 200 }}><WaveFill percent={percent} /></div>
              <div style={{ fontSize: 22, fontWeight: 700, color: "#38bdf8" }}>{Math.round(percent)}%</div>
              <div style={{ fontSize: 13, color: "#7dd3fc", marginTop: 2 }}>{status}</div>
            </div>

            <div style={{ height: 8, background: "rgba(255,255,255,0.08)", borderRadius: 999, marginBottom: 24, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${percent}%`, background: "linear-gradient(90deg,#0ea5e9,#38bdf8)", borderRadius: 999, transition: "width 0.6s cubic-bezier(0.34,1.56,0.64,1)", boxShadow: "0 0 12px rgba(56,189,248,0.6)" }} />
            </div>

            <div style={{ marginBottom: 18 }}>
              <div className="fl">Bottle Size</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {BOTTLE_SIZES.map(({ label, oz }) => (
                  <button key={oz} className={`size-btn${bottleSize === oz ? " selected" : ""}`} onClick={() => setBottleSize(oz)}>{label}</button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: 26 }}>
              <div className="fl">Daily Goal</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {DAILY_GOAL_OPTIONS.map((oz) => (
                  <button key={oz} className={`goal-btn${goal === oz ? " selected" : ""}`} onClick={() => setGoal(oz)}>{oz} oz</button>
                ))}
              </div>
            </div>

            <button className="add-btn" style={{ width: "100%" }} onClick={addWater}>
              + Log {bottleSize} oz
              {ripples.map((r) => <Ripple key={r.id} x={r.x} y={r.y} onDone={() => setRipples((rr) => rr.filter((x) => x.id !== r.id))} />)}
            </button>

            <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
              <button onClick={undoLast} style={{ flex: 1, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, padding: "11px", color: "#7dd3fc", fontFamily: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>↩ Undo</button>
              <button onClick={() => { setIntake(0); setLog([]); }} style={{ flex: 1, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, padding: "11px", color: "#7dd3fc", fontFamily: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>🔄 Reset Day</button>
            </div>

            {alerts.filter(a => a.enabled && isInWindow(a.startTime, a.endTime) && intake >= a.triggerOz).length > 0 && (
              <div style={{ marginTop: 18, background: "rgba(56,189,248,0.07)", border: "1px solid rgba(56,189,248,0.2)", borderRadius: 14, padding: "12px 14px" }}>
                <div className="fl" style={{ marginBottom: 8 }}>Active Alerts Right Now</div>
                {alerts.filter(a => a.enabled && isInWindow(a.startTime, a.endTime) && intake >= a.triggerOz).map(a => (
                  <div key={a.id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#34d399", marginBottom: 4 }}>
                    <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#34d399", display: "inline-block", boxShadow: "0 0 6px #34d399", flexShrink: 0 }} />
                    {a.icon} {a.label} · every {a.intervalMin}min
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── ALERTS ── */}
        {tab === "alerts" && (
          <div style={{ paddingTop: 20 }}>

            {/* Push notification toggle */}
            <div style={{ marginBottom: 20, background: pushEnabled ? "rgba(52,211,153,0.07)" : "rgba(255,255,255,0.04)", border: `1px solid ${pushEnabled ? "rgba(52,211,153,0.25)" : "rgba(255,255,255,0.08)"}`, borderRadius: 16, padding: "14px 16px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14, color: "#e0f2fe" }}>Background Notifications</div>
                  <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>Get pushed alerts even when the app is closed</div>
                </div>
                {pushEnabled
                  ? <button onClick={disablePush} style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.25)", borderRadius: 10, padding: "7px 14px", color: "#f87171", fontFamily: "inherit", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Turn Off</button>
                  : <button onClick={enablePush} disabled={pushLoading} style={{ background: "linear-gradient(135deg,#0ea5e9,#38bdf8)", border: "none", borderRadius: 10, padding: "7px 16px", color: "#0f172a", fontFamily: "inherit", fontSize: 12, fontWeight: 700, cursor: pushLoading ? "wait" : "pointer", opacity: pushLoading ? 0.7 : 1 }}>{pushLoading ? "Enabling…" : "Enable"}</button>
                }
              </div>
              {pushEnabled && <div style={{ marginTop: 8, fontSize: 12, color: "#34d399" }}>✓ Active — alerts will fire in the background</div>}
              {pushError && <div style={{ marginTop: 8, fontSize: 12, color: "#f87171" }}>⚠ {pushError}</div>}
            </div>

            <div style={{ marginBottom: 20 }}>
              <div className="fl" style={{ marginBottom: 10 }}>Quick Add Preset</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {PRESET_SCHEDULES.map((p) => (
                  <button key={p.label} className="preset-pill" onClick={() => addPreset(p)}>
                    <span>{p.icon}</span> {p.label}
                  </button>
                ))}
              </div>
            </div>

            {alerts.length === 0 && (
              <div style={{ textAlign: "center", padding: "32px 0", color: "#334155" }}>
                <div style={{ fontSize: 36, marginBottom: 10 }}>🔔</div>
                <div style={{ fontSize: 14 }}>No alerts yet. Add one below or use a preset!</div>
              </div>
            )}

            {alerts.map((alert) => {
              const inWindow = isInWindow(alert.startTime, alert.endTime);
              const ozMet = intake >= alert.triggerOz;
              const isActive = alert.enabled && inWindow && ozMet;
              const isExpanded = expandedAlert === alert.id;

              const statusLabel = !alert.enabled ? "DISABLED" : isActive ? "FIRING" : inWindow ? "WAITING OZ" : "OUTSIDE WINDOW";
              const statusColor = !alert.enabled ? "#475569" : isActive ? "#34d399" : inWindow ? "#f59e0b" : "#475569";
              const statusBg = !alert.enabled ? "rgba(71,85,105,0.15)" : isActive ? "rgba(52,211,153,0.1)" : inWindow ? "rgba(245,158,11,0.1)" : "rgba(71,85,105,0.1)";

              return (
                <div key={alert.id} className={`alert-card${isActive ? " active-card" : ""}`}>
                  {/* Header row */}
                  <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 16px 6px", cursor: "pointer" }} onClick={() => setExpandedAlert(isExpanded ? null : alert.id)}>
                    <span style={{ fontSize: 20, flexShrink: 0 }}>{alert.icon}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 14, color: "#e0f2fe", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{alert.label}</div>
                      <div style={{ fontSize: 11, color: "#64748b", marginTop: 1 }}>
                        {fmt12(alert.startTime)} – {fmt12(alert.endTime)} · every {alert.intervalMin}min{alert.triggerOz > 0 ? ` · after ${alert.triggerOz}oz` : ""}
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                      <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.05em", color: statusColor, background: statusBg, border: `1px solid ${statusColor}44`, borderRadius: 6, padding: "2px 7px" }}>{statusLabel}</span>
                      <label className="toggle" onClick={(e) => e.stopPropagation()}>
                        <input type="checkbox" checked={alert.enabled} onChange={(e) => updateAlert(alert.id, "enabled", e.target.checked)} />
                        <span className="slider" />
                      </label>
                      <span style={{ color: "#475569", fontSize: 11, transition: "transform 0.2s", transform: isExpanded ? "rotate(180deg)" : "rotate(0)", display: "inline-block" }}>▼</span>
                    </div>
                  </div>

                  {/* Timeline always shown */}
                  <div style={{ padding: "0 16px 12px" }}>
                    <TimelineBar startTime={alert.startTime} endTime={alert.endTime} active={isActive} />
                  </div>

                  {/* Expanded editor */}
                  {isExpanded && (
                    <div className="expand-section" style={{ padding: "0 16px 16px", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                      <div style={{ paddingTop: 14, display: "flex", flexDirection: "column", gap: 14 }}>

                        <div>
                          <div className="fl">Alert Name</div>
                          <input className="alert-input" value={alert.label} onChange={(e) => updateAlert(alert.id, "label", e.target.value)} placeholder="e.g. Morning Hydration" />
                        </div>

                        <div>
                          <div className="fl">Icon</div>
                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                            {ICONS.map((ic) => (
                              <button key={ic} className={`icon-btn${alert.icon === ic ? " sel" : ""}`} onClick={() => updateAlert(alert.id, "icon", ic)}>{ic}</button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <div className="fl">Active Time Window</div>
                          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                            <div>
                              <div style={{ fontSize: 11, color: "#64748b", marginBottom: 4 }}>Start</div>
                              <input type="time" className="alert-input" value={alert.startTime} onChange={(e) => updateAlert(alert.id, "startTime", e.target.value)} />
                            </div>
                            <div>
                              <div style={{ fontSize: 11, color: "#64748b", marginBottom: 4 }}>End</div>
                              <input type="time" className="alert-input" value={alert.endTime} onChange={(e) => updateAlert(alert.id, "endTime", e.target.value)} />
                            </div>
                          </div>
                          <TimelineBar startTime={alert.startTime} endTime={alert.endTime} active={isActive} />
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                          <div>
                            <div className="fl">Repeat Every (min)</div>
                            <input type="number" className="alert-input" value={alert.intervalMin} min={1} max={480} onChange={(e) => updateAlert(alert.id, "intervalMin", Number(e.target.value))} />
                          </div>
                          <div>
                            <div className="fl">Min Oz to Activate</div>
                            <input type="number" className="alert-input" value={alert.triggerOz} min={0} max={256} onChange={(e) => updateAlert(alert.id, "triggerOz", Number(e.target.value))} />
                          </div>
                        </div>

                        <div style={{ background: "rgba(0,0,0,0.2)", borderRadius: 10, padding: "10px 12px", fontSize: 12, color: "#7dd3fc", lineHeight: 1.9 }}>
                          <div>🕐 Window: <strong style={{ color: "#e0f2fe" }}>{fmt12(alert.startTime)} – {fmt12(alert.endTime)}</strong></div>
                          <div>💧 Activates after <strong style={{ color: "#e0f2fe" }}>{alert.triggerOz} oz</strong> <span style={{ color: intake >= alert.triggerOz ? "#34d399" : "#f87171" }}>(you have {intake} oz)</span></div>
                          <div>⏱ Fires every <strong style={{ color: "#e0f2fe" }}>{alert.intervalMin} min</strong> while in window</div>
                        </div>

                        <button onClick={() => deleteAlert(alert.id)} style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 10, padding: "10px", color: "#f87171", fontFamily: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer", width: "100%" }}>
                          🗑 Delete Alert
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            <button onClick={addAlert} style={{ width: "100%", background: "rgba(56,189,248,0.06)", border: "1px dashed rgba(56,189,248,0.3)", borderRadius: 14, padding: "14px", color: "#38bdf8", fontFamily: "inherit", fontSize: 14, fontWeight: 600, cursor: "pointer", marginTop: 4 }}>
              + Add Custom Alert
            </button>

            <div style={{ marginTop: 14, background: "rgba(245,158,11,0.06)", border: "1px solid rgba(245,158,11,0.15)", borderRadius: 12, padding: "11px 14px", fontSize: 12, color: "#fcd34d", lineHeight: 1.8 }}>
              <strong>▲ amber line</strong> = current time on each timeline.<br />
              Alerts only fire when both the time window <em>and</em> oz threshold are met.
            </div>
          </div>
        )}

        {/* ── LOG ── */}
        {tab === "log" && (
          <div style={{ paddingTop: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <span style={{ fontWeight: 600, fontSize: 15 }}>Today's Intake</span>
              <span style={{ fontSize: 13, color: "#7dd3fc" }}>{log.length} entries</span>
            </div>
            {log.length === 0 ? (
              <div style={{ textAlign: "center", padding: "40px 0", color: "#334155" }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>💧</div>
                <div style={{ fontSize: 14 }}>No entries yet. Start tracking!</div>
              </div>
            ) : (
              log.map((entry, i) => (
                <div key={i} className="log-item">
                  <span style={{ color: "#7dd3fc", fontVariantNumeric: "tabular-nums" }}>{entry.time}</span>
                  <span style={{ color: "#38bdf8", fontWeight: 600 }}>+{entry.oz} oz</span>
                </div>
              ))
            )}
            {log.length > 0 && (
              <div style={{ marginTop: 16, background: "rgba(14,165,233,0.08)", border: "1px solid rgba(56,189,248,0.2)", borderRadius: 12, padding: "12px 16px", display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontSize: 14, color: "#7dd3fc" }}>Total today</span>
                <span style={{ fontSize: 16, fontWeight: 700, color: "#38bdf8" }}>{intake} oz</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
