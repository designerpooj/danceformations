import { create } from 'zustand';
import { generateFormation, getSuggestionsForCount } from './engine/formations';

export const STAGE_W = 800;
export const STAGE_H = 520;

const COLORS = ['#FF6B6B','#4ECDC4','#FFE66D','#A8E6CF','#FF8B94',
                '#B388FF','#80DEEA','#FFCC80','#F48FB1','#AED581',
                '#FF9F43','#48DBFB','#FF6348','#7BED9F','#70A1FF'];

let _formationCounter = 0;
function makeFormationId() { return `f_${++_formationCounter}`; }

export const useStore = create((set, get) => ({
  dancers: [],
  formations: {},       // { [id]: { id, label, type, positions: {[dancerId]: {x,y}} } }
  sequence: [],         // ordered array of formation IDs
  suggestions: [],      // formation IDs not yet in sequence

  selectedFormationId: null,   // formation open in editor
  spotlightDancerId: null,
  pathDancerId: null,          // dancer shown in path view
  stageOrientation: 'audience',

  // ── Timing ───────────────────────────────────────────────────
  bpm: 120,
  formationCounts: {},   // { [formationId]: number } — counts to reach this formation

  setBpm: (v) => set({ bpm: Math.max(40, Math.min(240, Math.round(v))) }),
  setFormationCounts: (id, counts) => set(s => ({
    formationCounts: { ...s.formationCounts, [id]: Math.max(1, Math.round(counts)) },
  })),

  // ── Animation ────────────────────────────────────────────────
  isAnimating: false,
  animFromId: null,
  animToId: null,
  animProgress: 0,
  playAllActive: false,

  startTransition: (fromId, toId) => set({
    isAnimating: true, animFromId: fromId, animToId: toId,
    animProgress: 0, selectedFormationId: fromId,
    playAllActive: false,
  }),
  setAnimProgress: (t) => set({ animProgress: t }),
  finishAnimation: () => {
    const s = get();
    set({ isAnimating: false, animProgress: 0, selectedFormationId: s.animToId });
    if (s.playAllActive) {
      const toIdx = s.sequence.indexOf(s.animToId);
      if (toIdx >= 0 && toIdx < s.sequence.length - 1) {
        setTimeout(() => {
          if (get().playAllActive) {
            set({
              isAnimating: true,
              animFromId: s.sequence[toIdx],
              animToId: s.sequence[toIdx + 1],
              animProgress: 0,
              selectedFormationId: s.sequence[toIdx],
            });
          }
        }, 350);
      } else {
        set({ playAllActive: false });
      }
    }
  },
  stopAnimation: () => set({ isAnimating: false, animProgress: 0, playAllActive: false }),

  startPlayAll: () => {
    const { sequence } = get();
    if (sequence.length < 2) return;
    set({
      playAllActive: true,
      isAnimating: true,
      animFromId: sequence[0],
      animToId: sequence[1],
      animProgress: 0,
      selectedFormationId: sequence[0],
    });
  },

  // ── Dancers ──────────────────────────────────────────────────
  addDancer: () => set((state) => {
    const ids = state.dancers.map(d => d.id);
    const id = ids.length ? Math.max(...ids) + 1 : 1;
    const dancer = { id, name: `Dancer ${id}`, color: COLORS[(id-1) % COLORS.length], height_cm: 165, skill_level: 3 };

    // Add a default position for this dancer in every existing formation
    const formations = { ...state.formations };
    Object.keys(formations).forEach(fid => {
      formations[fid] = {
        ...formations[fid],
        positions: {
          ...formations[fid].positions,
          [id]: { x: STAGE_W/2 + (Math.random()-0.5)*120, y: STAGE_H/2 + (Math.random()-0.5)*80 },
        },
      };
    });
    return { dancers: [...state.dancers, dancer], formations };
  }),

  removeDancer: (id) => set((state) => {
    const formations = { ...state.formations };
    Object.keys(formations).forEach(fid => {
      const pos = { ...formations[fid].positions };
      delete pos[id];
      formations[fid] = { ...formations[fid], positions: pos };
    });
    return { dancers: state.dancers.filter(d => d.id !== id), formations };
  }),

  updateDancer: (id, patch) => set(s => ({
    dancers: s.dancers.map(d => d.id === id ? { ...d, ...patch } : d),
  })),

  // ── Formations ───────────────────────────────────────────────
  _addFormation: (positions, type, label) => {
    const id = makeFormationId();
    const formation = { id, label: label ?? type, type, positions };
    set(s => ({
      formations: { ...s.formations, [id]: formation },
    }));
    return id;
  },

  // Generate suggestions based on dancer count
  generateSuggestions: () => {
    const { dancers, _addFormation } = get();
    const n = dancers.length;
    if (n === 0) return;

    const suggestions = getSuggestionsForCount(n);
    const newIds = suggestions.map(({ name, label }) => {
      const rawPos = generateFormation(n, name);
      const posMap = {};
      dancers.forEach((d, i) => { posMap[d.id] = rawPos[i]; });
      return _addFormation(posMap, name, label);
    });

    set({ suggestions: newIds });
  },

  addToSequence: (formationId) => set(s => {
    if (s.sequence.includes(formationId)) return {};
    return {
      sequence: [...s.sequence, formationId],
      suggestions: s.suggestions.filter(id => id !== formationId),
      selectedFormationId: formationId,
    };
  }),

  removeFromSequence: (formationId) => set(s => ({
    sequence: s.sequence.filter(id => id !== formationId),
    suggestions: [formationId, ...s.suggestions],
    selectedFormationId: s.selectedFormationId === formationId
      ? (s.sequence.find(id => id !== formationId) ?? null)
      : s.selectedFormationId,
  })),

  reorderSequence: (fromIdx, toIdx) => set(s => {
    const seq = [...s.sequence];
    const [item] = seq.splice(fromIdx, 1);
    seq.splice(toIdx, 0, item);
    return { sequence: seq };
  }),

  // Save an edited custom formation into suggestions
  addCustomFormation: (positions) => {
    const { dancers, _addFormation } = get();
    const posMap = {};
    dancers.forEach((d, i) => { posMap[d.id] = positions[i] ?? { x: STAGE_W/2, y: STAGE_H/2 }; });
    const id = _addFormation(posMap, 'custom', 'Custom');
    set(s => ({ suggestions: [...s.suggestions, id], selectedFormationId: id }));
  },

  updateDancerPosition: (formationId, dancerId, x, y) => set(s => ({
    formations: {
      ...s.formations,
      [formationId]: {
        ...s.formations[formationId],
        positions: { ...s.formations[formationId].positions, [dancerId]: { x, y } },
      },
    },
  })),

  setSelectedFormation: (id) => set({ selectedFormationId: id }),
  setSpotlight: (id) => set(s => ({ spotlightDancerId: s.spotlightDancerId === id ? null : id })),
  setPathDancer: (id) => set(s => ({ pathDancerId: s.pathDancerId === id ? null : id })),
  setOrientation: (o) => set({ stageOrientation: o }),
}));
