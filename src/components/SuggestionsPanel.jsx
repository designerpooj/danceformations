import { useStore } from '../store';
import FormationCard from './FormationCard';

export default function SuggestionsPanel() {
  const {
    dancers, formations, suggestions, selectedFormationId,
    setSelectedFormation, addToSequence, generateSuggestions,
  } = useStore();

  return (
    <div className="suggestions-strip">
      <div className="strip-header">
        <span>Formation Ideas</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {suggestions.length > 0 && (
            <span style={{ color: 'var(--pink-muted)', fontSize: 10 }}>Click to preview · + Add to sequence</span>
          )}
          <button
            className="btn btn-sm btn-solid"
            onClick={generateSuggestions}
            disabled={dancers.length === 0}
          >
            Generate Ideas
          </button>
        </div>
      </div>
      {suggestions.length > 0 && (
        <div className="strip-scroll">
          {suggestions.map(id => {
            const f = formations[id];
            if (!f) return null;
            return (
              <FormationCard
                key={id}
                formation={f}
                dancers={dancers}
                width={120}
                height={76}
                selected={selectedFormationId === id}
                onClick={() => setSelectedFormation(id)}
                onAdd={() => addToSequence(id)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
