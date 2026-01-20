import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Play, RotateCcw, Edit3 } from 'lucide-react';
import { HanziData } from '../types';

interface Props {
  data: HanziData;
  mode: 'animate' | 'practice';
}

const HanziWriter: React.FC<Props> = ({ data, mode }) => {
  const [currentStroke, setCurrentStroke] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showOutline, setShowOutline] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [drawing, setDrawing] = useState(false);
  
  const strokes = data.strokes || [];

  // Animation loop
  useEffect(() => {
    let animationFrame: number;
    let timeout: ReturnType<typeof setTimeout>;

    if (isPlaying && mode === 'animate') {
      const animate = () => {
        if (currentStroke < strokes.length) {
          timeout = setTimeout(() => {
            setCurrentStroke(prev => prev + 1);
          }, 800); // Duration per stroke
        } else {
          setIsPlaying(false);
          timeout = setTimeout(() => setCurrentStroke(0), 1000);
        }
      };
      animate();
    }
    
    return () => {
      cancelAnimationFrame(animationFrame);
      clearTimeout(timeout);
    };
  }, [isPlaying, currentStroke, strokes.length, mode]);

  // Canvas drawing logic
  const startDrawing = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault(); // Prevent scrolling
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setDrawing(true);
    const { x, y } = getCoordinates(e, canvas);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#7c6cff'; // Primary color
  }, []);

  const draw = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault(); // Prevent scrolling
    if (!drawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const { x, y } = getCoordinates(e, canvas);
    ctx.lineTo(x, y);
    ctx.stroke();
  }, [drawing]);

  const stopDrawing = useCallback((e?: React.MouseEvent | React.TouchEvent) => {
    if (e) e.preventDefault();
    setDrawing(false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.closePath();
  }, []);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  };

  const getCoordinates = (e: React.MouseEvent | React.TouchEvent, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    
    // Calculate scale ratio between the CSS size and the internal canvas attribute size
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    let clientX, clientY;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }
    
    // Apply scaling
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  };

  return (
    <div className="flex flex-col items-center space-y-4">
      <div className="relative w-64 h-64 bg-surface rounded-xl overflow-hidden shadow-lg border border-gray-800 touch-none">
        {/* Background Grid */}
        <div className="absolute inset-0 pointer-events-none opacity-20">
          <svg width="100%" height="100%">
            <line x1="0" y1="0" x2="100%" y2="100%" stroke="gray" strokeDasharray="4" />
            <line x1="100%" y1="0" x2="0" y2="100%" stroke="gray" strokeDasharray="4" />
            <line x1="50%" y1="0" x2="50%" y2="100%" stroke="gray" />
            <line x1="0" y1="50%" x2="100%" y2="50%" stroke="gray" />
          </svg>
        </div>

        {/* SVG Layer */}
        <svg 
          viewBox="0 0 1024 1024" 
          className="absolute inset-0 w-full h-full transform scale-y-[-1]"
        >
          <g transform="scale(1, -1) translate(0, -900)">
            {strokes.map((d, index) => (
              <path
                key={index}
                d={d}
                fill={mode === 'animate' 
                  ? (index < currentStroke ? '#e5e7eb' : '#374151') 
                  : (showOutline ? '#374151' : 'transparent')
                }
                className={`transition-colors duration-300 ${index === currentStroke && isPlaying ? 'animate-pulse' : ''}`}
              />
            ))}
          </g>
        </svg>

        {/* Canvas Layer for Practice */}
        {mode === 'practice' && (
          <canvas
            ref={canvasRef}
            width={512} // Double resolution for sharper lines on retina
            height={512}
            className="absolute inset-0 w-full h-full touch-none"
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
          />
        )}
      </div>

      {/* Controls */}
      <div className="flex space-x-4">
        {mode === 'animate' ? (
          <>
            <button 
              onClick={() => { setIsPlaying(!isPlaying); if(!isPlaying) setCurrentStroke(0); }}
              className="flex items-center space-x-2 px-4 py-2 bg-primary rounded-lg text-white active:scale-95 transition"
            >
              <Play size={18} />
              <span>{isPlaying ? 'Stop' : 'Animate'}</span>
            </button>
          </>
        ) : (
          <>
             <button 
              onClick={() => setShowOutline(!showOutline)}
              className="flex items-center space-x-2 px-4 py-2 bg-surface rounded-lg text-muted active:scale-95 transition"
            >
              <Edit3 size={18} />
              <span>{showOutline ? 'Hide Guide' : 'Show Guide'}</span>
            </button>
            <button 
              onClick={clearCanvas}
              className="flex items-center space-x-2 px-4 py-2 bg-surface rounded-lg text-muted active:scale-95 transition"
            >
              <RotateCcw size={18} />
              <span>Clear</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default HanziWriter;