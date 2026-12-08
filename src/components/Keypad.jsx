import React, { useState } from 'react';
import { hitFromKeypad } from '../lib/games.js';

// Manual entry, for correcting a misread or playing without the camera.
export default function Keypad({ onPick, onClose }) {
  const [mult, setMult] = useState(1);
  return (
    <div className="modal" onClick={onClose}>
      <div className="panel keypad" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Enter a dart">
        <div className="choice">
          {[[1, 'Single'], [2, 'Double'], [3, 'Treble']].map(([m, l]) => (
            <button key={m} className={mult === m ? 'on' : ''} onClick={() => setMult(m)}>{l}</button>
          ))}
        </div>
        <div className="keys">
          {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
            <button key={n} onClick={() => onPick(hitFromKeypad(n, mult))}>{n}</button>
          ))}
          <button onClick={() => onPick(hitFromKeypad(25, 1))}>25</button>
          <button onClick={() => onPick(hitFromKeypad(25, 2))}>Bull</button>
          <button className="miss" onClick={() => onPick(hitFromKeypad(0, 0))}>Miss</button>
        </div>
        <button className="btn ghost" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}
