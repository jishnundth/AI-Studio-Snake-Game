import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Position, Direction, GameState, Particle } from '../types';
import { audioService } from '../lib/audioService';
import { Play, RotateCcw, Keyboard, Award, Flame, RefreshCw, Smartphone } from 'lucide-react';

interface SnakeGameProps {
  activeColor: string;
  onEat: (score: number) => void;
  onGameOver: (score: number) => void;
}

const GRID_SIZE = 20; // 20x20 cells

export const SnakeGame: React.FC<SnakeGameProps> = ({
  activeColor,
  onEat,
  onGameOver
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  
  // Game states
  const [snake, setSnake] = useState<Position[]>([
    { x: 10, y: 10 },
    { x: 10, y: 11 },
    { x: 10, y: 12 }
  ]);
  const [direction, setDirection] = useState<Direction>('UP');
  const [food, setFood] = useState<Position>({ x: 5, y: 5 });
  const [specialFood, setSpecialFood] = useState<Position | null>(null);
  const [specialFoodTimer, setSpecialFoodTimer] = useState<number>(0);
  
  const [gameState, setGameState] = useState<GameState>('IDLE');
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(() => {
    return Number(localStorage.getItem('neon_snake_highscore')) || 0;
  });
  
  // Game settings
  const [speedMs, setSpeedMs] = useState<number>(110);
  const [wrapAround, setWrapAround] = useState<boolean>(true);
  const [controlMode, setControlMode] = useState<'keyboard' | 'touch'>('keyboard');
  const [retroScanlines, setRetroScanlines] = useState<boolean>(true);

  // Particles & Animations
  const particlesRef = useRef<Particle[]>([]);
  const gameIntervalRef = useRef<number | null>(null);
  const lastDirectionRef = useRef<Direction>('UP');

  // Load High Score
  useEffect(() => {
    const saved = localStorage.getItem('neon_snake_highscore');
    if (saved) {
      setHighScore(parseInt(saved, 10));
    }
  }, []);

  // Generate random coordinate not occupied by Snake
  const generateRandomFood = useCallback((currentSnake: Position[]): Position => {
    let position: Position;
    let attempts = 0;
    do {
      position = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
      attempts++;
    } while (
      currentSnake.some(segment => segment.x === position.x && segment.y === position.y) &&
      attempts < 100
    );
    return position;
  }, []);

  // Spawn special glowing cyan food occasionally
  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    const interval = setInterval(() => {
      if (Math.random() > 0.6 && !specialFood) {
        const specialPos = generateRandomFood(snake);
        setSpecialFood(specialPos);
        setSpecialFoodTimer(8); // stays active for 8 moves or seconds
      }
    }, 12000);

    return () => clearInterval(interval);
  }, [gameState, specialFood, snake, generateRandomFood]);

  // Special food timer count down
  useEffect(() => {
    if (!specialFood) return;
    if (specialFoodTimer <= 0) {
      setSpecialFood(null);
    }
  }, [specialFoodTimer, specialFood]);

  // Reset Game Function
  const resetGame = () => {
    if (gameIntervalRef.current) {
      clearInterval(gameIntervalRef.current);
    }
    
    const initialSnake = [
      { x: 10, y: 10 },
      { x: 10, y: 11 },
      { x: 10, y: 12 }
    ];
    setSnake(initialSnake);
    setDirection('UP');
    lastDirectionRef.current = 'UP';
    setScore(0);
    setSpecialFood(null);
    
    const freshFood = generateRandomFood(initialSnake);
    setFood(freshFood);
    
    setGameState('PLAYING');
    particlesRef.current = [];
  };

  // Score modifier and Audio FX trigger on eat
  const handleFoodConsumed = (isSpecial: boolean) => {
    audioService.playEatSound();
    
    const points = isSpecial ? 50 : 10;
    setScore(prev => {
      const nextScore = prev + points;
      if (nextScore > highScore) {
        setHighScore(nextScore);
        localStorage.setItem('neon_snake_highscore', nextScore.toString());
      }
      onEat(nextScore);
      return nextScore;
    });

    // Create a burst of colorful neon custom particles
    createParticles(
      isSpecial ? specialFood! : food,
      isSpecial ? '#00ffff' : activeColor, 
      24
    );

    if (isSpecial) {
      setSpecialFood(null);
    } else {
      setFood(generateRandomFood(snake));
    }

    // Adapt speed dynamically as you grow
    if (score > 0 && score % 40 === 0) {
      setSpeedMs(prev => Math.max(50, prev - 8));
    }
  };

  // Particles Generator
  const createParticles = (pos: Position, color: string, count: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const cellSize = canvas.width / GRID_SIZE;
    const pxX = pos.x * cellSize + cellSize / 2;
    const pxY = pos.y * cellSize + cellSize / 2;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 4 + 2;
      particlesRef.current.push({
        x: pxX,
        y: pxY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        alpha: 1.0,
        size: Math.random() * 3 + 1.5,
        life: 1.0
      });
    }
  };

  // Handle key listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Toggle device trigger preventDefault for scrolling keys
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (gameState !== 'PLAYING') {
        if (e.key === ' ' || e.key === 'Enter') {
          resetGame();
        }
        return;
      }

      const lastDir = lastDirectionRef.current;
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (lastDir !== 'DOWN') setDirection('UP');
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (lastDir !== 'UP') setDirection('DOWN');
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (lastDir !== 'RIGHT') setDirection('LEFT');
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (lastDir !== 'LEFT') setDirection('RIGHT');
          break;
        case 'p':
        case 'P':
          setGameState('PAUSED');
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, snake, generateRandomFood]);

  // Main game tick logic
  const moveSnake = useCallback(() => {
    if (gameState !== 'PLAYING') return;

    setSnake(prevSnake => {
      const head = prevSnake[0];
      let newHead = { ...head };

      // Update position coordinates
      switch (direction) {
        case 'UP': newHead.y -= 1; break;
        case 'DOWN': newHead.y += 1; break;
        case 'LEFT': newHead.x -= 1; break;
        case 'RIGHT': newHead.x += 1; break;
      }

      // Keep record of direction to match safely
      lastDirectionRef.current = direction;

      // Handle Map Wall Collisions
      if (
        newHead.x < 0 || 
        newHead.x >= GRID_SIZE || 
        newHead.y < 0 || 
        newHead.y >= GRID_SIZE
      ) {
        if (wrapAround) {
          // Wrapped coordinates
          newHead.x = (newHead.x + GRID_SIZE) % GRID_SIZE;
          newHead.y = (newHead.y + GRID_SIZE) % GRID_SIZE;
        } else {
          // Hard Crash
          handleCrashed();
          return prevSnake;
        }
      }

      // Self Collision Checks
      if (prevSnake.slice(1).some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        handleCrashed();
        return prevSnake;
      }

      const nextSnake = [newHead, ...prevSnake];

      // Food Eaten check
      const didEatNormal = newHead.x === food.x && newHead.y === food.y;
      const didEatSpecial = specialFood && newHead.x === specialFood.x && newHead.y === specialFood.y;

      if (didEatNormal) {
        handleFoodConsumed(false);
      } else if (didEatSpecial) {
        handleFoodConsumed(true);
      } else {
        nextSnake.pop(); // normal displacement
      }

      // Age special food timers
      if (specialFood) {
        setSpecialFoodTimer(t => t - 1);
      }

      return nextSnake;
    });
  }, [direction, food, specialFood, gameState, wrapAround]);

  // Handle Game Over
  const handleCrashed = () => {
    setGameState('GAME_OVER');
    audioService.playGameOverSound();
    onGameOver(score);
    if (gameIntervalRef.current) {
      clearInterval(gameIntervalRef.current);
    }
  };

  // Run the intervals for the physics Tick
  useEffect(() => {
    if (gameState === 'PLAYING') {
      gameIntervalRef.current = window.setInterval(moveSnake, speedMs);
    }
    return () => {
      if (gameIntervalRef.current) {
        clearInterval(gameIntervalRef.current);
      }
    };
  }, [gameState, moveSnake, speedMs]);

  // Handle visual effects drawing loop (particles, grid, scanline)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frameId: number;

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;
      const cellSize = width / GRID_SIZE;

      // Draw background space
      ctx.fillStyle = '#0a0a0f';
      ctx.fillRect(0, 0, width, height);

      // Draw glowing cyber grid
      ctx.strokeStyle = '#151522';
      ctx.lineWidth = 1;
      for (let i = 0; i <= GRID_SIZE; i++) {
        // Vertical lines
        ctx.beginPath();
        ctx.moveTo(i * cellSize, 0);
        ctx.lineTo(i * cellSize, height);
        ctx.stroke();

        // Horizontal lines
        ctx.beginPath();
        ctx.moveTo(0, i * cellSize);
        ctx.lineTo(width, i * cellSize);
        ctx.stroke();
      }

      // Draw pixelated retro-futurator cyber frog-target
      const drawCyberFrog = (gridX: number, gridY: number, baseColor: string, isSpecial = false) => {
        const x = gridX * cellSize;
        const y = gridY * cellSize;
        const pad = cellSize * 0.12;
        const size = cellSize - pad * 2;
        
        ctx.save();
        
        // Pulse styling for special targets to make them look alive
        const pulseRatio = isSpecial ? 1 + 0.15 * Math.sin(Date.now() / 100) : 1;
        const scaleOffset = (size * (pulseRatio - 1)) / 2;
        
        const finalX = x + pad - scaleOffset;
        const finalY = y + pad - scaleOffset;
        const finalSizeX = size + scaleOffset * 2;
        const finalSizeY = size + scaleOffset * 2;

        // Glitch color shift logic representing noise
        let fColor = baseColor;
        if (isSpecial && Math.random() > 0.92) {
          fColor = '#ff007f'; // magenta color shift
        } else if (!isSpecial && Math.random() > 0.98) {
          fColor = '#00f0ff'; // cyan color shift
        }

        // Draw shadow glow around the system frog entity
        ctx.shadowBlur = isSpecial ? 18 : 12;
        ctx.shadowColor = fColor;
        ctx.fillStyle = fColor;

        // Segmented mechanical cyber-frog limbs & chassis
        const rx = finalX;
        const ry = finalY + finalSizeY * 0.18;
        const rw = finalSizeX;
        const rh = finalSizeY * 0.62;
        
        // Main core fuselage
        ctx.beginPath();
        ctx.rect(rx, ry, rw, rh);
        ctx.fill();

        // Bulging Left Eye
        const eyeW = finalSizeX * 0.28;
        const eyeH = finalSizeY * 0.28;
        ctx.beginPath();
        ctx.rect(rx, finalY - finalSizeY * 0.05, eyeW, eyeH);
        ctx.fill();

        // Bulging Right Eye
        ctx.beginPath();
        ctx.rect(rx + rw - eyeW, finalY - finalSizeY * 0.05, eyeW, eyeH);
        ctx.fill();

        // Remove glows for fine details
        ctx.shadowBlur = 0;

        // Glitched binary dark pupils
        ctx.fillStyle = '#0a0a0f';
        const pupilW = eyeW * 0.55;
        const pupilH = eyeH * 0.55;
        ctx.beginPath();
        ctx.rect(rx + (eyeW - pupilW) / 2, finalY - finalSizeY * 0.05 + (eyeH - pupilH) / 2, pupilW, pupilH);
        ctx.rect(rx + rw - eyeW + (eyeW - pupilW) / 2, finalY - finalSizeY * 0.05 + (eyeH - pupilH) / 2, pupilW, pupilH);
        ctx.fill();

        // Radiant retro-future spark pupils
        ctx.fillStyle = isSpecial ? '#ff007f' : '#ffffff';
        const sparkW = pupilW * 0.5;
        const sparkH = pupilH * 0.5;
        ctx.beginPath();
        ctx.rect(rx + (eyeW - pupilW) / 2, finalY - finalSizeY * 0.05 + (eyeH - pupilH) / 2, sparkW, sparkH);
        ctx.rect(rx + rw - eyeW + (eyeW - pupilW) / 2, finalY - finalSizeY * 0.05 + (eyeH - pupilH) / 2, sparkW, sparkH);
        ctx.fill();

        // Side hind leg brackets
        ctx.fillStyle = fColor;
        const rearW = finalSizeX * 0.15;
        const rearH = finalSizeY * 0.35;
        ctx.beginPath();
        ctx.rect(rx - rearW + 1, ry + rh - rearH + 1, rearW, rearH);
        ctx.rect(rx + rw - 1, ry + rh - rearH + 1, rearW, rearH);
        ctx.fill();

        // Webbed stabilizer front pads pointing down
        const clawW = finalSizeX * 0.15;
        const clawH = finalSizeY * 0.18;
        ctx.beginPath();
        ctx.rect(rx + rw * 0.18, ry + rh, clawW, clawH);
        ctx.rect(rx + rw * 0.64, ry + rh, clawW, clawH);
        ctx.fill();

        // Trans-dimensional glitch lines scanning through belly
        if (Math.random() > 0.75) {
          ctx.fillStyle = isSpecial ? '#ffffff' : '#00ffff';
          ctx.beginPath();
          ctx.rect(rx + 2, ry + rh * 0.3, rw - 4, cellSize * 0.08);
          ctx.fill();
        }

        ctx.restore();
      };

      // Draw Special Food pulsing neon cyan cyber-frog (if active)
      if (specialFood) {
        drawCyberFrog(specialFood.x, specialFood.y, '#00f0ff', true);
      }

      // Draw standard glowing Neon cyber-frog Food
      drawCyberFrog(food.x, food.y, activeColor, false);

      // Draw Glowing Snake body
      snake.forEach((segment, i) => {
        const isHead = i === 0;
        
        // Gradient glow color fading down the tail
        const alpha = Math.max(0.3, 1 - i / snake.length);
        ctx.shadowBlur = isHead ? 15 : 8;
        ctx.shadowColor = activeColor;
        
        ctx.fillStyle = isHead ? `${activeColor}ff` : `${activeColor}dd`;
        
        // Draw segment rounded rectangle
        const xCoord = segment.x * cellSize + 2;
        const yCoord = segment.y * cellSize + 2;
        const segmentSize = cellSize - 4;
        
        ctx.beginPath();
        if (isHead) {
          // Custom head styling
          ctx.roundRect(xCoord, yCoord, segmentSize, segmentSize, [7, 7, 7, 7]);
          ctx.fill();

          // Render head eyes
          ctx.fillStyle = '#ffffff';
          ctx.shadowBlur = 0;
          const eyeRadius = cellSize / 10;
          
          if (direction === 'UP' || direction === 'DOWN') {
            ctx.beginPath();
            ctx.arc(xCoord + segmentSize / 4, yCoord + segmentSize / 2, eyeRadius, 0, Math.PI * 2);
            ctx.arc(xCoord + (3 * segmentSize) / 4, yCoord + segmentSize / 2, eyeRadius, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(xCoord + segmentSize / 2, yCoord + segmentSize / 4, eyeRadius, 0, Math.PI * 2);
            ctx.arc(xCoord + segmentSize / 2, yCoord + (3 * segmentSize) / 4, eyeRadius, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          // Rounded tail segments
          ctx.roundRect(xCoord + (i/4), yCoord + (i/4), segmentSize - (i/2), segmentSize - (i/2), [4, 4, 4, 4]);
          ctx.fillStyle = `${activeColor}${Math.floor(alpha * 255).toString(16).padStart(2, '0')}`;
          ctx.fill();
        }
        ctx.shadowBlur = 0;
      });

      // Render & update active particle vectors
      const activeParticles = particlesRef.current;
      for (let i = activeParticles.length - 1; i >= 0; i--) {
        const p = activeParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.96; // drag
        p.vy *= 0.96;
        p.alpha -= 0.024;
        p.life -= 0.024;

        if (p.alpha <= 0 || p.life <= 0) {
          activeParticles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.shadowBlur = 10;
        ctx.shadowColor = p.color;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw Retro scanline aesthetic overlay
      if (retroScanlines) {
        ctx.fillStyle = 'rgba(10, 10, 15, 0.07)';
        for (let y = 0; y < height; y += 4) {
          ctx.fillRect(0, y, width, 1.5);
        }
      }

      frameId = requestAnimationFrame(render);
    };

    frameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frameId);
  }, [snake, food, specialFood, activeColor, direction, retroScanlines]);

  // Handle Dynamic Resize on start
  useEffect(() => {
    const handleResize = () => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;

      const size = Math.min(container.clientWidth, 480);
      canvas.width = size;
      canvas.height = size;
    };

    handleResize();
    const observer = new ResizeObserver(handleResize);
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }
    window.addEventListener('resize', handleResize);
    
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Control direction manually (Mobile D-PAD / clicks)
  const changeDirection = (newDir: Direction) => {
    if (gameState !== 'PLAYING') return;
    const lastDir = lastDirectionRef.current;
    
    if (newDir === 'UP' && lastDir !== 'DOWN') setDirection('UP');
    if (newDir === 'DOWN' && lastDir !== 'UP') setDirection('DOWN');
    if (newDir === 'LEFT' && lastDir !== 'RIGHT') setDirection('LEFT');
    if (newDir === 'RIGHT' && lastDir !== 'LEFT') setDirection('RIGHT');
  };

  return (
    <div className="flex flex-col items-center justify-center w-full">
      
      {/* HUD Bar */}
      <div className="flex items-center justify-between w-full max-w-[480px] mb-4 bg-black border-2 border-[#ff007f] rounded-none px-4 py-3 relative overflow-hidden glitch-static">
        <div className="absolute top-0 left-0 w-full h-[1px] bg-cyan-400 animate-pulse"></div>
        <div className="flex items-center gap-2.5 z-10">
          <Award className="w-5 h-5 text-cyan-400 drop-shadow-[0_0_5px_#00f0ff] animate-pulse" />
          <div className="flex flex-col">
            <span className="text-[10px] text-cyan-400 tracking-widest font-bold uppercase font-mono">RECORD_BANK_HEX</span>
            <span className="text-xl md:text-2xl font-bold font-mono text-cyan-400 drop-shadow-[0_0_8px_rgba(0,240,255,0.6)] animate-hud-glitch inline-block select-none font-display">
              {String(highScore).padStart(6, '0')}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 px-3 py-1 bg-[#101015] rounded-none border border-[#00f0ff] z-10">
          <Flame className="w-4 h-4 text-[#ff007f] drop-shadow-[0_0_4px_#ff007f]" />
          <div className="flex flex-col items-end">
            <span className="text-[9px] text-[#ff007f] tracking-wider font-bold uppercase font-mono">SYNC_INDEX</span>
            <span className="text-lg font-bold font-mono text-[#ff007f] font-display">{score}</span>
          </div>
        </div>
      </div>

      {/* Main Screen/Viewport Area */}
      <div 
        ref={containerRef}
        className="relative w-full max-w-[480px] aspect-square rounded-none bg-black border-4 overflow-hidden shadow-2xl flex items-center justify-center p-1"
        style={{ 
          borderColor: '#00f0ff',
          boxShadow: `0 0 25px rgba(0, 240, 255, 0.35), inset 0 0 20px rgba(255, 0, 127, 0.25)` 
        }}
      >
        <canvas 
          ref={canvasRef} 
          id="neon-snake-canvas"
          className="rounded-none cursor-crosshair max-w-full max-h-full"
        />

        {/* CRT Scanline & static overlay layers */}
        <div className="absolute inset-0 pointer-events-none glitch-static opacity-30 z-20"></div>
        <div className="absolute inset-0 pointer-events-none glitch-noise-layer opacity-[0.06] z-20"></div>

        {/* Screen GLOW layer */}
        <div 
          className="absolute inset-0 pointer-events-none mix-blend-screen opacity-20 transition-colors duration-500 animate-crt-flicker animate-pulse" 
          style={{ boxShadow: `inset 0 0 45px #00f0ff` }} 
        />

        {/* Overlay screens based on state */}
        {gameState === 'IDLE' && (
          <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center text-center p-6 select-none z-30 animate-crt-flicker">
            <div className="p-4 rounded-none bg-black border-2 border-[#ff007f] mb-4 animate-hud-glitch shadow-[0_0_15px_#ff007f]">
              <Play className="w-8 h-8 text-[#00f0ff]" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2 tracking-widest font-mono uppercase bg-[#ff007f]/20 px-3 py-1 border border-[#ff007f] animate-screen-tear font-display">
              MATRIX_SEQUENCE_0xEF1
            </h2>
            <p className="text-xs text-cyan-300 max-w-xs mb-6 font-mono leading-relaxed">
              &gt; NEURAL INTERACTIVE ATTUNEMENT SEQUENCE READY. LOAD SPEED TO MATCH SEQUENCER SYNTH_CLOCK.
            </p>
            <button
              onClick={resetGame}
              id="start-game-btn"
              className="px-6 py-2.5 rounded-none text-black font-black font-mono transition-all hover:bg-cyan-400 active:scale-95 cursor-pointer shadow-lg outline-none border-2 border-white uppercase text-sm tracking-widest"
              style={{ 
                backgroundColor: '#00f0ff',
                boxShadow: `0 0 20px #00f0ff`
              }}
            >
              EXECUTE_RUN()
            </button>
          </div>
        )}

        {gameState === 'PAUSED' && (
          <div className="absolute inset-0 bg-black/95 flex flex-col items-center justify-center p-6 text-center z-30 animate-pulse">
            <h2 className="text-2xl font-bold text-white mb-4 tracking-widest font-mono animate-hud-glitch border-2 border-[#ff007f] px-4 py-2 bg-black font-display">
              SEQUENCE_HALTED_0x02
            </h2>
            <button
              onClick={() => setGameState('PLAYING')}
              className="px-6 py-2 rounded-none bg-[#ff007f] text-white border-2 border-white font-bold font-mono hover:bg-[#ff007f]/80 transition uppercase tracking-widest text-xs"
              style={{ boxShadow: '0 0 15px #ff007f' }}
            >
              RE_LINK_SYS()
            </button>
          </div>
        )}

        {gameState === 'GAME_OVER' && (
          <div className="absolute inset-0 bg-black/95 flex flex-col items-center justify-center p-6 text-center z-30 border-4 border-[#ff007f] animate-crt-flicker">
            <span className="text-xs text-[#ff007f] font-mono tracking-widest font-black uppercase mb-1 bg-[#ff007f]/10 px-2 py-0.5 border border-[#ff007f]/20 animate-screen-tear">
              CORE_DUMP_COMPLETE
            </span>
            <h2 className="text-xl md:text-2xl font-black font-mono text-white mb-4 uppercase tracking-tighter font-display">
              CRITICAL_FAULT_0x0D // OVERRUN
            </h2>
            
            <div className="bg-[#101015] border-2 border-[#ff007f]/40 rounded-none p-4 my-4 max-w-xs w-full relative overflow-hidden">
              <div className="absolute inset-0 glitch-static opacity-10"></div>
              <span className="text-cyan-400 text-xs font-mono uppercase tracking-widest block mb-1">DUMPED_METRICS</span>
              <span className="text-3xl font-black font-mono text-[#ff007f] font-display animate-hud-glitch inline-block" style={{ textShadow: '0 0 10px #ff007f' }}>{score}</span>
            </div>

            <button
              onClick={resetGame}
              className="flex items-center gap-2 px-6 py-3 rounded-none text-black font-black font-mono transition hover:scale-105 active:scale-95 shadow-lg cursor-pointer outline-none border-2 border-white uppercase tracking-widest text-sm"
              style={{ 
                backgroundColor: '#00f0ff',
                boxShadow: `0 0 20px #00f0ff`
              }}
            >
              <RotateCcw className="w-4 h-4 text-black stroke-[3]" />
              REBOOT_SYS()
            </button>
          </div>
        )}
      </div>

      {/* On-Screen Arrow D-Pad controls for both mobile and desktop convenience */}
      <div className="flex flex-col items-center mt-5 w-full max-w-[480px]">
        <div className="flex items-center gap-4 justify-between w-full mb-3 px-1">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setControlMode(prev => prev === 'keyboard' ? 'touch' : 'keyboard')}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-black border border-cyan-400/40 rounded-none text-xs font-mono text-cyan-300 hover:text-white"
            >
              {controlMode === 'keyboard' ? <Keyboard className="w-3.5 h-3.5" /> : <Smartphone className="w-3.5 h-3.5" />}
              <span>{controlMode === 'keyboard' ? 'HEX_INPUT' : 'MANUAL_AXIS'}</span>
            </button>

            <button
              onClick={() => setWrapAround(prev => !prev)}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-none border text-xs font-mono transition ${
                wrapAround 
                  ? 'bg-[#101015] border-[#ff007f] text-[#ff007f] shadow-[0_0_8px_rgba(255,0,127,0.3)]' 
                  : 'bg-black border-zinc-800 text-zinc-500'
              }`}
            >
              <RefreshCw className="w-3 h-3" />
              <span>BOUNDS_WRAP: {wrapAround ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          <button
            onClick={() => setRetroScanlines(prev => !prev)}
            className={`text-xs font-mono px-3 py-1.5 bg-black border rounded-none transition ${
              retroScanlines ? 'text-cyan-400 border-cyan-400 shadow-[0_0_8px_rgba(0,240,255,0.3)]' : 'text-zinc-500 border-zinc-800'
            }`}
          >
            CRT_DIAGNOSTIC: {retroScanlines ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* D-Pad controls styled like a futuristic high-tech console wheel */}
        {controlMode === 'touch' && (
          <div className="flex flex-col items-center justify-center p-4 bg-black border-2 border-cyan-400/40 rounded-none w-full max-w-[280px] glitch-static">
            {/* Top row */}
            <button
              onClick={() => changeDirection('UP')}
              className="w-14 h-12 bg-black hover:bg-cyan-950/20 border-2 border-cyan-400 text-cyan-400 rounded-none flex items-center justify-center transition active:bg-cyan-900 select-none cursor-pointer mb-2 font-mono font-bold"
              style={{ boxShadow: direction === 'UP' ? `0 0 12px #00f0ff` : 'none' }}
              aria-label="Move Up"
            >
              ▲
            </button>
            
            {/* Center Row */}
            <div className="flex justify-between w-full px-2 gap-4">
              <button
                onClick={() => changeDirection('LEFT')}
                className="w-14 h-12 bg-black hover:bg-cyan-950/20 border-2 border-cyan-400 text-cyan-400 rounded-none flex items-center justify-center transition active:bg-cyan-900 select-none cursor-pointer font-mono font-bold"
                style={{ boxShadow: direction === 'LEFT' ? `0 0 12px #00f0ff` : 'none' }}
                aria-label="Move Left"
              >
                ◀
              </button>

              <div className="w-14 h-12 rounded-none border border-transparent flex items-center justify-center text-[10px] text-zinc-600 font-mono">SYS</div>

              <button
                onClick={() => changeDirection('RIGHT')}
                className="w-14 h-12 bg-black hover:bg-cyan-950/20 border-2 border-cyan-400 text-cyan-400 rounded-none flex items-center justify-center transition active:bg-cyan-900 select-none cursor-pointer font-mono font-bold"
                style={{ boxShadow: direction === 'RIGHT' ? `0 0 12px #00f0ff` : 'none' }}
                aria-label="Move Right"
              >
                ▶
              </button>
            </div>

            {/* Bottom Row */}
            <button
              onClick={() => changeDirection('DOWN')}
              className="w-14 h-12 bg-black hover:bg-cyan-950/20 border-2 border-cyan-400 text-cyan-400 rounded-none flex items-center justify-center transition active:bg-cyan-900 select-none cursor-pointer mt-2 font-mono font-bold"
              style={{ boxShadow: direction === 'DOWN' ? `0 0 12px #00f0ff` : 'none' }}
              aria-label="Move Down"
            >
              ▼
            </button>
          </div>
        )}

        {controlMode === 'keyboard' && (
          <div className="text-[11px] font-mono text-[#ff007f] text-center tracking-wider leading-relaxed p-2.5 bg-black border border-[#ff007f]/20 rounded-none w-full uppercase">
            &gt; SYSTEM CORE MODE: USE <strong className="text-white font-sans">W, A, S, D</strong> OR <strong className="text-white font-sans">Arrow Keys</strong> FOR MATRIX PATH-ROUTER DECISION INJECTS. <strong className="text-white font-sans">P</strong> KEY TOGGLES INTERRUPT STACK.
          </div>
        )}
      </div>

    </div>
  );
};
