import React, { useEffect, useRef, useState } from 'react';
import { CALIBRATION_POINTS, drawBoardOverlay, scoreAt } from '../lib/board.js';
import { applyHomography, computeHomography, invertHomography } from '../lib/homography.js';
import { DartDetector, toGray } from '../lib/detector.js';
import { detectBoard } from '../lib/autodetect.js';
import { SIM_H, SIM_W, SimulatedBoard } from '../lib/simulator.js';

const PROC_W = 480;          // frames are analysed at this width
const FIND_W = 320;          // board finding works on a smaller copy
const FRAME_MS = 100;        // about 10 frames a second is plenty for darts
const CAL_KEY = (k) => `dartboard-calibration-${k}`;
const HANDLE_NAMES = ['20', '6', '3', '11'];

/**
 * Shows the camera (or the simulated board), finds and calibrates the board, and reports each dart.
 * source: { kind: 'webcam', deviceId } | { kind: 'sim' }
 */
export default function CameraView({ source, paused, resetToken, markers, onDart, onStatus, showWires }) {
  const wrapRef = useRef(null);
  const videoRef = useRef(null);
  const overlayRef = useRef(null);
  const simRef = useRef(null);
  const st = useRef({ H: null, Hinv: null, points: null, detector: null, procCanvas: null, resetPending: true, natural: null, drag: null });
  const [mode, setMode] = useState('play'); // play | adjust | tap
  const [tapped, setTapped] = useState([]);
  const [note, setNote] = useState(null); // { kind, text }
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const [aspect, setAspect] = useState(4 / 3);
  const [hasCalibration, setHasCalibration] = useState(false);
  const [, redraw] = useState(0);

  st.current.paused = paused || mode !== 'play';
  st.current.markers = markers;
  st.current.showWires = showWires;
  st.current.mode = mode;
  st.current.tapped = tapped;
  const sourceKey = source.kind === 'sim' ? 'sim' : source.deviceId || 'default';

  function setCalibration(points, save = true) {
    try {
      const H = computeHomography(points, CALIBRATION_POINTS);
      st.current.H = H;
      st.current.Hinv = invertHomography(H);
      st.current.points = points.map((p) => ({ ...p }));
      st.current.resetPending = true;
      buildRegion();
      setHasCalibration(true);
      if (save) localStorage.setItem(CAL_KEY(sourceKey), JSON.stringify(points));
    } catch (e) {
      setNote({ kind: 'error', text: e.message });
    }
  }

  // Only look for dart changes on (and just around) the board.
  function buildRegion() {
    const s = st.current;
    if (!s.H || !s.natural || !s.detector) return;
    const { w, h } = s.natural;
    const ph = Math.round((PROC_W * h) / w);
    const mask = new Uint8Array(PROC_W * ph);
    const k = w / PROC_W;
    for (let y = 0; y < ph; y++) for (let x = 0; x < PROC_W; x++) {
      const b = applyHomography(s.H, { x: x * k, y: y * k });
      if (Math.hypot(b.x, b.y) < 200) mask[y * PROC_W + x] = 1;
    }
    s.detector.setRegion(mask);
  }

  function frameElement() {
    return source.kind === 'sim' ? simRef.current?.canvas : videoRef.current;
  }

  /** Finds the board in the current frame and calibrates from it. */
  function findBoard({ quiet = false } = {}) {
    const s = st.current, el = frameElement();
    if (!el || !s.natural) return false;
    const fh = Math.round((FIND_W * s.natural.h) / s.natural.w);
    const c = document.createElement('canvas');
    c.width = FIND_W; c.height = fh;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(el, 0, 0, FIND_W, fh);
    const found = detectBoard(ctx.getImageData(0, 0, FIND_W, fh));
    if (!found) {
      if (!quiet) setNote({ kind: 'error', text: 'No board found. Make sure the whole board is in the picture and well lit, then try again, or tap the four points yourself.' });
      return false;
    }
    const k = s.natural.w / FIND_W;
    setCalibration(found.points.map((p) => ({ x: p.x * k, y: p.y * k })));
    const pct = Math.round(found.confidence * 100);
    if (found.confidence < 0.5) {
      setMode('adjust');
      setNote({ kind: 'warn', text: `Board found, but only ${pct}% sure. Check that the green wires sit on the board's wires, and drag the yellow points onto the outer edge of the double ring if they don't.` });
    } else {
      setNote({ kind: 'ok', text: `Board found (${pct}% sure). The green wires should sit on the board's wires; press Adjust points to fine-tune.` });
    }
    return true;
  }

  // Start the source.
  useEffect(() => {
    let stream;
    let cancelled = false;
    setReady(false);
    setError('');
    setNote(null);
    setMode('play');
    const s = st.current;
    s.H = null;
    s.points = null;
    setHasCalibration(false);

    function prepare(w, h) {
      s.natural = { w, h };
      setAspect(w / h); // the frame keeps the camera's shape, so taps land where you see them
      const ph = Math.round((PROC_W * h) / w);
      s.procCanvas = document.createElement('canvas');
      s.procCanvas.width = PROC_W;
      s.procCanvas.height = ph;
      s.detector = new DartDetector(PROC_W, ph);
      s.resetPending = true;
      const saved = localStorage.getItem(CAL_KEY(sourceKey));
      if (saved) setCalibration(JSON.parse(saved), false);
      setReady(true);
      // No saved calibration: look for the board straight away (give the camera a moment to expose).
      if (!saved) setTimeout(() => { if (!cancelled && !st.current.H) findBoard({ quiet: false }); }, source.kind === 'sim' ? 50 : 1500);
    }

    if (source.kind === 'sim') {
      simRef.current = new SimulatedBoard();
      const c = simRef.current.canvas;
      c.className = 'feed';
      wrapRef.current.prepend(c);
      prepare(SIM_W, SIM_H);
      return () => { cancelled = true; c.remove(); };
    }

    navigator.mediaDevices.getUserMedia({
      video: { deviceId: source.deviceId ? { exact: source.deviceId } : undefined, width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false
    }).then((st2) => {
      if (cancelled) { st2.getTracks().forEach((t) => t.stop()); return; }
      stream = st2;
      const v = videoRef.current;
      v.srcObject = stream;
      v.onloadedmetadata = () => { v.play(); prepare(v.videoWidth, v.videoHeight); };
    }).catch((e) => setError(e.name === 'NotAllowedError' ? 'Camera permission was refused. Allow the camera in your browser settings and reload.' : `Could not open the camera: ${e.message}`));
    return () => { cancelled = true; stream?.getTracks().forEach((t) => t.stop()); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source.kind, source.deviceId]);

  useEffect(() => { st.current.resetPending = true; }, [resetToken]);

  // Analyse frames.
  useEffect(() => {
    if (!ready) return undefined;
    const s = st.current;
    const timer = setInterval(() => {
      const el = frameElement();
      if (!el || !s.procCanvas) return;
      const ctx = s.procCanvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(el, 0, 0, s.procCanvas.width, s.procCanvas.height);
      const gray = toGray(ctx.getImageData(0, 0, s.procCanvas.width, s.procCanvas.height));
      if (s.resetPending) { s.detector.setReference(gray); s.resetPending = false; onStatus?.('ready'); return; }
      const ev = s.detector.update(gray);
      if (ev.type === 'waiting') return;
      onStatus?.(ev.type);
      if (ev.type === 'dart' && !s.paused && s.H) {
        const k = s.natural.w / PROC_W;
        const point = { x: ev.tip.x * k, y: ev.tip.y * k };
        const mm = applyHomography(s.H, point);
        onDart({ ...scoreAt(mm.x, mm.y), point, mm });
      }
    }, FRAME_MS);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, source.kind]);

  // Draw the overlay.
  useEffect(() => {
    let raf;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const s = st.current;
      const c = overlayRef.current;
      if (!c || !s.natural) return;
      const r = c.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      if (c.width !== Math.round(r.width * dpr) || c.height !== Math.round(r.height * dpr)) {
        c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
      }
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, c.width, c.height);
      const k = c.width / s.natural.w;
      if (s.Hinv && (s.showWires || s.mode === 'adjust') && s.mode !== 'tap') {
        drawBoardOverlay(ctx, (x, y) => { const p = applyHomography(s.Hinv, { x, y }); return { x: p.x * k, y: p.y * k }; }, { width: 1.2 * dpr });
      }
      if (s.mode === 'adjust' && s.points) {
        s.points.forEach((p, i) => handle(ctx, p.x * k, p.y * k, HANDLE_NAMES[i], dpr, s.drag === i));
      }
      if (s.mode === 'tap') (s.tapped || []).forEach((p, i) => handle(ctx, p.x * k, p.y * k, HANDLE_NAMES[i], dpr, false));
      if (s.mode === 'play') {
        (s.markers || []).forEach((m, i) => {
          dot(ctx, m.point.x * k, m.point.y * k, '#ff3d71', 6 * dpr);
          ctx.font = `bold ${14 * dpr}px Inter, sans-serif`;
          ctx.fillStyle = '#fff';
          ctx.strokeStyle = 'rgba(0,0,0,.7)';
          ctx.lineWidth = 3 * dpr;
          const label = `${i + 1}: ${m.label}`;
          ctx.strokeText(label, m.point.x * k + 10 * dpr, m.point.y * k + 5 * dpr);
          ctx.fillText(label, m.point.x * k + 10 * dpr, m.point.y * k + 5 * dpr);
        });
      }
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, []);

  function toNatural(e) {
    const s = st.current;
    const r = overlayRef.current.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * s.natural.w, y: ((e.clientY - r.top) / r.height) * s.natural.h };
  }

  function onPointerDown(e) {
    const s = st.current;
    if (!s.natural) return;
    const p = toNatural(e);
    if (mode === 'adjust' && s.points) {
      // Grab the nearest point within reach (about 28 screen pixels).
      const r = overlayRef.current.getBoundingClientRect();
      const reach = (28 / r.width) * s.natural.w;
      let best = -1, bestD = reach;
      s.points.forEach((q, i) => { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bestD) { bestD = d; best = i; } });
      if (best >= 0) {
        s.drag = best;
        e.currentTarget.setPointerCapture(e.pointerId);
      }
      return;
    }
    if (mode === 'tap') {
      const pts = [...tapped, p];
      if (pts.length === 4) {
        setCalibration(pts);
        setTapped([]);
        setMode('adjust');
        setNote({ kind: 'ok', text: 'Calibrated. Check the green wires, drag any point to fine-tune, then press Done.' });
      } else setTapped(pts);
      return;
    }
    // Playing on the simulated board: a click throws a dart there.
    if (source.kind === 'sim' && s.H && !s.paused) simRef.current.throwAt(applyHomography(s.H, p));
  }

  function onPointerMove(e) {
    const s = st.current;
    if (s.drag == null) return;
    const pts = s.points.map((q) => ({ ...q }));
    pts[s.drag] = toNatural(e);
    try {
      const H = computeHomography(pts, CALIBRATION_POINTS);
      s.H = H; s.Hinv = invertHomography(H); s.points = pts;
    } catch { /* points in a line while dragging; ignore this position */ }
  }

  function onPointerUp() {
    const s = st.current;
    if (s.drag == null) return;
    s.drag = null;
    setCalibration(s.points);
    redraw((n) => n + 1);
  }

  // Lets the parent clear the simulated board when the darts are "pulled".
  useEffect(() => { if (source.kind === 'sim' && resetToken) simRef.current?.clear(); }, [resetToken, source.kind]);

  const tapHint = mode === 'tap' && tapped.length < 4
    ? <>Tap the <b>outer edge of the double ring</b> in the middle of the <b>{CALIBRATION_POINTS[tapped.length].name}</b> ({tapped.length + 1} of 4)</>
    : null;

  return (
    <div className="camera">
      <div className="feed-wrap" ref={wrapRef} style={{ aspectRatio: String(aspect), width: `min(100%, ${(78 * aspect).toFixed(1)}vh)` }}>
        {source.kind === 'webcam' && <video ref={videoRef} className="feed" muted playsInline />}
        <canvas ref={overlayRef} className={`overlay ${mode !== 'play' || source.kind === 'sim' ? 'clickable' : ''}`}
          onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} />
        {tapHint && <div className="cal-hint">{tapHint}</div>}
        {mode === 'adjust' && <div className="cal-hint">Drag the yellow points onto the <b>outer edge of the double ring</b> at the 20, 6, 3 and 11 until the green wires match the board.</div>}
        {!ready && !error && <div className="cal-hint">Starting camera…</div>}
        {ready && !hasCalibration && mode === 'play' && <div className="cal-hint">Looking for the board…</div>}
      </div>
      {error && <p className="error">{error}</p>}
      {note && <p className={`note ${note.kind}`}>{note.text}</p>}
      <div className="camera-actions">
        {mode === 'play' && (
          <>
            <button className="btn" onClick={() => { setMode('play'); findBoard(); }}>Find board automatically</button>
            {hasCalibration && <button className="btn ghost" onClick={() => { setMode('adjust'); setNote(null); }}>Adjust points</button>}
            <button className="btn ghost" onClick={() => { setTapped([]); setMode('tap'); setNote(null); }}>Tap 4 points</button>
            {source.kind === 'sim' && <span className="hint">Click the board to throw. Darts land near where you aim.</span>}
          </>
        )}
        {mode !== 'play' && (
          <>
            {mode === 'adjust' && <button className="btn" onClick={() => { setMode('play'); setNote({ kind: 'ok', text: 'Calibration saved for this camera.' }); }}>Done</button>}
            <button className="btn ghost" onClick={() => { setTapped([]); setMode('play'); }}>Cancel</button>
          </>
        )}
      </div>
    </div>
  );
}

function dot(ctx, x, y, colour, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#000';
  ctx.stroke();
}

function handle(ctx, x, y, label, dpr, active) {
  ctx.beginPath();
  ctx.arc(x, y, (active ? 14 : 11) * dpr, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,204,0,0.25)';
  ctx.fill();
  ctx.lineWidth = 2 * dpr;
  ctx.strokeStyle = '#ffcc00';
  ctx.stroke();
  dot(ctx, x, y, '#ffcc00', 3 * dpr);
  ctx.font = `bold ${13 * dpr}px Inter, sans-serif`;
  ctx.fillStyle = '#ffcc00';
  ctx.strokeStyle = 'rgba(0,0,0,.8)';
  ctx.lineWidth = 3 * dpr;
  ctx.strokeText(label, x + 14 * dpr, y - 12 * dpr);
  ctx.fillText(label, x + 14 * dpr, y - 12 * dpr);
}
