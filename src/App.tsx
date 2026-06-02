import { useState, useEffect, useRef } from 'react';
import { TRACKS, audioService } from './lib/audioService';
import { Track } from './types';
import { SnakeGame } from './components/SnakeGame';
import { 
  Gamepad2, 
  HelpCircle, 
  Sparkles, 
  Award, 
  Volume2, 
  VolumeX,
  Trophy,
  History,
  Info,
  Disc,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Sliders,
  PlayCircle,
  Radio,
  Headphones,
  Zap,
  Music
} from 'lucide-react';

export default function App() {
  const [activeTrack, setActiveTrack] = useState<Track>(TRACKS[0]);
  const [sessionHighScore, setSessionHighScore] = useState<number>(() => {
    return Number(localStorage.getItem('neon_snake_highscore')) || 0;
  });
  
  // Game metrics
  const [gameScore, setGameScore] = useState<number>(0);
  const [recentScores, setRecentScores] = useState<number[]>(() => {
    const saved = localStorage.getItem('neon_snake_recents');
    return saved ? JSON.parse(saved) : [];
  });
  const [achievement, setAchievement] = useState<string | null>(null);

  // Audio Player states
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [trackSeconds, setTrackSeconds] = useState<number>(0);
  const [volume, setVolume] = useState<number>(0.6);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isLockedByBrowser, setIsLockedByBrowser] = useState<boolean>(true);
  
  const bottomVisualizerRef = useRef<HTMLCanvasElement | null>(null);

  // Sync volume increments
  useEffect(() => {
    audioService.setVolume(isMuted ? 0 : volume);
  }, [volume, isMuted]);

  // Handle live time increments from synthesizer sequencer trigger
  const handleTimeUpdate = (elapsed: number) => {
    setTrackSeconds(elapsed);
  };

  const togglePlay = () => {
    setIsLockedByBrowser(false);
    if (isPlaying) {
      audioService.stop();
      setIsPlaying(false);
    } else {
      audioService.start(activeTrack.id, handleTimeUpdate);
      setIsPlaying(true);
    }
  };

  const handleNext = () => {
    const currentIndex = TRACKS.findIndex(t => t.id === activeTrack.id);
    const nextIndex = (currentIndex + 1) % TRACKS.length;
    const nextTrack = TRACKS[nextIndex];
    
    setActiveTrack(nextTrack);
    audioService.resetTrackTimer();
    setTrackSeconds(0);
    
    if (isPlaying) {
      audioService.start(nextTrack.id, handleTimeUpdate);
    }
  };

  const handlePrev = () => {
    const currentIndex = TRACKS.findIndex(t => t.id === activeTrack.id);
    const prevIndex = (currentIndex - 1 + TRACKS.length) % TRACKS.length;
    const prevTrack = TRACKS[prevIndex];
    
    setActiveTrack(prevTrack);
    audioService.resetTrackTimer();
    setTrackSeconds(0);
    
    if (isPlaying) {
      audioService.start(prevTrack.id, handleTimeUpdate);
    }
  };

  const handleTrackSelect = (track: Track) => {
    setIsLockedByBrowser(false);
    setActiveTrack(track);
    audioService.resetTrackTimer();
    setTrackSeconds(0);
    
    audioService.start(track.id, handleTimeUpdate);
    setIsPlaying(true);
  };

  // Sound Visualizer Canvas Drawer Loop (In Bottom Bar)
  useEffect(() => {
    const canvas = bottomVisualizerRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animFrameId: number;

    const draw = () => {
      const width = canvas.width;
      const height = canvas.height;
      
      ctx.fillStyle = 'rgba(9, 9, 11, 0.25)'; // slight trail effect
      ctx.fillRect(0, 0, width, height);

      const freqData = audioService.getAnalyserData();
      const numBars = 20;
      const barWidth = (width / numBars) - 1.5;

      for (let i = 0; i < numBars; i++) {
        const factor = isPlaying ? freqData[i * 2] || 0 : (4 + Math.abs(Math.sin((Date.now() / 400) + i)) * 14);
        const barHeight = (factor / 255) * (height - 6) + 2;

        const grad = ctx.createLinearGradient(0, height, 0, 0);
        grad.addColorStop(0, '#1c1c24');
        grad.addColorStop(0.5, activeTrack.color);
        grad.addColorStop(1, '#ffffff');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(i * (barWidth + 1.5), height - barHeight, barWidth, barHeight, [1.5, 1.5, 0, 0]);
        ctx.fill();
      }

      animFrameId = requestAnimationFrame(draw);
    };

    animFrameId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animFrameId);
  }, [isPlaying, activeTrack]);

  // Sync states for milestones
  const handleEat = (score: number) => {
    setGameScore(score);
    
    if (score === 50) {
      triggerMilestone('🔥 OVERCLOCK ACTIVATED - Game speed optimized');
    } else if (score === 100) {
      triggerMilestone('👑 METRIC MASTERY - Leaderboard entry claimed');
    } else if (score > sessionHighScore && sessionHighScore > 0) {
      triggerMilestone('⚡ CEILING CRACKED - Set new personal best!');
    }
  };

  const handleGameOver = (finalScore: number) => {
    setRecentScores(prev => {
      const next = [finalScore, ...prev.slice(0, 3)];
      localStorage.setItem('neon_snake_recents', JSON.stringify(next));
      return next;
    });

    const savedHighScore = Number(localStorage.getItem('neon_snake_highscore')) || 0;
    if (finalScore > savedHighScore) {
      setSessionHighScore(finalScore);
    }
  };

  const triggerMilestone = (msg: string) => {
    setAchievement(msg);
    setTimeout(() => {
      setAchievement(null);
    }, 4500);
  };

  // Convert minutes & seconds formatted duration
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // Monitor highscore changes locally
  useEffect(() => {
    const interval = setInterval(() => {
      const saved = Number(localStorage.getItem('neon_snake_highscore')) || 0;
      if (saved !== sessionHighScore) {
        setSessionHighScore(saved);
      }
    }, 1500);
    return () => clearInterval(interval);
  }, [sessionHighScore]);

  return (
    <div className="h-screen w-full bg-black text-white flex flex-col font-mono overflow-hidden select-none relative">
      
      {/* Background scanline background lines block */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%)] bg-[length:100%_4px] pointer-events-none z-10"></div>

      {/* Top Navigation Bar Header */}
      <header className="h-16 border-b-2 border-cyan-400/30 bg-black flex items-center px-8 justify-between z-10 flex-shrink-0 animate-crt-flicker">
        <div className="flex items-center gap-3">
          <div 
            className="w-8 h-8 rounded-none bg-black border-2 border-[#ff007f] flex items-center justify-center transition-shadow duration-500 shadow-[0_0_10px_#ff007f]"
          >
            <Gamepad2 className="w-4 h-4 text-[#00f0ff] animate-pulse" />
          </div>
          <span className="font-extrabold tracking-widest text-base uppercase font-mono text-[#00f0ff] animate-hud-glitch">
            GLITCH_CONSOLE<span className="text-[#ff007f]">_0x0</span>
          </span>
        </div>

        <div className="hidden md:flex gap-8 text-[10px] font-black tracking-widest uppercase font-mono">
          <span className="text-cyan-400 cursor-default animate-pulse">&gt; SYS_ACTIVE</span>
          <span className="text-zinc-400 hover:text-[#ff007f] cursor-pointer transition-colors" onClick={() => triggerMilestone(`RECORD ATTAINED: ${sessionHighScore} PTS`)}>[ LEADERBOARDS ]</span>
          <span className="text-zinc-400 hover:text-[#00f0ff] cursor-pointer transition-colors" style={{ color: activeTrack.color }}>[ SOUNDBANKS ]</span>
        </div>

        <div className="w-32 text-right">
          <span className="text-xs text-zinc-500 font-mono text-[#ff007f] hover:text-white transition duration-300">DUMP_V2.4.0</span>
        </div>
      </header>

      {/* Main Content Workspace Layout */}
      <main className="flex-1 flex flex-col lg:flex-row overflow-hidden relative z-10">
        
        {/* Left Rail: Playlist Track Selection List */}
        <aside className="w-full lg:w-72 border-r-2 border-cyan-400/30 bg-black p-6 flex flex-col gap-6 overflow-y-auto index-30 animate-crt-flicker">
          <div>
            <h2 className="text-[10px] uppercase tracking-widest text-[#ff007f] mb-4 font-black font-mono">&gt; AUDIO_SOUNDBANKS</h2>
            
            <div className="space-y-3">
              {TRACKS.map((t, idx) => {
                const isSelected = t.id === activeTrack.id;
                return (
                  <div
                    key={t.id}
                    onClick={() => handleTrackSelect(t)}
                    style={{ borderColor: isSelected ? '#ff007f' : 'rgba(255,255,255,0.08)' }}
                    className={`group relative p-3 rounded-none border-2 transition-all cursor-pointer ${
                      isSelected 
                        ? 'bg-[#ff007f]/10 shadow-[0_0_12px_rgba(255,0,127,0.2)]' 
                        : 'hover:bg-cyan-950/20 bg-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-10 h-10 rounded-none flex items-center justify-center transition-all duration-300 border-2"
                        style={{ 
                          backgroundColor: isSelected ? '#ff007f' : 'black',
                          color: isSelected ? 'black' : '#00f0ff',
                          borderColor: isSelected ? 'white' : '#00f0ff'
                        }}
                      >
                        {(() => {
                          const iconClass = `w-5 h-5 transition-transform duration-300 ${isSelected && isPlaying ? 'animate-pulse' : 'group-hover:scale-110'}`;
                          
                          if (isSelected && isPlaying) {
                            return <Disc className={`${iconClass} animate-spin`} />;
                          }
                          
                          switch (t.id) {
                            case 'neon-cruiser':
                              return <Radio className={iconClass} />;
                            case 'cyberpunk-sunset':
                              return <Headphones className={iconClass} />;
                            case 'glitch-hop-grid':
                              return <Zap className={iconClass} />;
                            default:
                              return <Music className={iconClass} />;
                          }
                        })()}
                      </div>
                      
                      <div className="overflow-hidden pr-4">
                        <div 
                          className="text-xs font-black truncate uppercase transition-colors"
                          style={{ color: isSelected ? '#fff' : '#00f0ff' }}
                        >
                          {t.title}
                        </div>
                        <div className="text-[9px] text-[#ff007f] uppercase tracking-widest font-mono mt-0.5">{t.genre}</div>
                      </div>
                    </div>

                    {isSelected && isPlaying && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        <div className="flex gap-0.5 items-end h-3">
                          <div className="w-[2px] h-2 animate-pulse bg-white"></div>
                          <div className="w-[2px] h-3 animate-pulse bg-white"></div>
                          <div className="w-[2px] h-1 animate-pulse bg-white"></div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-auto">
            <div className="p-4 rounded-none bg-[#ff007f]/10 border-2 border-[#ff007f] shadow-[0_0_15px_rgba(255,0,127,0.1)] relative">
              <div className="absolute inset-0 glitch-static opacity-10"></div>
              <p className="text-[10px] text-[#ff007f] uppercase tracking-widest mb-1.5 font-black">&gt; NEURAL_GOAL</p>
              <p className="text-xs text-cyan-300 leading-relaxed">COLLECT GLOWING SPECIAL CYAN TARGETS INSIDE THE GRID TO TRIGGER FULL OVERCLOCK BUFFER INJECTION.</p>
            </div>
          </div>
        </aside>

        {/* Center Section: Snake Game Console */}
        <section className="flex-1 bg-black/60 flex flex-col items-center justify-center relative p-6 overflow-y-auto">
          {/* Subtle grid pattern background alignment */}
          <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 1.5px 1.5px, rgba(255,255,255,0.06) 1px, transparent 0)', backgroundSize: '24px 24px' }}></div>
          
          <div className="relative w-full max-w-[500px]">
            {achievement && (
              <div 
                className="absolute top-2 left-1/2 -translate-x-1/2 z-20 px-4 py-2 bg-black/90 border rounded-xl text-center shadow-2xl transition-all font-mono text-xs w-[90%] font-bold animate-pulse text-white flex flex-col gap-0.5"
                style={{ borderColor: activeTrack.color, boxShadow: `0 0 15px ${activeTrack.color}40` }}
              >
                <span className="text-[9px] text-zinc-500 tracking-wider">SYSTEM OPTIMAL</span>
                {achievement}
              </div>
            )}

            <SnakeGame 
              activeColor={activeTrack.color}
              onEat={handleEat}
              onGameOver={handleGameOver}
            />
          </div>
        </section>

        {/* Right Rail: Stats Dashboard */}
        <aside className="w-full lg:w-64 border-l-2 border-cyan-400/30 bg-black p-6 flex flex-col gap-6 overflow-y-auto animate-crt-flicker">
          <h2 className="text-[10px] uppercase tracking-widest text-[#ff007f] mb-2 font-black font-mono">&gt; TELEMETRY_LOGS</h2>
          
          <div className="space-y-6">
            
            {/* Speed Metric */}
            <div>
              <div className="flex justify-between text-[10px] uppercase tracking-wider text-cyan-300 mb-2 font-bold font-mono">
                <span>CPU_CLOCK SPEED</span>
                <span className="text-white">{Math.min(1.8, 1 + gameScore * 0.005).toFixed(2)}x</span>
              </div>
              <div className="h-2 bg-zinc-950 border border-cyan-400/35 rounded-none overflow-hidden">
                <div 
                  className="h-full rounded-none transition-all duration-500" 
                  style={{ 
                    width: `${Math.min(100, 20 + gameScore * 0.6)}%`, 
                    backgroundColor: '#00f0ff',
                    boxShadow: `0 0 10px #00f0ff`
                  }}
                />
              </div>
            </div>

            {/* Sync Progress Bar */}
            <div>
              <div className="flex justify-between text-[10px] uppercase tracking-wider text-cyan-300 mb-2 font-bold font-mono">
                <span>SYNTH_WAVE SYNC</span>
                <span className="text-[#ff007f]">{isPlaying ? '100% ONLINE' : 'LOCKED'}</span>
              </div>
              <div className="h-2 bg-zinc-950 border border-cyan-400/35 rounded-none overflow-hidden">
                <div 
                  className="h-full bg-[#ff007f] rounded-none transition-all duration-700" 
                  style={{ 
                    width: isPlaying ? '100%' : '20%',
                    boxShadow: '0 0 10px #ff007f'
                  }}
                />
              </div>
            </div>

            {/* High Performance Leaderboard details */}
            <div className="pt-4 border-t-2 border-cyan-400/30">
              <p className="text-[10px] text-[#ff007f] uppercase tracking-widest mb-4 font-black font-mono">&gt; HIGH_PERFORMERS</p>
              
              <div className="space-y-3 font-mono text-xs uppercase">
                <div className="flex items-center justify-between">
                  <span className="text-zinc-400">01. Synth_Kid</span>
                  <span className="text-[#00f0ff] font-bold">1,450 PTS</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-400">02. Neon_Prowler</span>
                  <span className="text-[#00f0ff] font-bold">1,120 PTS</span>
                </div>
                <div className="flex items-center justify-between bg-[#ff007f]/5 p-1 border border-dashed border-[#ff007f]/40">
                  {/* Current Active Player row */}
                  <span className="font-bold text-white">03. Guest_You</span>
                  <span className="font-black text-[#ff007f]">{gameScore} PTS</span>
                </div>
              </div>
            </div>

            {/* Recents Log */}
            <div className="pt-4 border-t-2 border-cyan-400/30">
              <p className="text-[10px] text-[#ff007f] uppercase tracking-widest mb-3 font-black font-mono">&gt; HISTORIC_ATTUNEMENT</p>
              
              {recentScores.length > 0 ? (
                <div className="space-y-2">
                  {recentScores.map((score, index) => (
                    <div key={index} className="flex justify-between items-center text-[10px] bg-black border border-cyan-400/20 py-1.5 px-2.5 rounded-none font-mono">
                      <span className="text-zinc-500">RUN_SYS #{recentScores.length - index}</span>
                      <strong className="text-[#00f0ff]">{score} PTS</strong>
                    </div>
                  ))}
                </div>
              ) : (
                <span className="text-[10px] text-zinc-600 font-mono block text-center py-2 border-2 border-dashed border-zinc-800 rounded-none uppercase">
                  No records synchronized.
                </span>
              )}
            </div>

          </div>
        </aside>

      </main>

      {/* Master Bottom Controller Segment (The continuous synthwave engine controller) */}
      <footer className="h-24 bg-black border-t-2 border-cyan-400/30 px-8 flex items-center justify-between gap-8 z-10 flex-shrink-0 animate-crt-flicker">
        
        {/* Track Title and Artist representation info */}
        <div className="flex items-center gap-4 w-1/4 min-w-[180px]">
          <div 
            className="w-12 h-12 rounded-none border-2 border-[#00f0ff] bg-black flex items-center justify-center transition-all duration-700 relative overflow-hidden"
            style={{ 
              boxShadow: isPlaying ? `0 0 15px rgba(0,240,255,0.4)` : 'none'
            }}
          >
            <div className="absolute inset-0 bg-[#00f0ff]/10 animate-pulse pointer-events-none"></div>
            <Disc className={`w-6 h-6 text-white ${isPlaying ? 'animate-spin' : ''}`} />
          </div>

          <div className="overflow-hidden">
            <div className="text-xs font-black text-[#00f0ff] uppercase tracking-wider truncate">{activeTrack.title}</div>
            <div className="text-[10px] text-[#ff007f] uppercase tracking-widest font-mono mt-0.5 truncate">{activeTrack.artist}</div>
          </div>
        </div>

        {/* Play control knobs indicators and scrubber timeline */}
        <div className="flex flex-col items-center flex-1 max-w-xl gap-2.5">
          <div className="flex items-center gap-6">
            {/* Prev Track toggle */}
            <button 
              onClick={handlePrev}
              className="text-zinc-500 hover:text-white transition-colors active:scale-90 cursor-pointer"
              title="Previous Track"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            
            {/* Big central Play / Pause toggle */}
            <button 
              onClick={togglePlay}
              className="w-10 h-10 rounded-none bg-black text-[#ff007f] border-2 border-[#ff007f] flex items-center justify-center hover:scale-105 active:scale-95 transition-all cursor-pointer shadow-[0_0_15px_rgba(255,0,127,0.3)] outline-none"
              title={isPlaying ? "Pause" : "Play synth"}
            >
              {isPlaying ? (
                <Pause className="w-5 h-5 text-white stroke-[3]" />
              ) : (
                <Play className="w-5 h-5 text-white fill-white ml-0.5 stroke-[3]" />
              )}
            </button>

            {/* Next Track toggle */}
            <button 
              onClick={handleNext}
              className="text-zinc-500 hover:text-white transition-colors active:scale-90 cursor-pointer"
              title="Next Track"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          <div className="w-full flex items-center gap-3">
            <span className="text-[10px] font-mono text-cyan-300">{formatTime(trackSeconds)}</span>
            
            {/* Interactive scrub progress simulator */}
            <div className="flex-1 h-2 bg-zinc-950 border border-cyan-400/20 rounded-none relative">
              {(() => {
                const durParts = activeTrack.duration.split(':');
                const totalDur = parseInt(durParts[0], 10) * 60 + parseInt(durParts[1], 10);
                const percent = (trackSeconds / totalDur) * 100;
                return (
                  <>
                    <div 
                      className="absolute left-0 top-0 bottom-0 rounded-none transition-all duration-300" 
                      style={{ 
                        width: `${percent}%`, 
                        backgroundColor: '#ff007f',
                        boxShadow: `0 0 8px #ff007f`
                      }} 
                    />
                    <div 
                      className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-none border border-black shadow-md transition-all duration-300"
                      style={{ left: `calc(${percent}% - 6px)` }}
                    />
                  </>
                );
              })()}
            </div>

            <span className="text-[10px] font-mono text-cyan-300">{activeTrack.duration}</span>
          </div>
        </div>

        {/* Volume controls indicators, audio mute switcher & spectrum visualizer canvas */}
        <div className="flex items-center justify-end gap-6 w-1/4">
          
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsMuted(prev => !prev)}
              className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-red-500" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(e) => {
                setVolume(parseFloat(e.target.value));
                setIsMuted(false);
              }}
              className="w-16 sm:w-24 h-1 bg-zinc-800 rounded-none cursor-pointer outline-none appearance-none"
              style={{ accentColor: '#00f0ff' }}
              aria-label="Volume Slider"
            />
          </div>

          {/* Miniature live spectrum drawing bar canvas */}
          <div className="hidden xl:block bg-black border-2 border-[#ff007f]/40 rounded-none p-1 shadow-[0_0_8px_rgba(255,0,127,0.1)]">
            <canvas 
              ref={bottomVisualizerRef} 
              width={100} 
              height={30}
              className="block opacity-90"
              title="Spectral output"
            />
          </div>

        </div>

      </footer>

      {/* Browser lock alert fallback popup modal */}
      {isLockedByBrowser && (
        <div className="absolute top-4 right-4 z-40 bg-black border-2 border-[#ff007f] p-4 shadow-[0_0_15px_#ff007f] max-w-xs flex flex-col gap-2.5 animate-crt-flicker">
          <div className="flex items-start gap-2">
            <HelpCircle className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5 animate-pulse" />
            <div className="text-[10px] text-cyan-300 font-mono leading-relaxed uppercase">
              &gt; AUDIO_SYSTEM_MUTED. REQUIRES USER INTERACTIVE EXPLICIT GESTURE TO AWAKEN RAW SEQUENCER CLOCK.
            </div>
          </div>
          <button
            onClick={togglePlay}
            className="w-full text-[10px] font-black font-mono py-2 rounded-none bg-cyan-400 text-black hover:bg-cyan-300 transition tracking-widest uppercase cursor-pointer border-2 border-white"
            style={{ boxShadow: '0 0 10px #00f0ff' }}
          >
            SYS_ACTIVATE_SEQ()
          </button>
        </div>
      )}

    </div>
  );
}
