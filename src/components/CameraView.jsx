import React, { useEffect, useRef, useState } from 'react';
import { CALIBRATION_POINTS, drawBoardOverlay, scoreAt } from '../lib/board.js';
import { applyHomography, computeHomography, invertHomography } from '../lib/homography.js';
import { DartDetector, toGray } from '../lib/detector.js';
import { SIM_H, SIM_W, SimulatedBoard, simToImage } from '../lib/simulator.js';

const PROC_W = 480;          // frames are analysed at this width
const FRAME_MS = 100;        // about 10 frames a second is plenty for darts
const CAL_KEY = (k) => `dartboard-calibration-${k}`;

/**
 * Shows the camera (or the simulated board), handles calibration, and reports each detected dart.
 * source: { kind: 'webcam', deviceId } | { kind: 'sim' }
 */
export default function CameraView({ source, paused, resetToken, markers, onDart, onStatus, showWires }) {
  const wrapRef = useRef(null);
  const videoRef = useRef(null);
  const overlayRef = useRef(null);
  const simRef = useRef(null);
  const st = useRef({ H: null, Hinv: null, detector: null, procCanvas: null, resetPending: true, natural: null, paused, markers, showWires });
  const [calibrating, setCalibrating] = useState(null); // array of tapped points while calibrating
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const [hasCalibration, setHasCalibration] = useState(false);

  st.current.paused = paused;
  st.current.markers = markers;
  st.current.showWires = showWires;
  const sourceKey = source.kind === 'sim' ? 'sim' : source.deviceId || 'default';

  function setCalibration(points) {
    const H = computeHomography(points, CALIBRATION_POINTS);
    st.current.H = H;
    st.current.Hinv = invertHomography(H);
    st.current.resetPending = true;
    buildRegion();
    setHasCalibration(true);
  }

  // Only look for changes on (and just around) the board.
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

  // Start the source.
  useEffect(() => {
    let stream;
    let cancelled = false;
    setReady(false);
    setError('');
    const s = st.current;
    s.H = null;
    setHasCalibration(false);

    function prepare(w, h) {
      s.natural = { w, h };
      const ph = Math.round((PROC_W * h) / w);
      s.procCanvas = document.createElement('canvas');
      s.procCanvas.width = PROC_W;
      s.procCanvas.height = ph;
      s.detector = new DartDetector(PROC_W, ph);
      s.resetPending = true;
      const saved = localStorage.getItem(CAL_KEY(sourceKey));
      if (saved) setCalibration(JSON.parse(saved));
      else if (source.kind === 'sim') setCalibration(CALIBRATION_POINTS.map((p) => simToImage(p.x, p.y)));
      setReady(true);
    }

    if (source.kind === 'sim') {
      simRef.current = new SimulatedBoard();
      const c = simRef.current.canvas;
      c.className = 'feed';
      wrapRef.current.prepend(c);
      prepare(SIM_W, SIM_H);
      return () => c.remove();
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

  // Analyse frames and draw the overlay.
  useEffect(() => {
    if (!ready) return undefined;
    const s = st.current;
    const timer = setInterval(() => {
      const el = source.kind === 'sim' ? simRef.current?.canvas : videoRef.current;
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

  useEffect(() => {
    let raf;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const s = st.current;
      const c = overlayRef.current;
      if (!c || !s.natural) return;
      const r = c.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      if (c.width !== Math.round(r.width * dpr)) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); }
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, c.width, c.height);
      const k = c.width / s.natural.w;
      if (s.Hinv && s.showWires && !calibrating) {
        drawBoardOverlay(ctx, (x, y) => { const p = applyHomography(s.Hinv, { x, y }); return { x: p.x * k, y: p.y * k }; }, { width: 1.2 * dpr });
      }
      (calibrating || []).forEach((p) => dot(ctx, p.x * k, p.y * k, '#ffcc00', 7 * dpr));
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
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [calibrating]);

  function onClick(e) {
    const s = st.current;
    if (!s.natural) return;
    const r = e.currentTarget.getBoundingClientRect();
    const p = { x: ((e.clientX - r.left) / r.width) * s.natural.w, y: ((e.clientY - r.top) / r.height) * s.natural.h };
    // Tapping an uncalibrated feed starts calibration with that tap.
    if (calibrating || !s.H) {
      const pts = [...(calibrating || []), p];
      if (pts.length === 4) {
        try {
          setCalibration(pts);
          localStorage.setItem(CAL_KEY(sourceKey), JSON.stringify(pts));
        } catch (err) { setError(err.message); }
        setCalibrating(null);
      } else setCalibrating(pts);
      return;
    }
    // On the simulated board a click throws a dart at that spot.
    if (source.kind === 'sim' && s.H && !s.paused) simRef.current.throwAt(applyHomography(s.H, p));
  }

  // Lets the parent clear the simulated board when the darts are "pulled".
  useEffect(() => { if (source.kind === 'sim' && resetToken) simRef.current?.clear(); }, [resetToken, source.kind]);

  return (
    <div className="camera">
      <div className="feed-wrap" ref={wrapRef}>
        {source.kind === 'webcam' && <video ref={videoRef} className="feed" muted playsInline />}
        <canvas ref={overlayRef} className={`overlay ${calibrating || source.kind === 'sim' ? 'clickable' : ''}`} onClick={onClick} />
        {calibrating && (
          <div className="cal-hint">
            Tap the <b>outer edge of the double ring</b> at the <b>{CALIBRATION_POINTS[calibrating.length].name}</b> ({calibrating.length + 1} of 4)
          </div>
        )}
        {!ready && !error && <div className="cal-hint">Starting camera…</div>}
        {ready && !hasCalibration && !calibrating && <div className="cal-hint">Calibrate the board to start scoring.</div>}
      </div>
      {error && <p className="error">{error}</p>}
      <div className="camera-actions">
        <button className="btn" onClick={() => setCalibrating([])}>{hasCalibration ? 'Recalibrate' : 'Calibrate board'}</button>
        {calibrating && <button className="btn ghost" onClick={() => setCalibrating(null)}>Cancel</button>}
        {source.kind === 'sim' && <span className="hint">Click the board to throw. Darts land near where you aim.</span>}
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
