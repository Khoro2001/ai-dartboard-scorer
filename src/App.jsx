import React, { useCallback, useEffect, useRef, useState } from 'react';
import CameraView from './components/CameraView.jsx';
import Keypad from './components/Keypad.jsx';
import {
  CRICKET_NUMBERS, GAME_TYPES, checkout, newGame, nextPlayer, replaceDart, threeDartAverage, throwDart, undoDart
} from './lib/games.js';

const HISTORY_KEY = 'dartboard-history';
const SETUP_KEY = 'dartboard-setup';
const loadHistory = () => { try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; } catch { return []; } };

export default function App() {
  const [screen, setScreen] = useState('setup');
  const [setup, setSetup] = useState(() => {
    try { return { players: ['Player 1', 'Player 2'], type: '501', doubleOut: true, source: { kind: 'sim' }, ...JSON.parse(localStorage.getItem(SETUP_KEY)) }; }
    catch { return { players: ['Player 1', 'Player 2'], type: '501', doubleOut: true, source: { kind: 'sim' } }; }
  });
  const [game, setGame] = useState(null);

  function start() {
    localStorage.setItem(SETUP_KEY, JSON.stringify(setup));
    setGame(newGame(setup.type, setup.players.filter(Boolean), { doubleOut: setup.doubleOut }));
    setScreen('play');
  }

  return (
    <div className="app">
      <header className="top">
        <div className="brand"><Logo /> <span>Dart<b>Vision</b></span></div>
        <nav>
          <button className={screen === 'setup' ? 'on' : ''} onClick={() => setScreen('setup')}>New game</button>
          {game && <button className={screen === 'play' ? 'on' : ''} onClick={() => setScreen('play')}>Scoreboard</button>}
          <button className={screen === 'stats' ? 'on' : ''} onClick={() => setScreen('stats')}>History</button>
        </nav>
      </header>
      {screen === 'setup' && <Setup setup={setup} setSetup={setSetup} onStart={start} />}
      {screen === 'play' && game && <Play game={game} setGame={setGame} source={setup.source} onNew={() => setScreen('setup')} />}
      {screen === 'stats' && <History />}
    </div>
  );
}

function Setup({ setup, setSetup, onStart }) {
  const [devices, setDevices] = useState([]);
  const [camMsg, setCamMsg] = useState('');

  const listCameras = useCallback(async (ask) => {
    try {
      if (ask) (await navigator.mediaDevices.getUserMedia({ video: true })).getTracks().forEach((t) => t.stop());
      const all = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
      setDevices(all);
      if (ask && all.length) {
        // A tripod webcam is normally the USB one, not the laptop's built-in camera.
        const external = all.find((d) => !/integrated|built-in|facetime|front|internal/i.test(d.label)) || all[0];
        setSetup((s) => ({ ...s, source: { kind: 'webcam', deviceId: external.deviceId, label: external.label } }));
        setCamMsg(`${all.length} camera${all.length > 1 ? 's' : ''} found.`);
      }
    } catch (e) {
      setCamMsg(e.name === 'NotAllowedError' ? 'Camera permission was refused.' : 'No camera could be opened on this device.');
    }
  }, [setSetup]);
  useEffect(() => { if (navigator.mediaDevices?.enumerateDevices) listCameras(false); }, [listCameras]);

  const setPlayer = (i, v) => setSetup({ ...setup, players: setup.players.map((p, j) => (j === i ? v : p)) });
  const labelled = devices.filter((d) => d.label);

  return (
    <main className="setup">
      <section className="panel">
        <h2>Players</h2>
        {setup.players.map((p, i) => (
          <div key={i} className="row">
            <input value={p} maxLength={20} onChange={(e) => setPlayer(i, e.target.value)} aria-label={`Player ${i + 1}`} />
            {setup.players.length > 1 && <button className="btn ghost" onClick={() => setSetup({ ...setup, players: setup.players.filter((_, j) => j !== i) })}>Remove</button>}
          </div>
        ))}
        {setup.players.length < 6 && <button className="btn ghost" onClick={() => setSetup({ ...setup, players: [...setup.players, `Player ${setup.players.length + 1}`] })}>+ Add player</button>}

        <h2>Game</h2>
        <div className="choice">
          {Object.entries(GAME_TYPES).map(([k, g]) => (
            <button key={k} className={setup.type === k ? 'on' : ''} onClick={() => setSetup({ ...setup, type: k })}>{g.label}</button>
          ))}
        </div>
        {setup.type !== 'cricket' && (
          <label className="check"><input type="checkbox" checked={setup.doubleOut} onChange={(e) => setSetup({ ...setup, doubleOut: e.target.checked })} /> Finish on a double</label>
        )}
      </section>

      <section className="panel">
        <h2>Camera</h2>
        <p className="muted">Stand a USB webcam on a tripod about 1 to 1.5 m in front of the board, level with the bull or slightly above it, with the whole board in the picture. Keep the lighting steady.</p>
        <div className="choice vertical">
          <button className={setup.source.kind === 'sim' ? 'on' : ''} onClick={() => setSetup({ ...setup, source: { kind: 'sim' } })}>
            Simulated board <small>Try the app without a camera</small>
          </button>
          {labelled.map((d) => (
            <button key={d.deviceId} className={setup.source.deviceId === d.deviceId ? 'on' : ''}
              onClick={() => setSetup({ ...setup, source: { kind: 'webcam', deviceId: d.deviceId, label: d.label } })}>
              {d.label} <small>Webcam</small>
            </button>
          ))}
        </div>
        {labelled.length === 0 && <button className="btn" onClick={() => listCameras(true)}>Find my webcam</button>}
        {camMsg && <p className="muted">{camMsg}</p>}
      </section>

      <button className="btn big" onClick={onStart} disabled={!setup.players.some(Boolean)}>Start {GAME_TYPES[setup.type].label}</button>
    </main>
  );
}

const STATUS = {
  ready: 'Ready. Throw when you like.',
  moving: 'Movement…',
  dart: 'Dart detected',
  none: 'Nothing new on the board',
  obstructed: 'Something is in front of the board. Waiting for it to move.'
};

function Play({ game, setGame, source, onNew }) {
  const [status, setStatus] = useState('ready');
  const [resetToken, setResetToken] = useState(0);
  const [editing, setEditing] = useState(null); // index of the dart being corrected, or 'add'
  const [wires, setWires] = useState(true);
  const [markers, setMarkers] = useState([]);
  const saved = useRef(false);
  const p = game.players[game.current];

  const gameRef = useRef(game);
  gameRef.current = game;
  const onDart = useCallback((hit) => {
    const g = gameRef.current;
    if (g.turnOver || g.winner != null) return;
    const updated = throwDart(g, hit);
    gameRef.current = updated;
    setGame(updated);
    setMarkers((m) => [...m, hit]);
  }, [setGame]);

  const next = useCallback(() => {
    setGame((g) => nextPlayer(g));
    setMarkers([]);
    setResetToken((t) => t + 1); // take a fresh picture of the empty board
  }, [setGame]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT') return;
      if (e.code === 'Space') { e.preventDefault(); if (game.turnOver && game.winner == null) next(); }
      if (e.key === 'Backspace') { setGame(undoDart(game)); setMarkers((m) => m.slice(0, -1)); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [game, next, setGame]);

  // Save finished games once.
  useEffect(() => {
    if (game.winner == null || saved.current) return;
    saved.current = true;
    const record = {
      date: new Date().toISOString(), type: game.type, winner: game.players[game.winner].name,
      players: game.players.map((x) => ({ name: x.name, average: threeDartAverage(x), darts: x.darts, best: x.bestTurn, points: x.points }))
    };
    localStorage.setItem(HISTORY_KEY, JSON.stringify([record, ...loadHistory()].slice(0, 100)));
  }, [game]);

  const turnTotal = game.turn.reduce((t, d) => t + d.score, 0);
  const left = game.type === 'cricket' ? null : p.remaining - (game.bust ? 0 : turnTotal);
  const route = left != null && !game.turnOver ? checkout(left, 3 - game.turn.length) : null;

  function applyKeypad(hit) {
    if (editing === 'add') { onDart({ ...hit, point: null }); }
    else {
      setGame(replaceDart(game, editing, hit));
      setMarkers((m) => m.map((x, i) => (i === editing ? { ...x, ...hit } : x)));
    }
    setEditing(null);
  }

  return (
    <main className="play">
      <div className="left">
        <CameraView source={source} paused={game.turnOver || game.winner != null} resetToken={resetToken}
          markers={markers.filter((m) => m.point)} onDart={onDart} onStatus={setStatus} showWires={wires} />
        <div className="status-row">
          <span className={`status s-${status}`}>{game.turnOver && game.winner == null ? 'Turn over. Pull your darts, then press Next player.' : STATUS[status] || STATUS.ready}</span>
          <label className="check small"><input type="checkbox" checked={wires} onChange={(e) => setWires(e.target.checked)} /> Show board wires</label>
        </div>
      </div>

      <aside className="right">
        {game.winner != null ? (
          <div className="panel winner">
            <p className="eyebrow">Game shot</p>
            <h2>{game.players[game.winner].name} wins!</h2>
            <button className="btn big" onClick={onNew}>New game</button>
          </div>
        ) : (
          <div className="panel turn">
            <p className="eyebrow">{p.name} to throw</p>
            {left != null && <p className="big-number">{left}</p>}
            {route && <p className="checkout">Checkout: {route.join(' · ')}</p>}
            {game.bust && <p className="bust">Bust! Score stays at {p.remaining}.</p>}
            <div className="darts">
              {[0, 1, 2].map((i) => (
                <button key={i} className={`dart ${game.turn[i] ? 'filled' : ''}`} disabled={!game.turn[i]} onClick={() => setEditing(i)} title="Tap to correct">
                  {game.turn[i] ? game.turn[i].label : '—'}
                </button>
              ))}
            </div>
            <div className="actions">
              <button className="btn ghost" onClick={() => setEditing('add')} disabled={game.turnOver}>Enter by hand</button>
              <button className="btn ghost" onClick={() => { setGame(undoDart(game)); setMarkers((m) => m.slice(0, -1)); }} disabled={!game.turn.length}>Undo</button>
              <button className="btn" onClick={next} disabled={!game.turnOver && game.turn.length === 0}>Next player ⏎</button>
            </div>
            <p className="muted small">Tap a dart to fix a misread. Space = next player, Backspace = undo.</p>
          </div>
        )}

        <div className="panel">
          {game.type === 'cricket' ? <CricketTable game={game} /> : (
            <table className="scores">
              <thead><tr><th>Player</th><th>Left</th><th>Avg</th><th>Best</th></tr></thead>
              <tbody>
                {game.players.map((x, i) => (
                  <tr key={i} className={i === game.current ? 'current' : ''}>
                    <td>{x.name}</td><td className="num">{x.remaining}</td><td>{threeDartAverage(x)}</td><td>{x.bestTurn}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </aside>
      {editing != null && <Keypad onPick={applyKeypad} onClose={() => setEditing(null)} />}
    </main>
  );
}

function CricketTable({ game }) {
  const mark = (n) => ['', '/', 'X', 'Ⓧ'][Math.min(3, n)];
  return (
    <table className="scores cricket">
      <thead><tr><th />{game.players.map((p, i) => <th key={i} className={i === game.current ? 'current' : ''}>{p.name}</th>)}</tr></thead>
      <tbody>
        {CRICKET_NUMBERS.map((n) => (
          <tr key={n}><td className="num">{n === 25 ? 'Bull' : n}</td>{game.players.map((p, i) => <td key={i} className="mark">{mark(p.marks[n])}</td>)}</tr>
        ))}
        <tr className="points"><td>Points</td>{game.players.map((p, i) => <td key={i} className="num">{p.points}</td>)}</tr>
      </tbody>
    </table>
  );
}

function History() {
  const [games, setGames] = useState(loadHistory);
  const totals = {};
  games.forEach((g) => g.players.forEach((p) => {
    const t = (totals[p.name] ||= { name: p.name, games: 0, wins: 0, darts: 0, avgSum: 0, best: 0, x01: 0 });
    t.games++;
    if (g.winner === p.name) t.wins++;
    t.darts += p.darts;
    if (g.type !== 'cricket') { t.avgSum += p.average; t.x01++; }
    t.best = Math.max(t.best, p.best);
  }));
  return (
    <main className="history">
      <section className="panel">
        <h2>Players</h2>
        {games.length === 0 ? <p className="muted">Finished games appear here.</p> : (
          <table className="scores">
            <thead><tr><th>Player</th><th>Games</th><th>Wins</th><th>3-dart avg</th><th>Best turn</th><th>Darts</th></tr></thead>
            <tbody>
              {Object.values(totals).sort((a, b) => b.wins - a.wins).map((t) => (
                <tr key={t.name}><td>{t.name}</td><td>{t.games}</td><td>{t.wins}</td><td>{t.x01 ? (t.avgSum / t.x01).toFixed(1) : '—'}</td><td>{t.best}</td><td>{t.darts}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <section className="panel">
        <h2>Recent games</h2>
        {games.map((g, i) => (
          <div key={i} className="game-row">
            <span>{new Date(g.date).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short' })}</span>
            <span>{GAME_TYPES[g.type]?.label}</span>
            <span><b>{g.winner}</b> beat {g.players.filter((p) => p.name !== g.winner).map((p) => p.name).join(', ') || 'the board'}</span>
          </div>
        ))}
        {games.length > 0 && <button className="btn ghost" onClick={() => { localStorage.removeItem(HISTORY_KEY); setGames([]); }}>Clear history</button>}
      </section>
    </main>
  );
}

function Logo() {
  return (
    <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
      <circle cx="16" cy="16" r="14" fill="none" stroke="#38ffaa" strokeWidth="2.5" />
      <circle cx="16" cy="16" r="8" fill="none" stroke="#38ffaa" strokeWidth="2.5" />
      <circle cx="16" cy="16" r="2.5" fill="#ff3d71" />
    </svg>
  );
}
