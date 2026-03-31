import { STAGE_W, STAGE_H } from '../store';

const PINK = '#E55B8F';

export default function FormationCard({
  formation, dancers, width = 120, height = 76,
  highlightDancerId = null, selected = false, onClick, onAdd,
}) {
  if (!formation) return null;
  const sx = width / STAGE_W;
  const sy = height / STAGE_H;

  return (
    <div className={`formation-card ${selected ? 'selected' : ''}`} onClick={onClick}>
      <svg width={width} height={height} className="formation-card-svg" style={{ background: '#fff' }}>
        {/* Grid */}
        {Array.from({ length: 4 }, (_, i) => (
          <line key={`v${i}`} x1={(i+1)*width/5} y1={0} x2={(i+1)*width/5} y2={height}
            stroke={PINK} strokeWidth={0.3} opacity={0.15} />
        ))}
        {Array.from({ length: 3 }, (_, i) => (
          <line key={`h${i}`} x1={0} y1={(i+1)*height/4} x2={width} y2={(i+1)*height/4}
            stroke={PINK} strokeWidth={0.3} opacity={0.15} />
        ))}
        {/* Crosshair */}
        <line x1={width/2} y1={0} x2={width/2} y2={height} stroke={PINK} strokeWidth={0.5} opacity={0.3} />
        <line x1={0} y1={height/2} x2={width} y2={height/2} stroke={PINK} strokeWidth={0.5} opacity={0.3} />

        {/* Dancer squares */}
        {dancers.map(dancer => {
          const p = formation.positions[dancer.id];
          if (!p) return null;
          const cx = p.x * sx;
          const cy = p.y * sy;
          const isHL = highlightDancerId === dancer.id;
          const s = isHL ? 6 : 5;
          return (
            <g key={dancer.id}>
              {isHL && <rect x={cx-s-2} y={cy-s-2} width={(s+2)*2} height={(s+2)*2}
                fill={dancer.color} opacity={0.18} rx={2} />}
              <rect
                x={cx-s} y={cy-s} width={s*2} height={s*2}
                fill={dancer.color}
                stroke={dancer.color}
                strokeWidth={isHL ? 0 : 0.8}
                opacity={highlightDancerId && !isHL ? 0.15 : 1}
                rx={1}
              />
              <text x={cx} y={cy+3.5} textAnchor="middle"
                fontSize={isHL ? 5.5 : 5} fill="#fff"
                fontFamily="Space Mono" opacity={highlightDancerId && !isHL ? 0.15 : 1}>
                {dancer.name.charAt(0).toUpperCase()}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="card-footer">
        <span className="card-label">{formation.label ?? formation.type}</span>
        {onAdd && (
          <button className="card-add-btn" onClick={e => { e.stopPropagation(); onAdd(); }}>
            + Add
          </button>
        )}
      </div>
    </div>
  );
}
