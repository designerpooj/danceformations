import React, { useRef, useEffect, useMemo } from 'react';
import { Stage, Layer, Rect, Line, Text, Arrow } from 'react-konva';
import { useStore, STAGE_W, STAGE_H } from '../store';
import { detectCollisions, bezierPath, interpolatePosition } from '../engine/formations';

const HALF = 16; // half of dancer square (32px)
const PINK = '#E55B8F';

// Safe drag bounds — matches engine MARGIN=50
const DRAG_MIN_X = 50 - HALF;
const DRAG_MAX_X = STAGE_W - 50 - HALF;
const DRAG_MIN_Y = 50 - HALF;
const DRAG_MAX_Y = STAGE_H - 50 - HALF;

function easeInOut(t) {
  return t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t+2,3)/2;
}

function cubicPts(path, steps = 40) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i/steps, mt = 1-t;
    pts.push(
      mt**3*path.from.x + 3*mt**2*t*path.cx1 + 3*mt*t**2*path.cx2 + t**3*path.to.x,
      mt**3*path.from.y + 3*mt**2*t*path.cy1 + 3*mt*t**2*path.cy2 + t**3*path.to.y,
    );
  }
  return pts;
}

export default function StageCanvas() {
  const {
    dancers, formations, sequence, selectedFormationId, spotlightDancerId,
    updateDancerPosition,
    isAnimating, animFromId, animToId, animProgress,
    setAnimProgress, finishAnimation,
    bpm, formationCounts,
  } = useStore();

  // Derive animation duration from counts × BPM
  const counts = formationCounts[animToId] ?? 8;
  const transitionMs = (counts / bpm) * 60 * 1000;
  const transMsRef = useRef(transitionMs);
  transMsRef.current = transitionMs;

  const rafRef = useRef(null);
  const t0Ref  = useRef(null);

  useEffect(() => {
    if (!isAnimating) { cancelAnimationFrame(rafRef.current); t0Ref.current = null; return; }
    const tick = ts => {
      if (!t0Ref.current) t0Ref.current = ts;
      const t = Math.min((ts - t0Ref.current) / transMsRef.current, 1);
      setAnimProgress(easeInOut(t));
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
      else finishAnimation();
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [isAnimating, animFromId, animToId]);

  const fromF = formations[isAnimating ? animFromId : selectedFormationId];
  const toF   = formations[animToId];
  const pos   = fromF?.positions ?? {};

  const pathKey = `${animFromId}-${animToId}-${dancers.length}`;
  const animPaths = useMemo(() => {
    if (!fromF || !toF) return {};
    const r = {};
    dancers.forEach((d, idx) => {
      const f = fromF.positions[d.id], t = toF.positions[d.id];
      if (f && t) r[d.id] = bezierPath(f, t, idx);
    });
    return r;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathKey]);

  const selIdx  = sequence.indexOf(selectedFormationId);
  const nextId  = !isAnimating && selIdx >= 0 ? sequence[selIdx + 1] : null;
  const nextF   = nextId ? formations[nextId] : null;
  const staticPaths = useMemo(() => {
    if (!fromF || !nextF) return {};
    const r = {};
    dancers.forEach((d, idx) => {
      const f = fromF?.positions[d.id], t = nextF?.positions[d.id];
      if (f && t) r[d.id] = bezierPath(f, t, idx);
    });
    return r;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFormationId, nextId, dancers.length]);

  const paths   = isAnimating ? animPaths : staticPaths;
  const getPos  = d => (isAnimating && animPaths[d.id])
    ? interpolatePosition(animPaths[d.id], animProgress)
    : pos[d.id];

  const dangers = fromF ? detectCollisions(pos) : new Set();
  const isInSeq = sequence.includes(selectedFormationId);

  return (
    <div className="stage-area-wrap">
      {/* Toolbar */}
      <div className="stage-toolbar">
        <span className="toolbar-label">
          {isAnimating
            ? `${formations[animFromId]?.label ?? '—'} → ${formations[animToId]?.label ?? '—'}`
            : selectedFormationId ? (isInSeq ? `Seq ${selIdx + 1} of ${sequence.length}` : 'Draft') : 'Stage'}
        </span>
        <div className="playback-row">
          {isAnimating && (
            <div className="anim-progress-wrap">
              <div className="anim-progress-bar" style={{ width: `${animProgress * 100}%` }} />
              <span className="anim-progress-label">
                {Math.round(animProgress * (formationCounts[animToId] ?? 8))} / {formationCounts[animToId] ?? 8} counts
              </span>
            </div>
          )}
          <button
            className="play-btn"
            disabled={isAnimating || sequence.length < 2}
            onClick={() => useStore.getState().startTransition(sequence[0], sequence[1])}
          >
            {isAnimating
              ? <><span className="stop-square" /> Stop</>
              : <><span className="play-triangle" /> Preview</>}
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div className="stage-canvas-container">
        <Stage width={STAGE_W} height={STAGE_H} style={{ display: 'block' }}>
          <Layer>
            {/* White stage floor */}
            <Rect x={0} y={0} width={STAGE_W} height={STAGE_H} fill="#ffffff" />

            {/* Grid */}
            {Array.from({ length: Math.ceil(STAGE_W/40) }, (_, i) => (
              <Line key={`vg${i}`} points={[(i+1)*40,0,(i+1)*40,STAGE_H]} stroke={PINK} strokeWidth={0.4} opacity={0.1}/>
            ))}
            {Array.from({ length: Math.ceil(STAGE_H/40) }, (_, i) => (
              <Line key={`hg${i}`} points={[0,(i+1)*40,STAGE_W,(i+1)*40]} stroke={PINK} strokeWidth={0.4} opacity={0.1}/>
            ))}

            {/* Center crosshair */}
            <Line points={[0,STAGE_H/2,STAGE_W,STAGE_H/2]} stroke={PINK} strokeWidth={1} opacity={0.25}/>
            <Line points={[STAGE_W/2,0,STAGE_W/2,STAGE_H]} stroke={PINK} strokeWidth={1} opacity={0.25}/>

            {/* Stage edge labels */}
            <Text text="UPSTAGE"  x={STAGE_W/2-28} y={10}         fill={PINK} opacity={0.3} fontSize={9} fontFamily="Space Mono" letterSpacing={3}/>
            <Text text="AUDIENCE" x={STAGE_W/2-33} y={STAGE_H-20} fill={PINK} opacity={0.3} fontSize={9} fontFamily="Space Mono" letterSpacing={3}/>

            {/* Movement paths */}
            {Object.entries(paths).map(([id, path]) => {
              const dancer = dancers.find(d => d.id === parseInt(id));
              const faded  = spotlightDancerId && spotlightDancerId !== parseInt(id);
              const pts    = cubicPts(path);
              return (
                <React.Fragment key={`path-${id}`}>
                  <Line points={pts} stroke={dancer?.color ?? PINK} strokeWidth={faded ? 0.4 : 1.2}
                    opacity={faded ? 0.05 : 0.28} dash={[5,4]} lineCap="round"/>
                  {isAnimating && !faded && (
                    <Line points={cubicPts(path, Math.max(2, Math.floor(40*animProgress)))}
                      stroke={dancer?.color} strokeWidth={2.5} opacity={0.75} lineCap="round"/>
                  )}
                  {!isAnimating && (
                    <Arrow points={pts.slice(-4)} fill={dancer?.color} stroke={dancer?.color}
                      strokeWidth={0.8} pointerLength={6} pointerWidth={5} opacity={faded ? 0.05 : 0.45}/>
                  )}
                </React.Fragment>
              );
            })}

            {/* Danger zones */}
            {!isAnimating && [...dangers].map(id => {
              const p = pos[id]; if (!p) return null;
              return <Rect key={`dz-${id}`} x={p.x-20} y={p.y-20} width={40} height={40}
                fill="transparent" stroke="#ff4444" strokeWidth={1} cornerRadius={4} dash={[4,3]} opacity={0.8}/>;
            })}

            {/* Ghost targets */}
            {isAnimating && toF && dancers.map(d => {
              const to = toF.positions[d.id]; if (!to) return null;
              return <Rect key={`ghost-${d.id}`} x={to.x-HALF} y={to.y-HALF} width={32} height={32}
                fill="transparent" stroke={d.color} strokeWidth={1} cornerRadius={4} opacity={0.2} dash={[4,3]}/>;
            })}

            {/* Dancer squares */}
            {dancers.map(dancer => {
              const p = getPos(dancer); if (!p) return null;
              const spotlit = spotlightDancerId === dancer.id;
              const faded   = spotlightDancerId && !spotlit;
              // Show up to 5 chars of first name
              const label   = dancer.name.split(' ')[0].slice(0, 6).toUpperCase();

              return (
                <React.Fragment key={dancer.id}>
                  {/* Glow ring when spotlit or animating */}
                  {(spotlit || (isAnimating && !faded)) && (
                    <Rect x={p.x-20} y={p.y-20} width={40} height={40}
                      fill={dancer.color} opacity={0.15} cornerRadius={8}/>
                  )}

                  {/* Dancer square */}
                  <Rect
                    x={p.x-HALF} y={p.y-HALF} width={32} height={32}
                    fill={dancer.color}
                    stroke={spotlit ? '#1a0812' : dancer.color}
                    strokeWidth={spotlit ? 2 : 0}
                    cornerRadius={5}
                    opacity={faded ? 0.15 : 1}
                    shadowColor={dancer.color}
                    shadowBlur={spotlit ? 10 : isAnimating ? 8 : 3}
                    shadowOpacity={faded ? 0 : 0.35}
                    draggable={!isAnimating && !!selectedFormationId}
                    dragBoundFunc={node => ({
                      x: Math.max(DRAG_MIN_X, Math.min(DRAG_MAX_X, node.x)),
                      y: Math.max(DRAG_MIN_Y, Math.min(DRAG_MAX_Y, node.y)),
                    })}
                    onDragEnd={e => updateDancerPosition(
                      selectedFormationId, dancer.id,
                      e.target.x() + HALF, e.target.y() + HALF
                    )}
                  />

                  {/* Initial letter inside square */}
                  <Text
                    text={dancer.name.charAt(0).toUpperCase()}
                    x={p.x-HALF} y={p.y-7} width={32} align="center"
                    fontSize={13} fill="#fff" fontFamily="Space Mono" fontStyle="bold"
                    opacity={faded ? 0.15 : 1} listening={false}
                  />

                  {/* Full name below square */}
                  <Text
                    text={label}
                    x={p.x-30} y={p.y+18} width={60} align="center"
                    fontSize={9} fill={dancer.color} fontFamily="Space Mono"
                    opacity={faded ? 0.15 : 0.9} listening={false}
                  />
                </React.Fragment>
              );
            })}
          </Layer>
        </Stage>
      </div>

      {/* Meta bar */}
      <div className="stage-meta">
        <span>Audience View</span>
        <div className="stage-meta-right">
          {!isAnimating && selectedFormationId && !isInSeq && (
            <button className="btn btn-sm" onClick={() => useStore.getState().addToSequence(selectedFormationId)}>
              + Add to Sequence
            </button>
          )}
          {isAnimating && (
            <button className="btn btn-sm btn-danger" onClick={() => useStore.getState().stopAnimation()}>
              ⏹ Stop
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
