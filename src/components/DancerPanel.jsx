import { useStore } from '../store';

export default function DancerPanel() {
  const { project, updateDancer, setSpotlight, spotlightDancerId } = useStore();
  const { dancers } = project;

  if (!dancers.length) return (
    <div className="dancer-panel empty">
      <p>No dancers yet. Click <strong>+ Add</strong> in the toolbar.</p>
    </div>
  );

  return (
    <div className="dancer-panel">
      <h3>Dancer Roster</h3>
      <div className="dancer-rows">
        {dancers.map(d => (
          <div key={d.id} className={`dancer-row ${spotlightDancerId === d.id ? 'spotlit' : ''}`}>
            <div className="dancer-swatch" style={{ background: d.color }} />
            <input
              className="dancer-name-input"
              value={d.name}
              onChange={e => updateDancer(d.id, { name: e.target.value })}
            />
            <div className="dancer-meta">
              <label>
                H
                <input type="number" value={d.height_cm} min={100} max={220}
                  onChange={e => updateDancer(d.id, { height_cm: parseInt(e.target.value) })}
                  className="meta-input" />
                cm
              </label>
              <label>
                Skill
                <select value={d.skill_level}
                  onChange={e => updateDancer(d.id, { skill_level: parseInt(e.target.value) })}
                  className="meta-select">
                  {[1,2,3,4,5].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
            </div>
            <button onClick={() => setSpotlight(d.id)} className="spotlight-btn"
              title="Spotlight this dancer">
              {spotlightDancerId === d.id ? '★' : '☆'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
