import { useState, useEffect, useRef, useCallback } from "react";

// ─── Constantes ───────────────────────────────────────────────────────────────
const LEVELS = [
  { level: 1, name: "Rookie",   xpNeeded: 0,    color: "#888"    },
  { level: 2, name: "Warrior",  xpNeeded: 100,  color: "#4ECDC4" },
  { level: 3, name: "Fighter",  xpNeeded: 250,  color: "#3B82F6" },
  { level: 4, name: "Champion", xpNeeded: 500,  color: "#A855F7" },
  { level: 5, name: "Legend",   xpNeeded: 1000, color: "#F59E0B" },
  { level: 6, name: "BEAST",    xpNeeded: 2000, color: "#FF6B35" },
];

const XP_PER_SET     = 10;
const XP_BONUS_FINISH = 50;
const REST_DURATION   = 90; // secondes de repos par défaut

const PROGRAM = {
  "Jour 1": {
    label: "PUSH", subtitle: "Poitrine · Épaules · Triceps", color: "#FF6B35", emoji: "🔥",
    exercises: [
      { name: "Développé couché haltères",          sets: 3, reps: 12 },
      { name: "Développé militaire haltères assis",  sets: 3, reps: 12 },
      { name: "Élévations latérales",                sets: 3, reps: 15 },
      { name: "Écartés haltères couché",             sets: 3, reps: 15 },
      { name: "Pushdowns poulie haute",              sets: 3, reps: 15 },
      { name: "Dips machine ou banc",               sets: 3, reps: 12 },
    ],
  },
  "Jour 2": {
    label: "PULL", subtitle: "Dos · Biceps", color: "#4ECDC4", emoji: "💪",
    exercises: [
      { name: "Tirage horizontal câble prise neutre", sets: 4, reps: 12 },
      { name: "Lat pulldown prise large",             sets: 4, reps: 12 },
      { name: "Rowing haltère unilatéral",            sets: 3, reps: 12 },
      { name: "Face pull poulie",                     sets: 3, reps: 15 },
      { name: "Curl haltères alternés",               sets: 3, reps: 12 },
      { name: "Curl marteau",                         sets: 3, reps: 12 },
    ],
  },
  "Jour 3": {
    label: "FULL UPPER", subtitle: "Volume léger · Gainage", color: "#A855F7", emoji: "⚡",
    exercises: [
      { name: "Développé incliné haltères",       sets: 3, reps: 15    },
      { name: "Tirage horizontal prise serrée",   sets: 3, reps: 15    },
      { name: "Oiseau haltères",                  sets: 3, reps: 15    },
      { name: "Planche",                          sets: 3, reps: "30s" },
      { name: "Crunch",                           sets: 3, reps: 20    },
      { name: "Gainage latéral",                  sets: 3, reps: "20s" },
      { name: "Superman lombaires",               sets: 3, reps: 15    },
    ],
  },
  "Jour 4": {
    label: "CARDIO + CORE", subtitle: "Membres inf. · Abdos", color: "#F59E0B", emoji: "🏃",
    exercises: [
      { name: "Vélo elliptique ou couché",  sets: 1, reps: "25min" },
      { name: "Hip thrust haltère",         sets: 4, reps: 15      },
      { name: "Good morning haltères",      sets: 3, reps: 15      },
      { name: "Abduction machine",          sets: 3, reps: 20      },
      { name: "Mollets debout machine",     sets: 4, reps: 20      },
      { name: "Planche dynamique",          sets: 3, reps: 10      },
      { name: "Dead bug",                   sets: 3, reps: 10      },
      { name: "Crunch obliques",            sets: 3, reps: 15      },
    ],
  },
};

const ytUrl = (name) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(name + " tuto musculation")}`;

// ─── Storage ──────────────────────────────────────────────────────────────────
const loadStorage = () => {
  try { return JSON.parse(localStorage.getItem("workout_v4") || "{}"); }
  catch { return {}; }
};
const saveStorage = (d) => {
  try { localStorage.setItem("workout_v4", JSON.stringify(d)); } catch {}
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
const getLevelInfo = (xp) => {
  let current = LEVELS[0], next = LEVELS[1];
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (xp >= LEVELS[i].xpNeeded) { current = LEVELS[i]; next = LEVELS[i + 1] || null; break; }
  }
  return { current, next };
};

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });

const fmtSecs = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

// ─── PWA: enregistrement service worker ───────────────────────────────────────
const registerSW = () => {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/service-worker.js").catch(() => {});
    });
  }
};

// ══════════════════════════════════════════════════════════════════════════════
// COMPOSANT: XpBar
// ══════════════════════════════════════════════════════════════════════════════
const XpBar = ({ xp }) => {
  const { current, next } = getLevelInfo(xp);
  const pct = next
    ? Math.round(((xp - current.xpNeeded) / (next.xpNeeded - current.xpNeeded)) * 100)
    : 100;
  return (
    <div style={{ padding: "12px 16px 10px", background: "#161616", borderBottom: "1px solid #1e1e1e" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 10, fontWeight: 900, letterSpacing: 3, color: current.color, fontFamily: "Archivo Black, sans-serif" }}>
            LVL {current.level}
          </span>
          <span style={{ fontSize: 13, fontWeight: 700, color: current.color, fontFamily: "Archivo Black, sans-serif" }}>
            {current.name}
          </span>
        </div>
        <span style={{ fontSize: 11, color: "#444", fontFamily: "Archivo, sans-serif", letterSpacing: 1 }}>{xp} XP</span>
      </div>
      <div style={{ height: 6, background: "#222", borderRadius: 3, overflow: "hidden" }}>
        <div style={{
          height: "100%", borderRadius: 3,
          background: `linear-gradient(90deg, ${current.color}, ${next?.color || current.color})`,
          width: `${pct}%`, transition: "width 0.6s cubic-bezier(.4,2,.6,1)"
        }} />
      </div>
      {next && (
        <div style={{ fontSize: 10, color: "#3a3a3a", marginTop: 4, textAlign: "right", fontFamily: "Archivo, sans-serif" }}>
          {next.xpNeeded - xp} XP → {next.name}
        </div>
      )}
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════════════════
// COMPOSANT: RestTimer — overlay plein écran après chaque série cochée
// ══════════════════════════════════════════════════════════════════════════════
const RestTimer = ({ color, onDone, onSkip }) => {
  const [secs, setSecs] = useState(REST_DURATION);
  const [editing, setEditing] = useState(false);
  const [inputVal, setInputVal] = useState(String(REST_DURATION));
  const intervalRef = useRef(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setSecs((s) => {
        if (s <= 1) {
          clearInterval(intervalRef.current);
          if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
          onDone();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, []);

  const pct = (secs / REST_DURATION) * 100;
  const radius = 70;
  const circ = 2 * Math.PI * radius;

  const handleEditDone = () => {
    const val = parseInt(inputVal, 10);
    if (val > 0 && val <= 600) {
      clearInterval(intervalRef.current);
      setSecs(val);
      setEditing(false);
      intervalRef.current = setInterval(() => {
        setSecs((s) => {
          if (s <= 1) { clearInterval(intervalRef.current); onDone(); return 0; }
          return s - 1;
        });
      }, 1000);
    } else {
      setEditing(false);
    }
  };

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 995,
      background: "rgba(0,0,0,0.96)",
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center", gap: 20,
      animation: "fadein 0.2s ease"
    }}>
      <div style={{ fontSize: 10, color: "#444", letterSpacing: 4, fontFamily: "Archivo Black, sans-serif" }}>
        TEMPS DE REPOS
      </div>

      {/* Cercle SVG */}
      <div style={{ position: "relative", width: 180, height: 180 }}>
        <svg width="180" height="180" style={{ transform: "rotate(-90deg)" }}>
          <circle cx="90" cy="90" r={radius} fill="none" stroke="#1e1e1e" strokeWidth="6" />
          <circle
            cx="90" cy="90" r={radius} fill="none"
            stroke={color} strokeWidth="6"
            strokeDasharray={circ}
            strokeDashoffset={circ * (1 - pct / 100)}
            strokeLinecap="round"
            style={{ transition: "stroke-dashoffset 1s linear" }}
          />
        </svg>
        <div style={{
          position: "absolute", inset: 0,
          display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center"
        }}>
          {editing ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
              <input
                autoFocus
                type="number"
                value={inputVal}
                onChange={e => setInputVal(e.target.value)}
                onBlur={handleEditDone}
                onKeyDown={e => e.key === "Enter" && handleEditDone()}
                style={{
                  width: 80, textAlign: "center", fontSize: 28,
                  background: "transparent", border: "none",
                  borderBottom: `2px solid ${color}`,
                  color: "#fff", fontFamily: "Archivo Black, sans-serif", outline: "none"
                }}
              />
              <div style={{ fontSize: 10, color: "#555" }}>secondes</div>
            </div>
          ) : (
            <button
              onClick={() => { setEditing(true); setInputVal(String(secs)); }}
              style={{
                background: "transparent", border: "none", cursor: "pointer",
                display: "flex", flexDirection: "column", alignItems: "center", gap: 4
              }}
            >
              <span style={{ fontSize: 48, color: "#fff", fontFamily: "Archivo Black, sans-serif", lineHeight: 1 }}>
                {fmtSecs(secs)}
              </span>
              <span style={{ fontSize: 9, color: "#333", letterSpacing: 2 }}>TOUCHER POUR MODIFIER</span>
            </button>
          )}
        </div>
      </div>

      {/* Bouton skip */}
      <button
        onClick={onSkip}
        style={{
          background: "transparent", border: `1px solid #2a2a2a`,
          borderRadius: 10, padding: "12px 32px",
          color: "#555", fontSize: 12, letterSpacing: 2,
          cursor: "pointer", fontFamily: "Archivo Black, sans-serif"
        }}
      >
        PASSER →
      </button>

      <div style={{ fontSize: 11, color: "#2a2a2a", fontFamily: "Archivo, sans-serif" }}>
        Vibration à la fin du repos
      </div>
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════════════════
// COMPOSANT: ProgressChart — graphe de progression pour un exercice
// ══════════════════════════════════════════════════════════════════════════════
const ProgressChart = ({ exerciseName, history, color }) => {
  // Extraire les données: pour chaque séance, prendre le max de charge × reps (volume max)
  const points = [];
  Object.entries(history || {}).forEach(([date, days]) => {
    Object.entries(days).forEach(([dayKey, session]) => {
      const prog = PROGRAM[dayKey];
      if (!prog) return;
      const exIdx = prog.exercises.findIndex(e => e.name === exerciseName);
      if (exIdx === -1) return;
      const sets = Object.entries(session.sets || {})
        .filter(([k]) => k.startsWith(`${exIdx}-`))
        .filter(([, v]) => v.done && v.weight);
      if (!sets.length) return;
      const maxWeight = Math.max(...sets.map(([, v]) => parseFloat(v.weight) || 0));
      const totalVol  = sets.reduce((acc, [, v]) => acc + (parseFloat(v.weight) || 0) * (parseInt(v.reps) || 0), 0);
      points.push({ date, weight: maxWeight, volume: totalVol });
    });
  });

  points.sort((a, b) => a.date.localeCompare(b.date));

  if (points.length < 2) {
    return (
      <div style={{ padding: "20px 0", textAlign: "center", color: "#333", fontSize: 12, fontFamily: "Archivo, sans-serif" }}>
        Fais au moins 2 séances pour voir la progression
      </div>
    );
  }

  const W = 300, H = 100, PAD = { t: 10, r: 10, b: 24, l: 36 };
  const innerW = W - PAD.l - PAD.r;
  const innerH = H - PAD.t - PAD.b;

  const weights = points.map(p => p.weight);
  const minW = Math.min(...weights), maxW = Math.max(...weights);
  const range = maxW - minW || 1;

  const toX = (i) => PAD.l + (i / (points.length - 1)) * innerW;
  const toY = (w) => PAD.t + innerH - ((w - minW) / range) * innerH;

  const pathD = points.map((p, i) => `${i === 0 ? "M" : "L"}${toX(i).toFixed(1)},${toY(p.weight).toFixed(1)}`).join(" ");
  const areaD = `${pathD} L${toX(points.length - 1)},${(PAD.t + innerH).toFixed(1)} L${PAD.l},${(PAD.t + innerH).toFixed(1)} Z`;

  // Points Y axis
  const yTicks = [minW, (minW + maxW) / 2, maxW].map(v => Math.round(v));

  return (
    <div>
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ overflow: "visible" }}>
        {/* Grille horizontale */}
        {yTicks.map((t, i) => {
          const y = toY(t);
          return (
            <g key={i}>
              <line x1={PAD.l} y1={y} x2={W - PAD.r} y2={y} stroke="#1e1e1e" strokeWidth="1" />
              <text x={PAD.l - 4} y={y + 4} textAnchor="end" fill="#333" fontSize="9" fontFamily="Archivo, sans-serif">
                {t}
              </text>
            </g>
          );
        })}

        {/* Zone remplie */}
        <path d={areaD} fill={color} fillOpacity="0.08" />

        {/* Ligne */}
        <path d={pathD} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

        {/* Points + labels date */}
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={toX(i)} cy={toY(p.weight)} r="3.5" fill={color} />
            {(i === 0 || i === points.length - 1 || points.length <= 5) && (
              <text
                x={toX(i)} y={PAD.t + innerH + 14}
                textAnchor="middle" fill="#444" fontSize="8" fontFamily="Archivo, sans-serif"
              >
                {new Date(p.date).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
              </text>
            )}
          </g>
        ))}
      </svg>

      {/* Résumé chiffres */}
      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        {[
          { label: "DÉBUT",     val: `${points[0].weight} kg` },
          { label: "MAX",       val: `${Math.max(...weights)} kg`, highlight: true },
          { label: "SÉANCES",   val: points.length },
        ].map(({ label, val, highlight }) => (
          <div key={label} style={{
            flex: 1, background: "#181818", borderRadius: 8,
            padding: "8px 6px", textAlign: "center",
            border: highlight ? `1px solid ${color}30` : "1px solid #1e1e1e"
          }}>
            <div style={{ fontSize: 9, color: "#333", letterSpacing: 2, marginBottom: 4, fontFamily: "Archivo, sans-serif" }}>{label}</div>
            <div style={{ fontSize: 14, color: highlight ? color : "#e0e0e0", fontFamily: "Archivo Black, sans-serif" }}>{val}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════════════════
// COMPOSANT: FocusExercise — mode 1 exercice à la fois
// ══════════════════════════════════════════════════════════════════════════════
const FocusExercise = ({ exercise: ex, ei, total, session, onToggle, onUpdate, onNext, color, getLastValues, activeDay }) => {
  const doneCount = Array.from({ length: ex.sets }).filter((_, si) => session.sets[`${ei}-${si}`]?.done).length;
  const allDone   = doneCount === ex.sets;

  return (
    <div style={{ padding: "16px 12px 110px" }}>
      {/* Barres de progression exercices */}
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 20 }}>
        {Array.from({ length: total }).map((_, i) => (
          <div key={i} style={{
            flex: 1, height: 4, borderRadius: 2,
            background: i < ei ? "#22c55e" : i === ei ? color : "#1e1e1e",
            transition: "background 0.3s"
          }} />
        ))}
      </div>

      <div style={{ fontSize: 10, color: "#444", letterSpacing: 3, fontFamily: "Archivo, sans-serif", marginBottom: 6 }}>
        EXERCICE {ei + 1}/{total}
      </div>
      <div style={{ fontSize: 20, color: "#fff", fontFamily: "Archivo Black, sans-serif", marginBottom: 4, lineHeight: 1.2 }}>
        {ex.name}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
        <span style={{ fontSize: 12, color: "#555", fontFamily: "Archivo, sans-serif" }}>
          {ex.sets} × {typeof ex.reps === "number" ? `${ex.reps} reps` : ex.reps}
        </span>
        <a href={ytUrl(ex.name)} target="_blank" rel="noreferrer"
          style={{ fontSize: 11, color: "#e53e3e", fontFamily: "Archivo, sans-serif", textDecoration: "none", letterSpacing: 1 }}>
          ▶ tuto
        </a>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 24 }}>
        {Array.from({ length: ex.sets }).map((_, si) => {
          const key = `${ei}-${si}`, s = session.sets[key] || {};
          const lastVals = getLastValues(activeDay, ei, si);
          return (
            <div key={si} style={{ display: "flex", alignItems: "center", gap: 8, opacity: s.done ? 0.4 : 1, transition: "opacity 0.3s" }}>
              <div style={{ fontSize: 10, color: "#333", width: 18, fontFamily: "Archivo, sans-serif", flexShrink: 0 }}>S{si + 1}</div>
              <input type="number"
                placeholder={lastVals?.weight ? String(lastVals.weight) : "kg"}
                value={s.weight || ""}
                onChange={e => onUpdate(ei, si, "weight", e.target.value)}
                style={{
                  flex: 1, background: "#1e1e1e",
                  border: `1px ${!s.weight && lastVals ? "dashed" : "solid"} #252525`,
                  borderRadius: 8, padding: "10px", color: s.weight ? "#e8e8e8" : "#555",
                  fontSize: 14, fontFamily: "Archivo, sans-serif", outline: "none", minWidth: 0, textAlign: "center"
                }} />
              <input type="number"
                placeholder={lastVals?.reps ? String(lastVals.reps) : "reps"}
                value={s.reps || ""}
                onChange={e => onUpdate(ei, si, "reps", e.target.value)}
                style={{
                  flex: 1, background: "#1e1e1e",
                  border: `1px ${!s.reps && lastVals ? "dashed" : "solid"} #252525`,
                  borderRadius: 8, padding: "10px", color: s.reps ? "#e8e8e8" : "#555",
                  fontSize: 14, fontFamily: "Archivo, sans-serif", outline: "none", minWidth: 0, textAlign: "center"
                }} />
              <button onClick={() => onToggle(ei, si)} style={{
                width: 42, height: 42, borderRadius: 10,
                border: `2px solid ${s.done ? color : "#2a2a2a"}`,
                background: s.done ? color : "transparent",
                color: s.done ? "#fff" : "#333", fontSize: 18, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "all 0.15s", flexShrink: 0
              }}>
                {s.done ? "✓" : "○"}
              </button>
            </div>
          );
        })}
      </div>

      {allDone && (
        <div style={{
          background: "#0a2a0a", border: "1px solid #22c55e", borderRadius: 12,
          padding: "12px 16px", marginBottom: 16, textAlign: "center", animation: "fadein 0.3s"
        }}>
          <div style={{ fontSize: 22, marginBottom: 4 }}>💪</div>
          <div style={{ fontSize: 12, color: "#22c55e", letterSpacing: 2, fontFamily: "Archivo Black, sans-serif" }}>EXERCICE TERMINÉ</div>
        </div>
      )}

      <div style={{ position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 480, padding: "12px 14px", background: "#0d0d0d", borderTop: "1px solid #1e1e1e" }}>
        <button onClick={onNext} style={{
          width: "100%", padding: 14, background: allDone ? "#22c55e" : color,
          color: "#fff", fontSize: 14, letterSpacing: 2,
          border: "none", borderRadius: 10, cursor: "pointer",
          fontFamily: "Archivo Black, sans-serif", transition: "background 0.3s"
        }}>
          {ei === total - 1 ? `TERMINER · +${XP_BONUS_FINISH} XP BONUS` : "EXERCICE SUIVANT →"}
        </button>
      </div>
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════════════════
// APP PRINCIPALE
// ══════════════════════════════════════════════════════════════════════════════
export default function App() {
  const [data,               setData]               = useState(loadStorage);
  const [view,               setView]               = useState("home");
  const [activeDay,          setActiveDay]          = useState(null);
  const [session,            setSession]            = useState(null);
  const [levelUpMsg,         setLevelUpMsg]         = useState(null);
  const [xpFlash,            setXpFlash]            = useState(null);
  const [historyEntry,       setHistoryEntry]       = useState(null);
  const [confirmClearAll,    setConfirmClearAll]    = useState(false);
  const [confirmDeleteEntry, setConfirmDeleteEntry] = useState(null);
  const [focusMode,          setFocusMode]          = useState(false);
  const [focusIndex,         setFocusIndex]         = useState(0);
  // Timer de repos
  const [restTimer,          setRestTimer]          = useState(null); // { ei, si } | null
  // Graphe: exercice sélectionné
  const [chartExercise,      setChartExercise]      = useState(null);
  // Vue historique: onglet
  const [histTab,            setHistTab]            = useState("list"); // "list" | "stats"

  useEffect(() => { saveStorage(data); }, [data]);
  useEffect(() => { registerSW(); }, []);

  const totalXp = data.xp || 0;
  const today   = new Date().toISOString().split("T")[0];

  // ── P1: Séance du jour ───────────────────────────────────────────────────
  const getTodayActiveDay = () => {
    const hist = data.history || {};
    if (!hist[today]) return null;
    const dayKeys = Object.keys(hist[today]);
    return dayKeys.length ? dayKeys[dayKeys.length - 1] : null;
  };
  const todayActiveDay = getTodayActiveDay();

  // ── P5: Valeurs dernière séance ──────────────────────────────────────────
  const getLastValues = useCallback((dayKey, ei, si) => {
    if (!dayKey) return null;
    const hist = data.history || {};
    const sessions = Object.entries(hist)
      .filter(([date, days]) => days[dayKey] && date !== today)
      .sort(([a], [b]) => b.localeCompare(a));
    if (!sessions.length) return null;
    return sessions[0][1][dayKey]?.sets?.[`${ei}-${si}`] || null;
  }, [data.history, today]);

  // ── Démarrer / Reprendre ─────────────────────────────────────────────────
  const startSession = (dayKey) => {
    setActiveDay(dayKey); setFocusMode(false); setFocusIndex(0);
    setSession({ date: today, day: dayKey, sets: {} });
    setView("session");
  };
  const resumeSession = (dayKey) => {
    const existing = data.history?.[today]?.[dayKey];
    setActiveDay(dayKey); setFocusMode(false); setFocusIndex(0);
    setSession(existing || { date: today, day: dayKey, sets: {} });
    setView("session");
  };

  // ── Sauvegarder en cours ─────────────────────────────────────────────────
  const saveCurrentSession = useCallback(() => {
    if (!session || !activeDay) return;
    setData(prev => {
      const hist = { ...(prev.history || {}) };
      if (!hist[today]) hist[today] = {};
      hist[today][activeDay] = session;
      return { ...prev, history: hist };
    });
  }, [session, activeDay, today]);

  // ── Toggle série (XP + timer repos + pré-remplissage) ───────────────────
  const toggleSet = useCallback((ei, si) => {
    const key       = `${ei}-${si}`;
    const wasChecked = session.sets[key]?.done;
    const lastVals   = getLastValues(activeDay, ei, si);

    let extraFields = {};
    if (!wasChecked && !session.sets[key]?.weight && lastVals?.weight) {
      extraFields = { weight: lastVals.weight, reps: lastVals.reps };
    }

    setSession(prev => ({
      ...prev,
      sets: { ...prev.sets, [key]: { ...(prev.sets[key] || {}), ...extraFields, done: !wasChecked } }
    }));

    if (!wasChecked) {
      // XP
      const prevLevel = getLevelInfo(totalXp).current.level;
      const newXp     = totalXp + XP_PER_SET;
      const newLevel  = getLevelInfo(newXp).current.level;
      setXpFlash(`+${XP_PER_SET} XP`);
      setTimeout(() => setXpFlash(null), 700);
      if (navigator.vibrate) navigator.vibrate(50);
      if (newLevel > prevLevel) {
        setLevelUpMsg(getLevelInfo(newXp).current);
        setTimeout(() => setLevelUpMsg(null), 2500);
      }
      setData(prev => ({ ...prev, xp: newXp }));

      // Lancer le timer de repos
      setRestTimer({ ei, si });

      // Mode focus: avancer si exercice terminé
      if (focusMode) {
        const ex = PROGRAM[activeDay].exercises[ei];
        const sessAfter = { ...session.sets, [key]: { ...(session.sets[key] || {}), ...extraFields, done: true } };
        const allDone   = Array.from({ length: ex.sets }).every((_, s) => sessAfter[`${ei}-${s}`]?.done);
        if (allDone && focusIndex < PROGRAM[activeDay].exercises.length - 1) {
          setTimeout(() => setFocusIndex(i => i + 1), 1000);
        }
      }
    } else {
      setData(prev => ({ ...prev, xp: Math.max(0, (prev.xp || 0) - XP_PER_SET) }));
    }
  }, [session, activeDay, totalXp, focusMode, focusIndex, getLastValues]);

  const updateField = (ei, si, field, val) => {
    const key = `${ei}-${si}`;
    setSession(prev => ({ ...prev, sets: { ...prev.sets, [key]: { ...(prev.sets[key] || {}), [field]: val } } }));
  };

  const getProgress = useCallback(() => {
    if (!session || !activeDay) return { done: 0, total: 0 };
    let total = 0, done = 0;
    PROGRAM[activeDay].exercises.forEach((ex, ei) => {
      for (let s = 0; s < ex.sets; s++) {
        total++;
        if (session.sets[`${ei}-${s}`]?.done) done++;
      }
    });
    return { done, total };
  }, [session, activeDay]);

  const finishSession = () => {
    const newXp     = totalXp + XP_BONUS_FINISH;
    const prevLevel = getLevelInfo(totalXp).current.level;
    const newLevel  = getLevelInfo(newXp).current.level;
    setData(prev => {
      const hist = { ...(prev.history || {}) };
      if (!hist[today]) hist[today] = {};
      hist[today][activeDay] = session;
      return { ...prev, xp: newXp, history: hist };
    });
    if (newLevel > prevLevel) {
      setLevelUpMsg(getLevelInfo(newXp).current);
      setTimeout(() => setLevelUpMsg(null), 2500);
    }
    if (navigator.vibrate) navigator.vibrate([100, 50, 100, 50, 300]);
    setView("done");
  };

  // ── Historique ───────────────────────────────────────────────────────────
  const getAllHistory = () => {
    const hist = data.history || {};
    const entries = [];
    Object.entries(hist).forEach(([date, days]) => {
      Object.entries(days).forEach(([dayKey, s]) => entries.push({ date, dayKey, session: s }));
    });
    return entries.sort((a, b) => b.date.localeCompare(a.date));
  };

  const getLastSession = (dayKey) => {
    const hist = data.history || {};
    const entries = [];
    Object.entries(hist).forEach(([date, days]) => { if (days[dayKey]) entries.push({ date }); });
    return entries.sort((a, b) => b.date.localeCompare(a.date))[0] || null;
  };

  const deleteEntry = (date, dayKey) => {
    setData(prev => {
      const hist = { ...(prev.history || {}) };
      if (hist[date]) {
        const day = { ...hist[date] };
        delete day[dayKey];
        if (!Object.keys(day).length) delete hist[date];
        else hist[date] = day;
      }
      return { ...prev, history: hist };
    });
    setHistoryEntry(null);
    setConfirmDeleteEntry(null);
  };

  const clearAllHistory = () => {
    setData(prev => ({ ...prev, history: {} }));
    setConfirmClearAll(false);
    setView("home");
  };

  // ── Etat exercice (P4) ───────────────────────────────────────────────────
  const getExerciseState = (dayKey, sessionSets, ei) => {
    if (!sessionSets) return "idle";
    const ex      = PROGRAM[dayKey].exercises[ei];
    const allDone = Array.from({ length: ex.sets }).every((_, si) => sessionSets[`${ei}-${si}`]?.done);
    if (allDone) return "complete";
    const prevDone = Array.from({ length: ei }).every((_, i) => {
      const e = PROGRAM[dayKey].exercises[i];
      return Array.from({ length: e.sets }).every((_, si) => sessionSets[`${i}-${si}`]?.done);
    });
    return prevDone ? "next" : "idle";
  };

  // ── Tous les exercices de tous les jours (pour le graphe) ────────────────
  const allExercises = [...new Set(
    Object.values(PROGRAM).flatMap(d => d.exercises.map(e => e.name))
  )];

  const prog    = getProgress();
  const btnBase = { border: "none", borderRadius: 10, cursor: "pointer", fontFamily: "Archivo Black, Impact, sans-serif", letterSpacing: 1 };

  // ════════════════════════════════════════════════════════════════════════
  return (
    <div style={{ minHeight: "100vh", background: "#0d0d0d", fontFamily: "Archivo Black, Impact, sans-serif", color: "#f0f0f0" }}>
      <link href="https://fonts.googleapis.com/css2?family=Archivo+Black&family=Archivo:wght@400;600&display=swap" rel="stylesheet" />
      <style>{`
        @keyframes fadein  { from { opacity:0; transform:scale(0.95) } to { opacity:1; transform:scale(1) } }
        @keyframes xpPop   { 0%{opacity:1;transform:scale(0.5)} 45%{opacity:1;transform:scale(1.2)} 100%{opacity:0;transform:scale(0.95) translateY(-30px)} }
        @keyframes pulse   { 0%,100%{transform:scale(1)} 50%{transform:scale(1.1)} }
        @keyframes nextPulse { 0%,100%{box-shadow:0 0 0 0px rgba(255,255,255,0)} 50%{box-shadow:0 0 0 3px rgba(255,255,255,0.06)} }
        input[type=number]::-webkit-inner-spin-button { -webkit-appearance:none; }
        input[type=number] { -moz-appearance:textfield; }
        ::-webkit-scrollbar { width: 0; }
      `}</style>

      {/* ── Level Up ───────────────────────────────────────────────────── */}
      {levelUpMsg && (
        <div style={{ position:"fixed",inset:0,zIndex:999,display:"flex",alignItems:"center",justifyContent:"center",background:"rgba(0,0,0,0.93)",flexDirection:"column",gap:14,animation:"fadein 0.3s" }}>
          <div style={{ fontSize:60 }}>🏆</div>
          <div style={{ fontSize:26,color:levelUpMsg.color,letterSpacing:4 }}>LEVEL UP !</div>
          <div style={{ fontSize:18,color:"#fff",fontFamily:"Archivo,sans-serif" }}>Tu es maintenant <strong>{levelUpMsg.name}</strong></div>
        </div>
      )}

      {/* ── XP Flash (P2) ──────────────────────────────────────────────── */}
      {xpFlash && (
        <div style={{ position:"fixed",inset:0,zIndex:998,display:"flex",alignItems:"center",justifyContent:"center",pointerEvents:"none" }}>
          <div style={{ background:"#22c55e",color:"#fff",padding:"14px 32px",borderRadius:16,fontSize:28,fontFamily:"Archivo Black,sans-serif",letterSpacing:2,animation:"xpPop 0.7s cubic-bezier(.4,2,.6,1) forwards" }}>
            {xpFlash} ✓
          </div>
        </div>
      )}

      {/* ── Timer de repos ─────────────────────────────────────────────── */}
      {restTimer && (
        <RestTimer
          color={activeDay ? PROGRAM[activeDay].color : "#FF6B35"}
          onDone={() => setRestTimer(null)}
          onSkip={() => setRestTimer(null)}
        />
      )}

      {/* ── Confirm modals ─────────────────────────────────────────────── */}
      {confirmClearAll && (
        <div style={{ position:"fixed",inset:0,zIndex:990,display:"flex",alignItems:"center",justifyContent:"center",background:"rgba(0,0,0,0.85)",padding:20 }}>
          <div style={{ background:"#1a1a1a",borderRadius:16,padding:24,width:"100%",maxWidth:340,border:"1px solid #333",animation:"fadein 0.2s" }}>
            <div style={{ fontSize:15,marginBottom:8 }}>Effacer tout l'historique ?</div>
            <div style={{ fontSize:12,color:"#666",fontFamily:"Archivo,sans-serif",marginBottom:20 }}>Cette action est irréversible. Ton XP est conservé.</div>
            <div style={{ display:"flex",gap:10 }}>
              <button onClick={() => setConfirmClearAll(false)} style={{ ...btnBase,flex:1,padding:12,background:"#222",color:"#aaa",fontSize:13 }}>Annuler</button>
              <button onClick={clearAllHistory} style={{ ...btnBase,flex:1,padding:12,background:"#e53e3e",color:"#fff",fontSize:13 }}>Tout effacer</button>
            </div>
          </div>
        </div>
      )}
      {confirmDeleteEntry && (
        <div style={{ position:"fixed",inset:0,zIndex:990,display:"flex",alignItems:"center",justifyContent:"center",background:"rgba(0,0,0,0.85)",padding:20 }}>
          <div style={{ background:"#1a1a1a",borderRadius:16,padding:24,width:"100%",maxWidth:340,border:"1px solid #333",animation:"fadein 0.2s" }}>
            <div style={{ fontSize:15,marginBottom:8 }}>Supprimer cette séance ?</div>
            <div style={{ fontSize:12,color:"#666",fontFamily:"Archivo,sans-serif",marginBottom:20 }}>{confirmDeleteEntry.dayKey} · {formatDate(confirmDeleteEntry.date)}</div>
            <div style={{ display:"flex",gap:10 }}>
              <button onClick={() => setConfirmDeleteEntry(null)} style={{ ...btnBase,flex:1,padding:12,background:"#222",color:"#aaa",fontSize:13 }}>Annuler</button>
              <button onClick={() => deleteEntry(confirmDeleteEntry.date, confirmDeleteEntry.dayKey)} style={{ ...btnBase,flex:1,padding:12,background:"#e53e3e",color:"#fff",fontSize:13 }}>Supprimer</button>
            </div>
          </div>
        </div>
      )}

      <div style={{ maxWidth:480, margin:"0 auto", minHeight:"100vh" }}>

        {/* ══════════════════════ HOME ══════════════════════ */}
        {view === "home" && (
          <>
            <div style={{ padding:"20px 16px 0",display:"flex",justifyContent:"space-between",alignItems:"center" }}>
              <div style={{ fontSize:26,letterSpacing:5,color:"#fff" }}>LIFT<span style={{ color:"#FF6B35" }}>.</span></div>
              <button onClick={() => setView("history")} style={{ ...btnBase,background:"transparent",border:"1px solid #2a2a2a",color:"#666",padding:"6px 14px",fontSize:11,letterSpacing:2,fontFamily:"Archivo,sans-serif" }}>HISTORIQUE</button>
            </div>
            <XpBar xp={totalXp} />

            {/* P1 — Bannière reprendre */}
            {todayActiveDay && (
              <div style={{ margin:"10px 12px 0" }}>
                <button onClick={() => resumeSession(todayActiveDay)} style={{ ...btnBase,width:"100%",background:PROGRAM[todayActiveDay].color,borderRadius:14,padding:"14px 16px",display:"flex",justifyContent:"space-between",alignItems:"center",animation:"fadein 0.3s" }}>
                  <div style={{ textAlign:"left" }}>
                    <div style={{ fontSize:9,color:"rgba(255,255,255,0.65)",letterSpacing:3,marginBottom:3,fontFamily:"Archivo,sans-serif" }}>EN COURS AUJOURD'HUI</div>
                    <div style={{ fontSize:15,color:"#fff",letterSpacing:1 }}>{PROGRAM[todayActiveDay].emoji} {PROGRAM[todayActiveDay].label}</div>
                  </div>
                  <div style={{ background:"rgba(0,0,0,0.25)",borderRadius:10,padding:"8px 14px",fontSize:12,color:"#fff",letterSpacing:2 }}>REPRENDRE →</div>
                </button>
              </div>
            )}

            <div style={{ padding:`${todayActiveDay?"10px":"12px"} 12px 40px`,display:"flex",flexDirection:"column",gap:10 }}>
              {Object.entries(PROGRAM).map(([dayKey, day]) => {
                const last    = getLastSession(dayKey);
                const isToday = todayActiveDay === dayKey;
                return (
                  <div key={dayKey} style={{ background:"#181818",borderRadius:16,overflow:"hidden",border:"1px solid #1e1e1e",opacity:isToday?0.5:1,transition:"opacity 0.3s" }}>
                    <div style={{ height:4,background:day.color }} />
                    <div style={{ padding:"14px 16px" }}>
                      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12 }}>
                        <div>
                          <div style={{ fontSize:10,color:"#444",letterSpacing:3,fontFamily:"Archivo,sans-serif",marginBottom:2 }}>{dayKey}</div>
                          <div style={{ fontSize:20,color:day.color,letterSpacing:2 }}>{day.emoji} {day.label}</div>
                          <div style={{ fontSize:12,color:"#555",fontFamily:"Archivo,sans-serif",marginTop:2 }}>{day.subtitle}</div>
                        </div>
                        <div style={{ textAlign:"right" }}>
                          <div style={{ fontSize:11,color:"#444",fontFamily:"Archivo,sans-serif" }}>{day.exercises.length} exercices</div>
                          {last && <div style={{ fontSize:10,color:"#333",fontFamily:"Archivo,sans-serif",marginTop:4 }}>{formatDate(last.date)}</div>}
                        </div>
                      </div>
                      <button onClick={() => isToday ? resumeSession(dayKey) : startSession(dayKey)}
                        style={{ ...btnBase,width:"100%",padding:12,background:isToday?"#222":day.color,color:isToday?day.color:"#fff",fontSize:14,letterSpacing:2,border:isToday?`1px solid ${day.color}`:"none" }}>
                        {isToday ? "REPRENDRE" : "DÉMARRER"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ══════════════════════ SESSION ══════════════════════ */}
        {view === "session" && activeDay && session && (
          <>
            <div style={{ padding:"14px 16px 10px",background:"#161616",borderBottom:"1px solid #1e1e1e",position:"sticky",top:0,zIndex:10 }}>
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4 }}>
                <button onClick={() => { saveCurrentSession(); setView("home"); }} style={{ background:"transparent",border:"none",color:"#444",fontSize:12,cursor:"pointer",fontFamily:"Archivo,sans-serif",padding:0,letterSpacing:1 }}>← RETOUR</button>
                <button onClick={() => { setFocusMode(f => !f); setFocusIndex(0); }} style={{ background:focusMode?PROGRAM[activeDay].color:"transparent",border:`1px solid ${focusMode?PROGRAM[activeDay].color:"#2a2a2a"}`,borderRadius:20,padding:"5px 14px",color:focusMode?"#fff":"#555",fontSize:11,cursor:"pointer",fontFamily:"Archivo Black,sans-serif",letterSpacing:2,transition:"all 0.2s" }}>
                  {focusMode ? "● FOCUS" : "FOCUS"}
                </button>
              </div>
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8 }}>
                <div style={{ fontSize:17,color:PROGRAM[activeDay].color,letterSpacing:2 }}>{PROGRAM[activeDay].emoji} {PROGRAM[activeDay].label}</div>
                <div style={{ fontSize:11,color:"#555",fontFamily:"Archivo,sans-serif" }}>{prog.done}/{prog.total} séries</div>
              </div>
              <div style={{ height:8,background:"#1e1e1e",borderRadius:4,overflow:"hidden" }}>
                <div style={{ height:"100%",borderRadius:4,background:PROGRAM[activeDay].color,width:`${prog.total?Math.round((prog.done/prog.total)*100):0}%`,transition:"width 0.4s cubic-bezier(.4,2,.6,1)" }} />
              </div>
            </div>
            <XpBar xp={totalXp} />

            {focusMode ? (
              <FocusExercise
                exercise={PROGRAM[activeDay].exercises[focusIndex]}
                ei={focusIndex} total={PROGRAM[activeDay].exercises.length}
                session={session} onToggle={toggleSet} onUpdate={updateField}
                onNext={() => focusIndex < PROGRAM[activeDay].exercises.length - 1 ? setFocusIndex(i => i + 1) : finishSession()}
                color={PROGRAM[activeDay].color} getLastValues={getLastValues} activeDay={activeDay}
              />
            ) : (
              <>
                <div style={{ padding:"10px 12px 110px",display:"flex",flexDirection:"column",gap:8 }}>
                  {PROGRAM[activeDay].exercises.map((ex, ei) => {
                    const doneCount = Array.from({length:ex.sets}).filter((_,si)=>session.sets[`${ei}-${si}`]?.done).length;
                    const isComplete = doneCount === ex.sets;
                    const exState    = getExerciseState(activeDay, session.sets, ei);
                    const isNext     = exState === "next" && !isComplete;

                    return (
                      <div key={ei} style={{ background:"#181818",borderRadius:14,border:isComplete?"1px solid #22c55e":isNext?`2px solid ${PROGRAM[activeDay].color}`:"1px solid #1e1e1e",overflow:"hidden",opacity:isComplete?0.55:1,transition:"all 0.35s ease",animation:isNext&&!isComplete?"nextPulse 2s infinite":"none" }}>
                        {isComplete ? (
                          <div style={{ padding:"12px 14px",display:"flex",justifyContent:"space-between",alignItems:"center" }}>
                            <div>
                              <div style={{ fontSize:10,color:"#22c55e",letterSpacing:2,marginBottom:2,fontFamily:"Archivo Black,sans-serif" }}>✓ TERMINÉ</div>
                              <div style={{ fontSize:13,color:"#555",textDecoration:"line-through",fontFamily:"Archivo,sans-serif" }}>{ex.name}</div>
                            </div>
                            <div style={{ fontSize:24 }}>💪</div>
                          </div>
                        ) : (
                          <>
                            <div style={{ padding:"12px 14px 6px",display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:8 }}>
                              <div style={{ flex:1 }}>
                                {isNext && <div style={{ fontSize:9,color:PROGRAM[activeDay].color,letterSpacing:3,marginBottom:4,fontFamily:"Archivo Black,sans-serif" }}>→ MAINTENANT</div>}
                                <div style={{ fontSize:13,fontFamily:"Archivo,sans-serif",fontWeight:600,color:"#e0e0e0",marginBottom:4 }}>{ex.name}</div>
                                <a href={ytUrl(ex.name)} target="_blank" rel="noreferrer" style={{ fontSize:11,color:"#e53e3e",fontFamily:"Archivo,sans-serif",textDecoration:"none",letterSpacing:1 }}>▶ voir le tuto</a>
                              </div>
                              <div style={{ fontSize:10,color:doneCount===ex.sets?"#22c55e":"#444",fontFamily:"Archivo,sans-serif",letterSpacing:1,whiteSpace:"nowrap",marginTop:2 }}>
                                {doneCount}/{ex.sets} {typeof ex.reps==="number"?`× ${ex.reps}`:ex.reps}
                              </div>
                            </div>
                            <div style={{ padding:"6px 14px 12px",display:"flex",flexDirection:"column",gap:6 }}>
                              {Array.from({length:ex.sets}).map((_,si) => {
                                const key=`${ei}-${si}`, s=session.sets[key]||{};
                                const lastVals=getLastValues(activeDay,ei,si);
                                return (
                                  <div key={si} style={{ display:"flex",alignItems:"center",gap:8,opacity:s.done?0.4:1,transition:"opacity 0.3s" }}>
                                    <div style={{ fontSize:10,color:"#333",width:18,fontFamily:"Archivo,sans-serif",flexShrink:0 }}>S{si+1}</div>
                                    <input type="number" placeholder={lastVals?.weight?String(lastVals.weight):"kg"} value={s.weight||""} onChange={e=>updateField(ei,si,"weight",e.target.value)}
                                      style={{ flex:1,background:"#1e1e1e",border:`1px ${!s.weight&&lastVals?"dashed":"solid"} #252525`,borderRadius:8,padding:"8px 10px",color:s.weight?"#e8e8e8":"#555",fontSize:14,fontFamily:"Archivo,sans-serif",outline:"none",minWidth:0 }} />
                                    <input type="number" placeholder={lastVals?.reps?String(lastVals.reps):"reps"} value={s.reps||""} onChange={e=>updateField(ei,si,"reps",e.target.value)}
                                      style={{ flex:1,background:"#1e1e1e",border:`1px ${!s.reps&&lastVals?"dashed":"solid"} #252525`,borderRadius:8,padding:"8px 10px",color:s.reps?"#e8e8e8":"#555",fontSize:14,fontFamily:"Archivo,sans-serif",outline:"none",minWidth:0 }} />
                                    <button onClick={()=>toggleSet(ei,si)} style={{ width:38,height:38,borderRadius:10,border:`2px solid ${s.done?PROGRAM[activeDay].color:"#2a2a2a"}`,background:s.done?PROGRAM[activeDay].color:"transparent",color:s.done?"#fff":"#333",fontSize:17,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",transition:"all 0.15s",flexShrink:0,animation:s.done?"pulse 0.3s":"none" }}>
                                      {s.done?"✓":"○"}
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div style={{ position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:480,padding:"12px 14px",background:"#0d0d0d",borderTop:"1px solid #1e1e1e" }}>
                  <button onClick={finishSession} style={{ ...btnBase,width:"100%",padding:14,background:PROGRAM[activeDay].color,color:"#fff",fontSize:14,letterSpacing:2 }}>
                    TERMINER · +{XP_BONUS_FINISH} XP BONUS
                  </button>
                </div>
              </>
            )}
          </>
        )}

        {/* ══════════════════════ DONE ══════════════════════ */}
        {view === "done" && (
          <div style={{ display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",minHeight:"100vh",gap:16,padding:30 }}>
            <div style={{ fontSize:70 }}>💪</div>
            <div style={{ fontSize:26,letterSpacing:3 }}>SÉANCE OK</div>
            <div style={{ fontSize:13,color:"#555",fontFamily:"Archivo,sans-serif",textAlign:"center" }}>+{XP_BONUS_FINISH} XP bonus. Récupère bien.</div>
            <div style={{ width:"100%" }}><XpBar xp={totalXp} /></div>
            <button onClick={() => setView("home")} style={{ ...btnBase,marginTop:10,padding:"14px 40px",background:"#FF6B35",color:"#fff",fontSize:14,letterSpacing:2 }}>RETOUR</button>
          </div>
        )}

        {/* ══════════════════════ HISTORIQUE ══════════════════════ */}
        {view === "history" && !historyEntry && (
          <>
            <div style={{ padding:"18px 16px 0",borderBottom:"1px solid #1e1e1e" }}>
              <button onClick={() => setView("home")} style={{ background:"transparent",border:"none",color:"#444",fontSize:12,cursor:"pointer",fontFamily:"Archivo,sans-serif",padding:0,marginBottom:10,letterSpacing:1 }}>← RETOUR</button>
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12 }}>
                <div style={{ fontSize:20,letterSpacing:3 }}>HISTORIQUE</div>
                {getAllHistory().length > 0 && (
                  <button onClick={() => setConfirmClearAll(true)} style={{ ...btnBase,background:"transparent",border:"1px solid #3a1a1a",color:"#e53e3e",padding:"6px 12px",fontSize:11,letterSpacing:1,fontFamily:"Archivo,sans-serif" }}>
                    Tout effacer
                  </button>
                )}
              </div>
              {/* Onglets Liste / Stats */}
              <div style={{ display:"flex",gap:4,marginBottom:0 }}>
                {["list","stats"].map(tab => (
                  <button key={tab} onClick={() => setHistTab(tab)} style={{ ...btnBase,flex:1,padding:"8px 0",fontSize:11,letterSpacing:2,background:histTab===tab?"#fff":  "transparent",color:histTab===tab?"#0d0d0d":"#444",border:`1px solid ${histTab===tab?"#fff":"#2a2a2a"}`,borderBottom:"none",borderRadius:"8px 8px 0 0" }}>
                    {tab === "list" ? "SÉANCES" : "PROGRESSION"}
                  </button>
                ))}
              </div>
            </div>
            <XpBar xp={totalXp} />

            {/* ── Onglet SÉANCES ── */}
            {histTab === "list" && (
              getAllHistory().length === 0 ? (
                <div style={{ padding:40,textAlign:"center",color:"#333",fontFamily:"Archivo,sans-serif",fontSize:14 }}>Aucune séance encore. Lance-toi !</div>
              ) : (
                <div style={{ padding:"10px 12px 40px",display:"flex",flexDirection:"column",gap:8 }}>
                  {getAllHistory().map((e,i) => {
                    const day  = PROGRAM[e.dayKey];
                    const done = Object.values(e.session.sets||{}).filter(s=>s.done).length;
                    return (
                      <div key={i} style={{ display:"flex",alignItems:"center",background:"#181818",borderRadius:12,border:"1px solid #1e1e1e",borderLeft:`4px solid ${day.color}`,overflow:"hidden" }}>
                        <div onClick={() => setHistoryEntry(e)} style={{ flex:1,padding:"12px 14px",cursor:"pointer" }}>
                          <div style={{ color:day.color,fontSize:12,letterSpacing:2 }}>{e.dayKey} · {day.label}</div>
                          <div style={{ fontSize:11,color:"#444",fontFamily:"Archivo,sans-serif",marginTop:3 }}>{formatDate(e.date)} · {done} séries ✓</div>
                        </div>
                        <button onClick={() => setConfirmDeleteEntry(e)} style={{ ...btnBase,background:"transparent",border:"none",borderLeft:"1px solid #1e1e1e",color:"#e53e3e",padding:"0 16px",height:"100%",minHeight:56,fontSize:18,borderRadius:0 }}>✕</button>
                      </div>
                    );
                  })}
                </div>
              )
            )}

            {/* ── Onglet PROGRESSION (graphes) ── */}
            {histTab === "stats" && (
              <div style={{ padding:"10px 12px 40px" }}>
                {/* Sélecteur exercice */}
                <div style={{ marginBottom:16 }}>
                  <div style={{ fontSize:10,color:"#444",letterSpacing:2,marginBottom:8,fontFamily:"Archivo,sans-serif" }}>CHOISIR UN EXERCICE</div>
                  <div style={{ display:"flex",flexWrap:"wrap",gap:6 }}>
                    {allExercises.map(name => {
                      const dayColor = Object.values(PROGRAM).find(d => d.exercises.some(e => e.name === name))?.color || "#888";
                      const active   = chartExercise === name;
                      return (
                        <button key={name} onClick={() => setChartExercise(active ? null : name)}
                          style={{ ...btnBase,padding:"6px 10px",fontSize:10,letterSpacing:1,fontFamily:"Archivo,sans-serif",background:active?dayColor:"#181818",color:active?"#fff":"#555",border:`1px solid ${active?dayColor:"#2a2a2a"}`,borderRadius:20,transition:"all 0.15s" }}>
                          {name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {chartExercise ? (
                  <div style={{ background:"#181818",borderRadius:14,padding:"16px 14px",border:"1px solid #1e1e1e" }}>
                    <div style={{ fontSize:13,color:"#e0e0e0",fontFamily:"Archivo,sans-serif",fontWeight:600,marginBottom:4 }}>{chartExercise}</div>
                    <div style={{ fontSize:10,color:"#444",letterSpacing:2,marginBottom:12,fontFamily:"Archivo,sans-serif" }}>CHARGE MAX PAR SÉANCE (kg)</div>
                    <ProgressChart
                      exerciseName={chartExercise}
                      history={data.history}
                      color={Object.values(PROGRAM).find(d => d.exercises.some(e => e.name === chartExercise))?.color || "#FF6B35"}
                    />
                  </div>
                ) : (
                  <div style={{ padding:"30px 0",textAlign:"center",color:"#2a2a2a",fontFamily:"Archivo,sans-serif",fontSize:13 }}>
                    Sélectionne un exercice pour voir ta progression
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* ══════════════════════ HISTORIQUE DETAIL ══════════════════════ */}
        {view === "history" && historyEntry && (
          <>
            <div style={{ padding:"16px 16px 12px",borderBottom:"1px solid #1e1e1e",display:"flex",justifyContent:"space-between",alignItems:"flex-end" }}>
              <div>
                <button onClick={() => setHistoryEntry(null)} style={{ background:"transparent",border:"none",color:"#444",fontSize:12,cursor:"pointer",fontFamily:"Archivo,sans-serif",padding:0,marginBottom:8,letterSpacing:1 }}>← HISTORIQUE</button>
                <div style={{ fontSize:15,letterSpacing:2,color:PROGRAM[historyEntry.dayKey].color }}>{historyEntry.dayKey} · {formatDate(historyEntry.date)}</div>
              </div>
              <button onClick={() => setConfirmDeleteEntry(historyEntry)} style={{ ...btnBase,background:"transparent",border:"1px solid #3a1a1a",color:"#e53e3e",padding:"6px 12px",fontSize:11,letterSpacing:1,fontFamily:"Archivo,sans-serif" }}>Supprimer</button>
            </div>
            <div style={{ padding:"10px 12px 40px",display:"flex",flexDirection:"column",gap:8 }}>
              {PROGRAM[historyEntry.dayKey].exercises.map((ex,ei) => (
                <div key={ei} style={{ background:"#181818",borderRadius:12,padding:"12px 14px",border:"1px solid #1e1e1e" }}>
                  <div style={{ fontSize:13,fontFamily:"Archivo,sans-serif",fontWeight:600,marginBottom:8,color:"#e0e0e0" }}>{ex.name}</div>
                  {Array.from({length:ex.sets}).map((_,si) => {
                    const s = historyEntry.session.sets?.[`${ei}-${si}`]||{};
                    return (
                      <div key={si} style={{ display:"flex",gap:10,fontSize:12,fontFamily:"Archivo,sans-serif",color:"#555",marginBottom:4,alignItems:"center" }}>
                        <span style={{ color:"#333" }}>S{si+1}</span>
                        <span>{s.weight?`${s.weight} kg`:"—"}</span>
                        <span>{s.reps?`${s.reps} reps`:"—"}</span>
                        <span style={{ color:s.done?"#22c55e":"#2a2a2a" }}>{s.done?"✓":"○"}</span>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </>
        )}

      </div>
    </div>
  );
}
