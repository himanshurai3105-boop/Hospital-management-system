import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../services/api";
import { HOSPITAL } from "../config/hospitalInfo";

// Hospital ki waiting area wali TV ke liye. Login nahi chahiye, patient ka naam kabhi nahi dikhta.
// /queue-display             : saare doctors
// /queue-display?spec=ENT    : sirf ek specialization (alag floor ki alag TV)

const PER_PAGE = 8;        // ek screen par itne doctor
const PAGE_SECONDS = 12;   // zyada doctor hon to itne second mein agla page
const REFRESH_MS = 8000;

const css = `
.qd { min-height: 100vh; background: radial-gradient(circle at 20% 0%, #1e3a8a 0%, #0b1220 55%, #05080f 100%); color: #fff; font-family: system-ui, sans-serif; padding: 1.5vw 2vw; cursor: default; }
.qd-head { display: flex; align-items: center; gap: 1.2vw; margin-bottom: 1.6vw; }
.qd-logo { font-size: 2.6vw; }
.qd-title { font-size: 2.2vw; font-weight: 800; margin: 0; letter-spacing: .02em; }
.qd-sub { color: #93c5fd; font-size: 1.1vw; }
.qd-clock { margin-left: auto; text-align: right; }
.qd-clock b { font-size: 2.6vw; font-variant-numeric: tabular-nums; display: block; line-height: 1; }
.qd-clock span { color: #93c5fd; font-size: 1vw; }
.qd-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(22vw, 1fr)); gap: 1.2vw; }
.qd-card { background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.12); border-radius: 1.2vw; padding: 1.2vw 1.4vw; backdrop-filter: blur(6px); animation: qdIn .5s ease both; }
.qd-doc { font-size: 1.35vw; font-weight: 700; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.qd-spec { color: #93c5fd; font-size: .95vw; display: flex; justify-content: space-between; }
.qd-now-label { margin-top: .8vw; font-size: .85vw; letter-spacing: .15em; color: #86efac; font-weight: 700; }
.qd-now { font-size: 5.2vw; font-weight: 900; line-height: 1; font-variant-numeric: tabular-nums; }
.qd-now.idle { font-size: 1.6vw; font-weight: 600; color: #94a3b8; padding: 1.6vw 0; }
.qd-flash { animation: qdFlash 1.2s ease 3; }
.qd-next { display: flex; gap: .5vw; align-items: center; margin-top: .6vw; font-size: .9vw; color: #cbd5e1; flex-wrap: wrap; }
.qd-chip { background: rgba(147,197,253,.18); border-radius: 2vw; padding: .2vw .8vw; font-weight: 700; color: #fff; font-size: 1.05vw; }
.qd-foot { display: flex; justify-content: space-between; margin-top: .8vw; font-size: .9vw; color: #94a3b8; }
.qd-empty { text-align: center; margin-top: 15vh; color: #94a3b8; font-size: 2vw; }
.qd-bar { position: fixed; bottom: 0; left: 0; right: 0; display: flex; justify-content: space-between; align-items: center; padding: .7vw 2vw; background: rgba(0,0,0,.45); font-size: .95vw; color: #cbd5e1; }
.qd-btn { background: rgba(255,255,255,.12); border: 1px solid rgba(255,255,255,.25); color: #fff; border-radius: .6vw; padding: .3vw .9vw; font-size: .9vw; margin-left: .5vw; }
.qd-dots span { display: inline-block; width: .6vw; height: .6vw; border-radius: 50%; background: rgba(255,255,255,.3); margin-left: .35vw; }
.qd-dots span.on { background: #fff; }
.qd-live { color: #86efac; }
.qd-live::before { content: ""; display: inline-block; width: .6vw; height: .6vw; border-radius: 50%; background: #22c55e; margin-right: .4vw; animation: qdPulse 1.5s infinite; }
@keyframes qdIn { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
@keyframes qdFlash { 0%,100% { color: #fff; text-shadow: none; } 50% { color: #fde047; text-shadow: 0 0 2vw rgba(253,224,71,.8); } }
@keyframes qdPulse { 0%,100% { opacity: 1; } 50% { opacity: .3; } }
@media (max-width: 900px) {
  .qd-grid { grid-template-columns: 1fr; } .qd-title { font-size: 6vw; } .qd-sub, .qd-spec, .qd-foot, .qd-next, .qd-bar { font-size: 3.4vw; }
  .qd-clock b { font-size: 7vw; } .qd-clock span { font-size: 3vw; } .qd-doc { font-size: 5vw; } .qd-now { font-size: 16vw; } .qd-now-label { font-size: 3vw; }
  .qd-chip { font-size: 3.6vw; } .qd-card { padding: 4vw; border-radius: 4vw; } .qd-bar { position: static; margin-top: 4vw; }
}
`;

const shiftIcon = { day: "☀️", night: "🌙", emergency: "🚑" };

// Chhoti "ding-dong" awaaz (koi audio file nahi chahiye)
const chime = (ctx) => {
  [880, 660].forEach((f, i) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = f;
    o.type = "sine";
    const t = ctx.currentTime + i * 0.35;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.35, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.65);
  });
};

const speak = (text) => {
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-IN";
  u.rate = 0.9;
  window.speechSynthesis.speak(u);
};

const QueueDisplay = () => {
  const [params] = useSearchParams();
  const spec = params.get("spec");
  const [doctors, setDoctors] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [offline, setOffline] = useState(false);
  const [now, setNow] = useState(new Date());
  const [page, setPage] = useState(0);
  const [flash, setFlash] = useState({});
  const [sound, setSound] = useState(false);
  const prev = useRef(null);
  const audio = useRef(null);
  const soundRef = useRef(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get("/appointments/queue/display");
      let list = res.data.doctors || [];
      if (spec) list = list.filter((d) => d.specialization?.toLowerCase() === spec.toLowerCase());

      // Kis doctor ka token badla? -> chamak + awaaz
      const changed = {};
      if (prev.current) {
        for (const d of list) {
          const old = prev.current[d.id];
          if (d.nowServing != null && old !== undefined && old !== d.nowServing) changed[d.id] = Date.now();
        }
      }
      prev.current = Object.fromEntries(list.map((d) => [d.id, d.nowServing]));
      setDoctors(list);
      setOffline(false);

      const ids = Object.keys(changed);
      if (ids.length) {
        setFlash((f) => ({ ...f, ...changed }));
        if (soundRef.current && audio.current) {
          chime(audio.current);
          ids.forEach((id) => {
            const d = list.find((x) => x.id === id);
            setTimeout(() => speak(`Token number ${d.nowServing}, please go to Doctor ${d.name}`), 900);
          });
        }
      }
    } catch {
      setOffline(true);
    } finally {
      setLoaded(true);
    }
  }, [spec]);

  useEffect(() => {
    const first = setTimeout(load, 0);
    const t = setInterval(load, REFRESH_MS);
    const c = setInterval(() => setNow(new Date()), 1000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
      clearInterval(c);
    };
  }, [load]);

  const pages = Math.max(1, Math.ceil(doctors.length / PER_PAGE));
  useEffect(() => {
    if (pages < 2) return;
    const t = setInterval(() => setPage((p) => (p + 1) % pages), PAGE_SECONDS * 1000);
    return () => clearInterval(t);
  }, [pages]);

  const enableSound = () => {
    try {
      audio.current = audio.current || new (window.AudioContext || window.webkitAudioContext)();
      audio.current.resume();
      chime(audio.current);
      soundRef.current = true;
      setSound(true);
    } catch {
      // purana browser: bina awaaz ke chalega
    }
  };

  const fullscreen = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  };

  const current = page % pages;
  const visible = doctors.slice(current * PER_PAGE, current * PER_PAGE + PER_PAGE);

  return (
    <div className="qd">
      <style>{css}</style>
      <header className="qd-head">
        <div className="qd-logo">🏥</div>
        <div>
          <h1 className="qd-title">{HOSPITAL.name}</h1>
          <div className="qd-sub">OPD Live Queue{spec ? ` · ${spec}` : ""}</div>
        </div>
        <div className="qd-clock">
          <b>{now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true })}</b>
          <span>{now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</span>
        </div>
      </header>

      {!loaded ? (
        <div className="qd-empty">Loading…</div>
      ) : doctors.length === 0 ? (
        <div className="qd-empty">No OPD queue running right now.</div>
      ) : (
        <div className="qd-grid" key={current}>
          {visible.map((d, i) => (
            <div className="qd-card" key={d.id} style={{ animationDelay: `${i * 60}ms` }}>
              <p className="qd-doc">Dr. {d.name}</p>
              <div className="qd-spec">
                <span>{d.specialization}</span>
                <span>{shiftIcon[d.shiftType] || ""}</span>
              </div>
              <div className="qd-now-label">NOW SERVING</div>
              {d.nowServing != null ? (
                <div
                  key={`${d.nowServing}-${flash[d.id] || 0}`}
                  className={`qd-now ${flash[d.id] ? "qd-flash" : ""}`}
                >
                  #{d.nowServing}
                </div>
              ) : (
                <div className="qd-now idle">Queue finished ✓</div>
              )}
              <div className="qd-next">
                {d.next.length > 0 ? (
                  <>
                    Next:
                    {d.next.map((n) => (
                      <span className="qd-chip" key={n}>#{n}</span>
                    ))}
                  </>
                ) : (
                  <span>&nbsp;</span>
                )}
              </div>
              <div className="qd-foot">
                <span>⏳ {d.waiting} waiting</span>
                <span>✅ {d.completed} seen</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="qd-bar">
        <span className={offline ? "text-warning" : "qd-live"}>
          {offline ? "⚠ Reconnecting…" : "Live"} · Please wait for your token number to be called
        </span>
        <span>
          {pages > 1 && (
            <span className="qd-dots me-2">
              {Array.from({ length: pages }, (_, i) => (
                <span key={i} className={i === current ? "on" : ""} />
              ))}
            </span>
          )}
          {!sound && (
            <button className="qd-btn" onClick={enableSound}>🔔 Enable sound</button>
          )}
          <button className="qd-btn" onClick={fullscreen}>⛶ Full screen</button>
        </span>
      </div>
    </div>
  );
};

export default QueueDisplay;
