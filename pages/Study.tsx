import React, { useState, useEffect } from 'react';
import { db } from '../services/db';
import { api } from '../services/api'; // Import API
import { calculateNextReview } from '../services/srs';
import { UserProgress, HanziData, SRSGrade } from '../types';
import HanziWriter from '../components/HanziWriter';
import { Volume2, PenTool, Type, Settings2, Cloud, Eye } from 'lucide-react';

const Study = () => {
  const [queue, setQueue] = useState<UserProgress[]>([]);
  const [currentItem, setCurrentItem] = useState<UserProgress | null>(null);
  const [hanziData, setHanziData] = useState<HanziData | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [loading, setLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'error'>('idle');
  
  // Modes: 'writing' = Draw Character, 'flashcard' = Pinyin/Word Recall
  const [studyMode, setStudyMode] = useState<'writing' | 'flashcard'>('writing');
  // Sub-mode for Writing: 'animate' vs 'practice'
  const [writerMode, setWriterMode] = useState<'animate' | 'practice'>('animate');
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    loadDueReviews();
  }, []);

  const loadDueReviews = async () => {
    setLoading(true);
    let sessionQueue = await db.getDueReviews();
    
    // If we have no reviews or very few, try to fetch new cards from decks
    if (sessionQueue.length < 5) {
      const allProgress = await db.getAllProgress();
      const learnedSet = new Set(allProgress.map(p => p.hanzi));
      const decks = await db.getDecks();
      
      const newCards: string[] = [];
      
      // Iterate decks and find first 5 unknown characters
      for (const deck of decks) {
        if (!deck.cards) continue;
        for (const char of deck.cards) {
          if (!learnedSet.has(char) && !newCards.includes(char)) {
            // Verify we actually have the data for this char
            const hasData = await db.getHanzi(char);
            if (hasData) {
               newCards.push(char);
            }
            if (newCards.length >= 5) break;
          }
        }
        if (newCards.length >= 5) break;
      }

      // Convert new cards to UserProgress objects
      const newCardObjects: UserProgress[] = newCards.map(char => ({
        hanzi: char,
        ease: 2.5,
        interval: 0,
        repetitions: 0,
        dueDate: Date.now(),
        state: 'new',
        lastReview: 0,
        lapses: 0
      }));

      sessionQueue = [...sessionQueue, ...newCardObjects];
    }
    
    setQueue(sessionQueue);
    if (sessionQueue.length > 0) {
      loadCard(sessionQueue[0]);
    }
    setLoading(false);
  };

  const loadCard = async (progress: UserProgress) => {
    const data = await db.getHanzi(progress.hanzi);
    if (data) {
      setCurrentItem(progress);
      setHanziData(data);
      setIsFlipped(false);
      setWriterMode('animate'); // Reset to animate for new card
    }
  };

  const handleGrade = async (grade: SRSGrade) => {
    if (!currentItem || !hanziData) return;

    const updatedProgress = calculateNextReview(currentItem.hanzi, grade, currentItem);
    
    // 1. Save Locally
    await db.saveProgress(updatedProgress);

    // 2. Sync to Cloud (Fire and Forget)
    setSyncStatus('syncing');
    api.syncProgress([updatedProgress]).then(() => {
        setSyncStatus('idle');
    }).catch((err) => {
        console.error("Sync failed", err);
        setSyncStatus('error');
    });

    // 3. Remove from queue and load next
    const newQueue = queue.slice(1);
    setQueue(newQueue);
    
    if (newQueue.length > 0) {
      loadCard(newQueue[0]);
    } else {
      setCurrentItem(null);
    }
  };

  const playAudio = () => {
    if (!hanziData) return;
    
    // 1. Try Google TTS
    const audio = new Audio(`https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=zh-CN&q=${encodeURIComponent(hanziData.char)}`);
    const playPromise = audio.play();
    
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        // 2. Fallback to Browser Native TTS
        if ('speechSynthesis' in window) {
           const utterance = new SpeechSynthesisUtterance(hanziData.char);
           utterance.lang = 'zh-CN';
           utterance.rate = 0.8; 
           if (window.speechSynthesis.paused) window.speechSynthesis.resume();
           const voices = window.speechSynthesis.getVoices();
           const zhVoice = voices.find(v => v.lang.includes('zh') || v.lang.includes('CN'));
           if (zhVoice) utterance.voice = zhVoice;
           window.speechSynthesis.speak(utterance);
        }
      });
    }
  };

  if (loading) return <div className="p-8 text-center text-muted">Loading...</div>;

  if (!currentItem || !hanziData) {
    return (
      <div className="flex flex-col items-center justify-center h-[80vh] px-4 text-center">
        <div className="text-6xl mb-6">🎉</div>
        <h2 className="text-2xl font-bold text-white mb-2">All caught up!</h2>
        <p className="text-muted mb-8">You have no reviews due right now.</p>
        <button 
          onClick={loadDueReviews}
          className="px-6 py-3 bg-surface border border-gray-700 rounded-xl active:bg-gray-800 transition"
        >
          Check for New Cards
        </button>
      </div>
    );
  }

  return (
    // Massive bottom padding to accommodate nav bar + spacing
    <div className="flex flex-col h-full min-h-screen max-w-md mx-auto p-4 pb-48 relative">
      
      {/* Top Bar / Settings Toggle */}
      <div className="absolute top-4 right-4 z-20 flex items-center space-x-2">
        {syncStatus === 'syncing' && <Cloud size={16} className="text-blue-400 animate-pulse" />}
        {syncStatus === 'error' && <Cloud size={16} className="text-red-400" />}
        
        <button 
          onClick={() => setShowSettings(!showSettings)}
          className="p-2 bg-surface rounded-full text-muted hover:text-white transition"
        >
          <Settings2 size={20} />
        </button>
      </div>

      {showSettings && (
        <div className="absolute top-16 right-4 z-20 bg-surface border border-gray-700 rounded-xl p-4 shadow-xl w-64 animate-in slide-in-from-top-2">
            <h3 className="text-sm font-bold text-gray-300 uppercase mb-3">Study Mode</h3>
            <div className="space-y-2">
                <button 
                  onClick={() => { setStudyMode('writing'); setShowSettings(false); }}
                  className={`w-full flex items-center p-2 rounded-lg text-sm transition ${studyMode === 'writing' ? 'bg-primary text-white' : 'hover:bg-gray-800'}`}
                >
                    <PenTool size={16} className="mr-3" />
                    <span>Character Writing</span>
                </button>
                <button 
                  onClick={() => { setStudyMode('flashcard'); setShowSettings(false); }}
                  className={`w-full flex items-center p-2 rounded-lg text-sm transition ${studyMode === 'flashcard' ? 'bg-primary text-white' : 'hover:bg-gray-800'}`}
                >
                    <Type size={16} className="mr-3" />
                    <span>Pinyin & Words</span>
                </button>
            </div>
        </div>
      )}

      {/* Progress Bar */}
      <div className="w-full h-1 bg-surface rounded-full mb-6 mt-12">
        <div 
          className="h-full bg-primary rounded-full transition-all duration-300"
          style={{ width: `${Math.min(100, (1 - queue.length / (queue.length + 1)) * 100)}%` }}
        />
      </div>

      {/* Card Area */}
      <div className="flex-1 flex flex-col items-center w-full">
        
        {/* Front Side (Question) */}
        {!isFlipped ? (
           <div className="flex flex-col items-center justify-center h-full w-full space-y-8 animate-in fade-in">
             <div className="text-center w-full">
                <span className="text-xs text-primary font-bold uppercase tracking-widest mb-4 block">
                    {currentItem.state === 'new' ? 'New Word' : 'Review'}
                </span>
                
                <h1 className="text-3xl font-bold text-white px-4 leading-relaxed">
                    {hanziData.meaning.split(';')[0]}
                </h1>
                
                {hanziData.meaning.includes(';') && (
                  <p className="text-muted text-lg mt-4 px-4 max-w-sm mx-auto">
                    {hanziData.meaning.split(';').slice(1).join('; ')}
                  </p>
                )}
             </div>

             {studyMode === 'flashcard' && (
                 <p className="text-sm text-gray-500 italic mt-8">Think of the Pinyin & Word...</p>
             )}
             
             {/* Hint Button */}
             <button 
               onClick={() => setIsFlipped(true)}
               className="mt-12 px-12 py-5 bg-surface border border-primary/50 text-primary font-bold text-lg rounded-full shadow-lg hover:bg-primary hover:text-white active:scale-95 transition"
             >
               Show Answer
             </button>
           </div>
        ) : (
          /* Back Side (Answer) */
          <div className="w-full flex flex-col items-center space-y-6 animate-in slide-in-from-bottom-4 duration-300 pb-8">
            
            {/* Header: Pinyin & Audio */}
            <div className="flex flex-col items-center mb-2">
               <div className="text-3xl text-primary font-bold mb-4">{hanziData.pinyin}</div>
               <div className="flex items-center space-x-4">
                  <button onClick={playAudio} className="p-4 bg-surface rounded-full text-white hover:bg-gray-800 active:scale-95 transition">
                    <Volume2 size={28} />
                  </button>
               </div>
            </div>

            {/* Content Body based on Mode */}
            {studyMode === 'writing' ? (
                <>
                    <h1 className="text-2xl font-hanzi text-gray-500 mb-2">Write: {hanziData.char}</h1>
                    
                    {/* Mode Switcher for Writer */}
                    <div className="flex p-1 bg-surface border border-gray-800 rounded-lg">
                    <button
                        onClick={() => setWriterMode('animate')}
                        className={`flex items-center px-4 py-1.5 rounded-md text-sm font-medium transition ${
                        writerMode === 'animate' ? 'bg-primary text-white' : 'text-muted hover:text-white'
                        }`}
                    >
                        <Eye size={14} className="mr-2" />
                        Watch
                    </button>
                    <button
                        onClick={() => setWriterMode('practice')}
                        className={`flex items-center px-4 py-1.5 rounded-md text-sm font-medium transition ${
                        writerMode === 'practice' ? 'bg-primary text-white' : 'text-muted hover:text-white'
                        }`}
                    >
                        <PenTool size={14} className="mr-2" />
                        Write
                    </button>
                    </div>

                    <HanziWriter data={hanziData} mode={writerMode} />
                </>
            ) : (
                /* Flashcard Mode Content */
                <div className="flex flex-col items-center justify-center py-8 px-8 bg-surface rounded-2xl border border-gray-800 w-full max-w-xs">
                    <div className="text-8xl font-hanzi text-white mb-2">{hanziData.char}</div>
                    <div className="text-sm text-gray-500 mt-4 text-center">
                        Stroke Count: {hanziData.strokeCount}
                    </div>
                </div>
            )}

            {/* SRS Controls - Increased Margin Top */}
            <div className="w-full grid grid-cols-4 gap-2 mt-8">
              <button 
                onClick={() => handleGrade(SRSGrade.AGAIN)}
                className="flex flex-col items-center p-3 rounded-lg bg-surface border border-red-900/50 text-red-400 active:bg-red-900/20 active:scale-95 transition"
              >
                <span className="text-sm font-bold mb-1">Again</span>
                <span className="text-[10px] opacity-60">1m</span>
              </button>
              <button 
                onClick={() => handleGrade(SRSGrade.HARD)}
                className="flex flex-col items-center p-3 rounded-lg bg-surface border border-yellow-900/50 text-yellow-400 active:bg-yellow-900/20 active:scale-95 transition"
              >
                <span className="text-sm font-bold mb-1">Hard</span>
                <span className="text-[10px] opacity-60">6h</span>
              </button>
              <button 
                onClick={() => handleGrade(SRSGrade.GOOD)}
                className="flex flex-col items-center p-3 rounded-lg bg-surface border border-green-900/50 text-green-400 active:bg-green-900/20 active:scale-95 transition"
              >
                <span className="text-sm font-bold mb-1">Good</span>
                <span className="text-[10px] opacity-60">1d</span>
              </button>
              <button 
                onClick={() => handleGrade(SRSGrade.EASY)}
                className="flex flex-col items-center p-3 rounded-lg bg-surface border border-blue-900/50 text-blue-400 active:bg-blue-900/20 active:scale-95 transition"
              >
                <span className="text-sm font-bold mb-1">Easy</span>
                <span className="text-[10px] opacity-60">4d</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Study;