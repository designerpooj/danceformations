import React from 'react';
import Toolbar from './components/Toolbar';
import StageCanvas from './components/Stage';
import SuggestionsPanel from './components/SuggestionsPanel';
import SequencePanel from './components/SequenceBuilder';
import './App.css';

export default function App() {
  return (
    <div className="app">
      {/* ── Header ── */}
      <header className="app-header">
        <div className="header-brand">
          <div className="header-logo">CHOREO</div>
        </div>
        <nav className="header-nav">
          <span className="nav-link">Export</span>
          <div className="hamburger">
            <span /><span /><span />
          </div>
        </nav>
      </header>

      {/* ── Workspace ── */}
      <div className="workspace">
        <Toolbar />

        <main className="panel-stage">
          <StageCanvas />
          <SuggestionsPanel />
        </main>

        <SequencePanel />
      </div>
    </div>
  );
}
