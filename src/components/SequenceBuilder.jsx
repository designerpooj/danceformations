import { useState, useEffect } from 'react';
import { useStore, STAGE_W, STAGE_H } from '../store';
import FormationCard from './FormationCard';

const PINK = '#b52d62';
const OV_W = 100, OV_H = 64;
const OV_SX = OV_W / STAGE_W, OV_SY = OV_H / STAGE_H;

export default function SequencePanel() {
  const {
    dancers, formations, sequence, selectedFormationId,
    setSelectedFormation, removeFromSequence, reorderSequence,
    isAnimating, playAllActive, startTransition, startPlayAll, stopAnimation,
    bpm, setBpm, formationCounts, setFormationCounts,
    pathDancerId, setPathDancer,
  } = useStore();

  const [dragIdx, setDragIdx] = useState(null);
  const [overIdx, setOverIdx] = useState(null);
  const [pathOpen, setPathOpen] = useState(false);

  // Auto-open path section when a dancer is selected from roster
  useEffect(() => {
    if (pathDancerId) setPathOpen(true);
  }, [pathDancerId]);

  function onDragStart(e, i) { setDragIdx(i); e.dataTransfer.effectAllowed = 'move'; }
  function onDragOver(e, i)  { e.preventDefault(); setOverIdx(i); }
  function onDrop(e, i) {
    e.preventDefault();
    if (dragIdx !== null && dragIdx !== i) reorderSequence(dragIdx, i);
    setDragIdx(null); setOverIdx(null);
  }
  function onDragEnd() { setDragIdx(null); setOverIdx(null); }

  function countsToSec(id) {
    const c = formationCounts[id] ?? 8;
    return (c / bpm * 60).toFixed(1);
  }

  // Path view data
  const selectedDancer = pathDancerId ? dancers.find(d => d.id === pathDancerId) : null;
  const allPositions = selectedDancer
    ? sequence.map(id => formations[id]?.positions[selectedDancer.id]).filter(Boolean)
    : [];
  const showPath = pathOpen && sequence.length >= 2;

  return (
    <aside className="panel-right">
      {/* Header */}
      <div className="panel-header-block">
        <div className="panel-icon-block" style={{ fontSize: 16 }}>▶</div>
        <div className="panel-header-content">
          <div className="panel-header-label">Sequence</div>
          <div className="panel-header-title">Timeline</div>
        </div>
        {/* BPM control */}
        <div className="bpm-control">
          <span className="bpm-label">BPM</span>
          <button className="bpm-step" onClick={() => setBpm(bpm - 1)}>−</button>
          <input
            className="bpm-input"
            type="number"
            value={bpm}
            min={40} max={240}
            onChange={e => setBpm(Number(e.target.value))}
          />
          <button className="bpm-step" onClick={() => setBpm(bpm + 1)}>+</button>
        </div>
      </div>

      {/* Sequence items */}
      <div className="sequence-list">
        {sequence.length === 0 && (
          <div style={{ padding: '20px 16px', color: 'var(--pink-muted)', fontSize: 12, lineHeight: 1.8, textTransform: 'none' }}>
            Generate ideas → click + Add to build your sequence.
          </div>
        )}

        {sequence.map((id, idx) => {
          const f = formations[id];
          if (!f) return null;
          const isActive = selectedFormationId === id;
          const next = sequence[idx + 1];
          const counts = formationCounts[id] ?? 8;

          return (
            <div key={id}>
              <div
                className={`sequence-item ${isActive ? 'active' : ''} ${dragIdx === idx ? 'dragging' : ''} ${overIdx === idx && dragIdx !== idx ? 'drop-target' : ''}`}
                style={{ opacity: dragIdx === idx ? 0.4 : 1 }}
                onClick={() => setSelectedFormation(id)}
                draggable
                onDragStart={e => onDragStart(e, idx)}
                onDragOver={e => onDragOver(e, idx)}
                onDrop={e => onDrop(e, idx)}
                onDragEnd={onDragEnd}
              >
                <button className="seq-remove" onClick={e => { e.stopPropagation(); removeFromSequence(id); }}>×</button>
                <div className="seq-number">{idx + 1}</div>
                <div className="seq-content">
                  <div className="seq-title">{f.label?.toUpperCase() ?? f.type?.toUpperCase()}</div>
                  {idx > 0 && (
                    <div className="seq-timing-row">
                      <input
                        className="seq-counts-input"
                        type="number" min={1} max={128}
                        value={counts}
                        onClick={e => e.stopPropagation()}
                        onChange={e => { e.stopPropagation(); setFormationCounts(id, Number(e.target.value)); }}
                      />
                      <span className="seq-counts-label">counts</span>
                      <span className="seq-sec-badge">{countsToSec(id)}s</span>
                    </div>
                  )}
                </div>
                <FormationCard formation={f} dancers={dancers} width={72} height={48} selected={false} />
              </div>

              {next && (
                <div className="seq-transition-row">
                  <span className="seq-drag-handle">⠿</span>
                  <button className="seq-arrow-btn" disabled={isAnimating} onClick={() => startTransition(id, next)}>
                    <span>▶</span><span>Preview</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ── Dancer Path Section ── */}
      {sequence.length >= 2 && (
        <div className="path-section">
          <button className="path-section-toggle" onClick={() => setPathOpen(o => !o)}>
            <span>Dancer Path</span>
            <span className="path-toggle-arrow">{pathOpen ? '▲' : '▼'}</span>
          </button>

          {showPath && (
            <div className="path-section-body">
              {/* Dancer selector */}
              <div className="path-pills">
                {dancers.map(d => (
                  <button
                    key={d.id}
                    className={`path-pill ${pathDancerId === d.id ? 'active' : ''}`}
                    style={{ '--c': d.color }}
                    onClick={() => setPathDancer(d.id)}
                  >
                    <span className="path-dot" />
                    {d.name}
                  </button>
                ))}
                {pathDancerId && (
                  <button className="btn btn-sm" onClick={() => setPathDancer(null)}>Clear</button>
                )}
              </div>

              {!selectedDancer && (
                <p className="path-hint">Select a dancer to trace their path.</p>
              )}

              {selectedDancer && (
                <div className="path-body">
                  {/* Route overview SVG */}
                  <div style={{ flexShrink: 0 }}>
                    <div className="path-overview-label">Full Route</div>
                    <svg width={OV_W} height={OV_H} style={{ background: '#fff', border: `1px solid rgba(181,45,98,0.25)`, borderRadius: 4, display: 'block' }}>
                      {[1,2,3,4].map(i => <line key={`v${i}`} x1={OV_W/5*i} y1={0} x2={OV_W/5*i} y2={OV_H} stroke={PINK} strokeWidth={0.3} opacity={0.15}/>)}
                      {[1,2,3].map(i => <line key={`h${i}`} x1={0} y1={OV_H/4*i} x2={OV_W} y2={OV_H/4*i} stroke={PINK} strokeWidth={0.3} opacity={0.15}/>)}
                      <line x1={OV_W/2} y1={0} x2={OV_W/2} y2={OV_H} stroke={PINK} strokeWidth={0.4} opacity={0.25}/>
                      <line x1={0} y1={OV_H/2} x2={OV_W} y2={OV_H/2} stroke={PINK} strokeWidth={0.4} opacity={0.25}/>

                      {dancers.filter(d => d.id !== selectedDancer.id).map(d => {
                        const p = formations[sequence[0]]?.positions[d.id];
                        if (!p) return null;
                        return <rect key={d.id} x={p.x*OV_SX-2.5} y={p.y*OV_SY-2.5} width={5} height={5}
                          fill="#ccc" opacity={0.4} rx={1}/>;
                      })}

                      {allPositions.length >= 2 && (
                        <polyline
                          points={allPositions.map(p => `${p.x*OV_SX},${p.y*OV_SY}`).join(' ')}
                          fill="none" stroke={selectedDancer.color} strokeWidth={1.2}
                          strokeDasharray="3 2" opacity={0.8}
                        />
                      )}

                      {allPositions.map((p, i) => (
                        <g key={i}>
                          <rect x={p.x*OV_SX-3.5} y={p.y*OV_SY-3.5} width={7} height={7}
                            fill={i === 0 || i === allPositions.length-1 ? selectedDancer.color : '#fff'}
                            stroke={selectedDancer.color} strokeWidth={1} rx={1}/>
                          <text x={p.x*OV_SX+5} y={p.y*OV_SY+3} fontSize={5} fill={PINK} opacity={0.8} fontFamily="Space Mono">{i+1}</text>
                        </g>
                      ))}
                    </svg>
                  </div>

                  {/* Per-formation strip */}
                  <div className="path-strip">
                    {sequence.map((id, idx) => {
                      const f = formations[id];
                      if (!f) return null;
                      const isActiveF = selectedFormationId === id;
                      const miniSX = 52 / STAGE_W, miniSY = 36 / STAGE_H;

                      return (
                        <div key={id} className="path-mini-group">
                          <div className={`path-mini-card ${isActiveF ? 'active' : ''}`} onClick={() => setSelectedFormation(id)}>
                            <svg width={52} height={36} style={{ background: '#fff', display: 'block', borderRadius: 2 }}>
                              {dancers.map(d => {
                                const dp = f.positions[d.id];
                                if (!dp) return null;
                                const isHL = d.id === selectedDancer.id;
                                const cx = dp.x * miniSX, cy = dp.y * miniSY;
                                return (
                                  <g key={d.id}>
                                    {isHL && <rect x={cx-4} y={cy-4} width={8} height={8} fill={d.color} opacity={0.2} rx={1}/>}
                                    <rect x={cx-3} y={cy-3} width={6} height={6}
                                      fill={isHL ? d.color : '#ddd'}
                                      opacity={isHL ? 1 : 0.5} rx={1}/>
                                  </g>
                                );
                              })}
                            </svg>
                            <span className="path-mini-num">{idx + 1}</span>
                          </div>

                          {idx < sequence.length - 1 && (
                            <svg width={16} height={10} viewBox="0 0 16 10" style={{ color: selectedDancer.color, flexShrink: 0 }}>
                              <line x1={0} y1={5} x2={10} y2={5} stroke="currentColor" strokeWidth={1} strokeDasharray="2 1.5"/>
                              <polygon points="10,3 15,5 10,7" fill="currentColor"/>
                            </svg>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Bottom bar */}
      <div className="sequence-bottom">
        {sequence.length >= 2 ? (
          <button
            className={`btn ${playAllActive || isAnimating ? 'btn-danger' : 'btn-solid'}`}
            onClick={playAllActive || isAnimating ? stopAnimation : startPlayAll}
          >
            {playAllActive || isAnimating ? '⏹ Stop' : '▶ Play All'}
          </button>
        ) : (
          <span style={{ color: 'var(--pink-muted)', fontSize: 12, letterSpacing: '0.1em' }}>
            Add 2+ formations to play
          </span>
        )}

        <div className="page-nums">
          {sequence.map((id, i) => (
            <span
              key={id}
              className={`page-num ${id === selectedFormationId ? 'current' : ''}`}
              style={{ cursor: 'pointer' }}
              onClick={() => setSelectedFormation(id)}
            >
              {i + 1}
            </span>
          ))}
        </div>
      </div>
    </aside>
  );
}
