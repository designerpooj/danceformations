import { useStore } from '../store';

export default function Toolbar() {
  const {
    dancers, spotlightDancerId, pathDancerId,
    addDancer, updateDancer, setSpotlight, setPathDancer,
  } = useStore();

  return (
    <aside className="panel-left">
      {/* Header */}
      <div className="panel-header-block">
        <div className="panel-icon-block">R</div>
        <div className="panel-header-content">
          <div className="panel-header-label">▼ Active Cast</div>
          <div className="panel-header-title">Dancer Roster</div>
          <div className="panel-header-sub">Click ☆ to spotlight</div>
        </div>
      </div>

      {/* Dancer list */}
      <div className="roster-scroll">
        {dancers.length === 0 && (
          <p style={{ color: 'var(--pink-muted)', fontSize: 12, letterSpacing: '0.1em', padding: '12px 0', textTransform: 'none' }}>
            Add dancers to begin.
          </p>
        )}
        {dancers.map((d) => {
          const isPathSelected = pathDancerId === d.id;
          return (
            <div key={d.id} className={`dancer-item ${isPathSelected ? 'path-active' : ''}`}>
              <button
                className="dancer-marker"
                style={{ background: d.color, outline: isPathSelected ? `2px solid ${d.color}` : 'none', outlineOffset: 2 }}
                onClick={() => setPathDancer(d.id)}
                title="View this dancer's path"
              >
                {d.name.charAt(0).toUpperCase()}
              </button>
              <div className="dancer-info">
                <input
                  className="dancer-name-input"
                  value={d.name}
                  onChange={e => updateDancer(d.id, { name: e.target.value })}
                  placeholder="Name..."
                  title="Click to rename"
                />
                {isPathSelected && <span className="path-selected-label">Path view</span>}
              </div>
              <button
                className={`spotlight-icon ${spotlightDancerId === d.id ? 'on' : ''}`}
                onClick={() => setSpotlight(d.id)}
                title="Spotlight"
              >
                {spotlightDancerId === d.id ? '★' : '☆'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Actions */}
      <div className="roster-actions">
        <button className="btn" onClick={addDancer}>+ Add Dancer</button>
      </div>
    </aside>
  );
}
