import { useEffect, useRef, useState, useCallback } from 'react';
import WaveSurfer from 'wavesurfer.js';
import { useStore } from '../store';

export default function Timeline() {
  const {
    project, selectedFormationId, setSelectedFormation,
    isAnimating, startTransition, stopAnimation,
  } = useStore();
  const { formations, audio_url } = project;

  const waveRef = useRef(null);
  const wsRef = useRef(null);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);

  // Play-All sequencing
  const playAllRef = useRef(null);

  useEffect(() => {
    if (!audio_url || !waveRef.current) return;
    wsRef.current = WaveSurfer.create({
      container: waveRef.current,
      waveColor: '#4ECDC4',
      progressColor: '#FF6B6B',
      cursorColor: '#fff',
      height: 60,
      barWidth: 2,
      barGap: 1,
      barRadius: 2,
      normalize: true,
    });
    wsRef.current.load(audio_url);
    wsRef.current.on('audioprocess', t => setCurrentTime(t));
    wsRef.current.on('finish', () => setAudioPlaying(false));
    return () => wsRef.current?.destroy();
  }, [audio_url]);

  function toggleAudio() {
    if (!wsRef.current) return;
    wsRef.current.playPause();
    setAudioPlaying(p => !p);
  }

  // Play a single transition between two adjacent formations
  function playTransition(fromId, toId) {
    if (isAnimating) return;
    startTransition(fromId, toId);
  }

  // Play All: sequence through every formation transition
  const playAll = useCallback(() => {
    if (formations.length < 2 || isAnimating) return;

    const TRANSITION_MS = 2200;
    const PAUSE_MS = 600; // hold at each formation

    formations.forEach((f, i) => {
      if (i === formations.length - 1) return;
      const delay = i * (TRANSITION_MS + PAUSE_MS);

      playAllRef.current = setTimeout(() => {
        startTransition(f.id, formations[i + 1].id);
      }, delay);
    });
  }, [formations, isAnimating, startTransition]);

  function stopAll() {
    clearTimeout(playAllRef.current);
    stopAnimation();
  }

  function formatTime(s) {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, '0')}`;
  }

  return (
    <div className="timeline">
      {/* Waveform */}
      <div className="waveform-wrap">
        {audio_url
          ? <div ref={waveRef} style={{ width: '100%' }} />
          : <div className="waveform-placeholder">Upload an MP3 to see waveform</div>
        }
      </div>
      {audio_url && (
        <div className="playback-controls">
          <button onClick={toggleAudio} className="btn btn-primary btn-sm">
            {audioPlaying ? '⏸ Pause' : '▶ Play'}
          </button>
          <span className="time-display">{formatTime(currentTime)}</span>
        </div>
      )}

      {/* Formation keyframes + transition controls */}
      <div className="keyframes-section">
        <div className="keyframes-header">
          <span className="keyframes-title">Formations</span>
          {formations.length >= 2 && (
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                onClick={isAnimating ? stopAll : playAll}
                className={`btn btn-sm ${isAnimating ? 'btn-danger' : 'btn-accent'}`}>
                {isAnimating ? '⏹ Stop' : '▶ Play All'}
              </button>
            </div>
          )}
        </div>

        <div className="keyframes">
          {formations.map((f, i) => {
            const next = formations[i + 1];
            return (
              <div key={f.id} className="keyframe-group">
                {/* Formation card */}
                <button
                  onClick={() => !isAnimating && setSelectedFormation(f.id)}
                  className={`keyframe-marker ${selectedFormationId === f.id ? 'active' : ''} ${isAnimating ? 'disabled' : ''}`}>
                  <span className="kf-number">{i + 1}</span>
                  <span className="kf-label">{f.type?.charAt(0).toUpperCase() + f.type?.slice(1)}</span>
                  <span className="kf-time">t={f.timestamp}s</span>
                </button>

                {/* Transition arrow between formations */}
                {next && (
                  <button
                    className="transition-btn"
                    onClick={() => playTransition(f.id, next.id)}
                    disabled={isAnimating}
                    title={`Preview transition: Formation ${i+1} → ${i+2}`}>
                    <span className="transition-arrow">▶</span>
                    <span className="transition-label">play</span>
                  </button>
                )}
              </div>
            );
          })}

          {formations.length === 0 && (
            <p className="empty-hint">Generate formations to see transitions</p>
          )}
        </div>
      </div>
    </div>
  );
}
