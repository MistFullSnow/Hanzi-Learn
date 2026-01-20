import React, { useState, useEffect } from 'react';
import { db } from '../services/db';
import { HanziData, UserProgress } from '../types';
import { Search, PenTool, Volume2 } from 'lucide-react';
import HanziWriter from '../components/HanziWriter';

const Dictionary = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<HanziData[]>([]);
  const [selectedChar, setSelectedChar] = useState<HanziData | null>(null);
  const [mode, setMode] = useState<'info' | 'practice'>('info');

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query) return;

    try {
      const char = await db.getHanzi(query);
      if (char) {
        setResults([char]);
      } else {
        setResults([]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const startPractice = (char: HanziData) => {
    setSelectedChar(char);
    setMode('practice');
  };

  const addToDeck = async (char: HanziData) => {
    const progress: UserProgress = {
      hanzi: char.char,
      ease: 2.5,
      interval: 0,
      repetitions: 0,
      dueDate: Date.now(),
      state: 'new',
      lastReview: 0,
      lapses: 0
    };
    await db.saveProgress(progress);
    alert(`Added ${char.char} to study queue`);
  };

  const playAudio = (text: string) => {
      // 1. Try Google TTS (Higher Quality)
      const audio = new Audio(`https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=zh-CN&q=${encodeURIComponent(text)}`);
      
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          // 2. Fallback to Native
          if ('speechSynthesis' in window) {
             const utterance = new SpeechSynthesisUtterance(text);
             utterance.lang = 'zh-CN';
             const voices = window.speechSynthesis.getVoices();
             const zhVoice = voices.find(v => v.lang.includes('zh') || v.lang.includes('CN'));
             if (zhVoice) utterance.voice = zhVoice;
             window.speechSynthesis.speak(utterance);
          }
        });
      }
  };

  return (
    <div className="p-4 pb-24 max-w-md mx-auto">
      <h1 className="text-2xl font-bold mb-6">Dictionary</h1>
      
      {/* Search Bar */}
      <form onSubmit={handleSearch} className="relative mb-8">
        <input 
          type="text" 
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search Hanzi..." 
          className="w-full bg-surface border border-gray-700 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-primary"
        />
        <Search className="absolute left-4 top-3.5 text-muted" size={20} />
      </form>

      {/* Detail View Modal-ish */}
      {selectedChar ? (
        <div className="bg-surface rounded-2xl p-6 border border-gray-800 animate-in fade-in">
          <button onClick={() => setSelectedChar(null)} className="text-sm text-muted mb-4">← Back to results</button>
          
          <div className="flex justify-between items-start mb-6">
            <div>
              <h2 className="text-5xl font-hanzi text-white mb-2">{selectedChar.char}</h2>
              <div className="flex items-center space-x-2">
                <p className="text-primary text-xl font-medium">{selectedChar.pinyin}</p>
                <button onClick={() => playAudio(selectedChar.char)} className="p-1 text-muted hover:text-white transition">
                  <Volume2 size={20} />
                </button>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs text-muted block">HSK {selectedChar.level}</span>
              <span className="text-xs text-muted block">{selectedChar.strokeCount} Strokes</span>
            </div>
          </div>
          
          <p className="text-gray-300 mb-6">{selectedChar.meaning}</p>

          <div className="mb-6">
            <div className="flex space-x-2 mb-4">
                <button 
                  onClick={() => setMode('info')} 
                  className={`px-3 py-1 text-sm rounded-full ${mode === 'info' ? 'bg-primary text-white' : 'text-muted'}`}
                >
                  Animation
                </button>
                <button 
                  onClick={() => setMode('practice')} 
                  className={`px-3 py-1 text-sm rounded-full ${mode === 'practice' ? 'bg-primary text-white' : 'text-muted'}`}
                >
                  Practice
                </button>
            </div>
            
            <HanziWriter 
                data={selectedChar} 
                mode={mode === 'info' ? 'animate' : 'practice'} 
            />
          </div>

          <button 
            onClick={() => addToDeck(selectedChar)}
            className="w-full py-3 bg-surface border border-primary text-primary rounded-xl font-medium active:bg-primary active:text-white transition"
          >
            Add to Study Deck
          </button>
        </div>
      ) : (
        /* Results List */
        <div className="space-y-4">
           {results.length > 0 ? results.map(r => (
             <div key={r.char} onClick={() => setSelectedChar(r)} className="flex items-center p-4 bg-surface rounded-xl border border-gray-800 active:bg-gray-800 transition">
               <div className="w-12 h-12 flex items-center justify-center bg-bg rounded-lg text-2xl font-hanzi text-white mr-4">
                 {r.char}
               </div>
               <div>
                 <div className="text-primary font-medium">{r.pinyin}</div>
                 <div className="text-sm text-muted truncate w-48">{r.meaning}</div>
               </div>
               <div className="ml-auto">
                 <ArrowRight size={16} className="text-gray-600" />
               </div>
             </div>
           )) : (
             <div className="text-center text-muted mt-12">
               <p>Try searching for "一", "二", "人", or "大"</p>
               <p className="text-xs mt-2 opacity-50">(Demo Data)</p>
             </div>
           )}
        </div>
      )}
    </div>
  );
};

// Helper Icon
const ArrowRight = ({ size, className }: { size: number, className?: string }) => (
  <svg 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <polyline points="9 18 15 12 9 6"></polyline>
  </svg>
);

export default Dictionary;