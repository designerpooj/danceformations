import { useStore, STAGE_W, STAGE_H } from '../store';

const W = 110, H = 70;
const SX = W / STAGE_W, SY = H / STAGE_H;
const PINK = '#E55B8F';

export default function DancerPathView() {
  const { dancers, formations, sequence, pathDancerId, setPathDancer, selectedFormationId } = useStore();

  if (sequence.length < 2) return null;

  const selected = pathDancerId ? dancers.find(d => d.id === pathDancerId) : null;

  // All positions for selected dancer across sequence
  const allPositions = selected
    ? sequence.map(id => formations[id]?.positions[selected.id]).filter(Boolean)
    : [];

  return (
    <div className="path-view">
      <div className="path-header">
        <span style={{ fontSize: 12, letterSpacing: '0.15em', color: PINK }}>Dancer Path View</span>
        <div className="path-pills">
          {dancers.map(d => (
            <button key={d.id} className={`path-pill ${pathDancerId === d.id ? 'active' : ''}`}
              style={{ '--c': d.color }} onClick={() => setPathDancer(d.id)}>
              <span className="path-dot" />
              {d.name}
            </button>
          ))}
          {pathDancerId && (
            <button className="btn btn-sm" onClick={() => setPathDancer(null)}>Clear</button>
          )}
        </div>
      </div>

      {!selected && (
        <p className="path-hint">Select a dancer to trace their path across all formations.</p>
      )}

      {selected && (
        <div className="path-body">
          {/* Full route overview */}
          <div>
            <div className="path-overview-label">Full Route</div>
            <svg width={W} height={H} style={{ background: '#fff', border: '1px solid rgba(229,91,143,0.3)', borderRadius: 4, display: 'block' }}>
              {/* grid */}
              {[1,2,3,4].map(i => <line key={`v${i}`} x1={W/5*i} y1={0} x2={W/5*i} y2={H} stroke={PINK} strokeWidth={0.3} opacity={0.15}/>)}
              {[1,2,3].map(i => <line key={`h${i}`} x1={0} y1={H/4*i} x2={W} y2={H/4*i} stroke={PINK} strokeWidth={0.3} opacity={0.15}/>)}
              <line x1={W/2} y1={0} x2={W/2} y2={H} stroke={PINK} strokeWidth={0.4} opacity={0.3}/>
              <line x1={0} y1={H/2} x2={W} y2={H/2} stroke={PINK} strokeWidth={0.4} opacity={0.3}/>

              {/* Other dancers faded */}
              {dancers.filter(d => d.id !== selected.id).map(d => {
                const p = formations[sequence[0]]?.positions[d.id];
                if (!p) return null;
                return <rect key={d.id} x={p.x*SX-3} y={p.y*SY-3} width={6} height={6}
                  fill="#0c0c0c" stroke={d.color} strokeWidth={0.5} opacity={0.12} rx={1}/>;
              })}

              {/* Path polyline */}
              {allPositions.length >= 2 && (
                <polyline
                  points={allPositions.map(p => `${p.x*SX},${p.y*SY}`).join(' ')}
                  fill="none" stroke={selected.color} strokeWidth={1.2} strokeDasharray="3 2" opacity={0.7}
                />
              )}

              {/* Position markers */}
              {allPositions.map((p, i) => (
                <g key={i}>
                  <rect x={p.x*SX-4} y={p.y*SY-4} width={8} height={8}
                    fill={i === 0 || i === allPositions.length-1 ? selected.color : '#0c0c0c'}
                    stroke={selected.color} strokeWidth={0.8} rx={1} />
                  <text x={p.x*SX+6} y={p.y*SY+3} fontSize={5} fill={PINK} opacity={0.7} fontFamily="Space Mono">{i+1}</text>
                </g>
              ))}
            </svg>
          </div>

          {/* Per-formation strip */}
          <div className="path-strip">
            {sequence.map((id, idx) => {
              const f = formations[id];
              if (!f) return null;
              const p = f.positions[selected.id];
              const isActive = selectedFormationId === id;

              return (
                <div key={id} className="path-mini-group">
                  <div className={`path-mini-card ${isActive ? 'active' : ''}`}>
                    <svg width={60} height={40} style={{ background: '#fff', display: 'block', borderRadius: 3 }}>
                      {dancers.map(d => {
                        const dp = f.positions[d.id];
                        if (!dp) return null;
                        const isHL = d.id === selected.id;
                        const cx = dp.x*(60/STAGE_W), cy = dp.y*(40/STAGE_H);
                        return (
                          <g key={d.id}>
                            {isHL && <rect x={cx-5} y={cy-5} width={10} height={10}
                              fill={d.color} opacity={0.2} rx={1.5}/>}
                            <rect x={cx-3.5} y={cy-3.5} width={7} height={7}
                              fill={isHL ? d.color : '#0c0c0c'}
                              stroke={d.color} strokeWidth={isHL ? 0 : 0.6}
                              opacity={isHL ? 1 : 0.15} rx={1} />
                          </g>
                        );
                      })}
                    </svg>
                    <span className="path-mini-num">{idx + 1}</span>
                  </div>

                  {idx < sequence.length - 1 && (
                    <div className="path-mini-group" style={{ color: selected.color }}>
                      <svg width={22} height={14} viewBox="0 0 22 14">
                        <line x1={1} y1={7} x2={15} y2={7} stroke="currentColor" strokeWidth={1} strokeDasharray="3 2"/>
                        <polygon points="15,4 21,7 15,10" fill="currentColor"/>
                      </svg>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
