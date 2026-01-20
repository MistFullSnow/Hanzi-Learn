import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { db } from '../services/db';
import { UserProgress, HanziData } from '../types';
import HanziWriter from '../components/HanziWriter';
import { Volume2, Check, X, AlertCircle, PenTool, Type } from 'lucide-react';

const Quiz = () => {
  const { deckId } = useParams();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [questions, setQuestions] = useState<HanziData[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [score, setScore] = useState({ correct: 0, wrong: 0 });
  const [isFinished, setIsFinished] = useState(false);
  
  // Modes: 'writing' or 'vocab'
  const [mode, setMode] = useState<'writing' | 'vocab' | null>(null);

  useEffect(() => {
    if (mode) {
      loadQuizData();
    }
  }, [deckId, mode]);

  const loadQuizData = async () => {
    setLoading(true);
    const decks = await db.getDecks();
    const deck = decks.find(d => d.id === deckId);
    
    if (!deck) {
        setLoading(false);
        return;
    }

    // Filter cards that are "Learned" (Green/Blue status)
    const learnedProgress = await db.getLearnedItemsForDeck(deck.cards);
    
    if (learnedProgress.length === 0) {
        setQuestions([]);
    } else {
        // Fetch HanziData for these learned cards
        const quizQuestions: HanziData[] = [];
        // Shuffle and take max 10 for a session
        const shuffled = learnedProgress.sort(() => 0.5 - Math.random()).slice(0, 10);
        
        for (const p of shuffled) {
            const data = await db.getHanzi(p.hanzi);
            if (data) quizQuestions.push(data);
        }
        setQuestions(quizQuestions);
    }
    setLoading(false);
  };

  const handleResult = async (correct: boolean) => {
    const currentQ = questions[currentIndex];
    
    if (correct) {
        setScore(prev => ({ ...prev, correct: prev.correct + 1 }));
    } else {
        setScore(prev => ({ ...prev, wrong: prev.wrong + 1 }));
        
        // PENALTY: Demote card
        const progress = await db.getProgress(currentQ.char);
        if (progress) {
            const penalized = {
                ...progress,
                interval: 0, // Reset interval
                ease: Math.max(1.3, progress.ease - 0.2), // Reduce ease slightly
                dueDate: Date.now(), // Make due immediately
                state: 'relearning' as const,
                lapses: progress.lapses + 1
            };
            await db.saveProgress(penalized);
        }
    }

    if (currentIndex < questions.length - 1) {
        setCurrentIndex(prev => prev + 1);
        setShowAnswer(false);
    } else {
        setIsFinished(true);
    }
  };

  if (!mode) {
      return (
          <div className="p-6 max-w-md mx-auto min-h-screen flex flex-col justify-center text-center">
              <h1 className="text-3xl font-bold mb-8">Select Quiz Mode</h1>
              <div className="space-y-4">
                  <button onClick={() => setMode('writing')} className="w-full p-6 bg-surface border border-gray-700 rounded-xl hover:bg-gray-800 transition flex flex-col items-center">
                      <PenTool size={32} className="text-primary mb-2" />
                      <span className="font-bold">Writing Quiz</span>
                      <span className="text-sm text-muted">Draw the character from memory</span>
                  </button>
                  <button onClick={() => setMode('vocab')} className="w-full p-6 bg-surface border border-gray-700 rounded-xl hover:bg-gray-800 transition flex flex-col items-center">
                      <Type size={32} className="text-primary mb-2" />
                      <span className="font-bold">Vocabulary Quiz</span>
                      <span className="text-sm text-muted">Recall Pinyin and Meaning</span>
                  </button>
              </div>
              <button onClick={() => navigate('/decks')} className="mt-8 text-muted">Cancel</button>
          </div>
      )
  }

  if (loading) return <div className="p-8 text-center text-muted">Preparing Quiz...</div>;

  if (questions.length === 0) {
    return (
      <div className="p-6 max-w-md mx-auto min-h-screen flex flex-col items-center justify-center text-center">
        <AlertCircle size={48} className="text-yellow-500 mb-4" />
        <h2 className="text-xl font-bold mb-2">Not enough learned cards!</h2>
        <p className="text-muted mb-8">
            You need to mark cards as "Good" or "Easy" in Study mode before you can quiz them.
            Red/Orange cards are considered "Learning" and won't appear here.
        </p>
        <button 
          onClick={() => navigate('/')} 
          className="px-6 py-3 bg-primary text-white rounded-xl"
        >
            Go Study
        </button>
      </div>
    );
  }

  if (isFinished) {
      return (
          <div className="p-6 max-w-md mx-auto min-h-screen flex flex-col items-center justify-center text-center">
            <h2 className="text-3xl font-bold mb-2">Quiz Complete!</h2>
            <div className="text-6xl font-bold text-primary mb-8">
                {Math.round((score.correct / questions.length) * 100)}%
            </div>
            <div className="flex space-x-8 mb-8">
                <div className="text-center">
                    <div className="text-green-400 font-bold text-xl">{score.correct}</div>
                    <div className="text-xs text-muted">Correct</div>
                </div>
                <div className="text-center">
                    <div className="text-red-400 font-bold text-xl">{score.wrong}</div>
                    <div className="text-xs text-muted">Needs Work</div>
                </div>
            </div>
            {score.wrong > 0 && (
                <p className="text-sm text-yellow-500 mb-8">
                    Wrong answers have been marked as "Relearning" and will appear in your study queue.
                </p>
            )}
            <button onClick={() => navigate('/decks')} className="px-6 py-3 bg-gray-800 rounded-xl w-full">Back to Decks</button>
          </div>
      );
  }

  const currentQ = questions[currentIndex];

  return (
    <div className="flex flex-col h-screen max-w-md mx-auto p-4 pb-24">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div className="text-sm text-muted">Question {currentIndex + 1}/{questions.length}</div>
        <div className="px-3 py-1 bg-gray-800 rounded-full text-xs font-bold text-primary uppercase">
            {mode === 'writing' ? 'Writing' : 'Vocab'}
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center">
         
         {/* Question Area */}
         <div className="mb-8 text-center">
             {mode === 'writing' ? (
                 <>
                    <h2 className="text-3xl font-bold text-white mb-2">{currentQ.pinyin}</h2>
                    <p className="text-muted">{currentQ.meaning.split(';')[0]}</p>
                 </>
             ) : (
                <div className="py-12">
                   <h2 className="text-8xl font-hanzi text-white">{currentQ.char}</h2>
                </div>
             )}
         </div>

         {/* Answer Area */}
         {!showAnswer ? (
             <div className="flex-1 w-full flex flex-col items-center">
                 {mode === 'writing' && (
                     <div className="w-64 h-64 bg-surface rounded-xl border border-dashed border-gray-700 flex items-center justify-center text-muted mb-8">
                         <span className="text-sm">Draw here (Mental Check)</span>
                     </div>
                 )}
                 {mode === 'vocab' && (
                     <div className="text-muted italic mb-12">What is the Pinyin & Meaning?</div>
                 )}

                 <button 
                    onClick={() => setShowAnswer(true)}
                    className="w-full py-4 bg-primary text-white rounded-xl font-bold mt-auto"
                 >
                     Reveal Answer
                 </button>
             </div>
         ) : (
             <div className="flex-1 w-full flex flex-col items-center animate-in fade-in">
                 <div className="bg-surface p-6 rounded-2xl border border-gray-800 w-full mb-8 flex flex-col items-center">
                     <div className="text-4xl font-hanzi text-white mb-2">{currentQ.char}</div>
                     <div className="text-primary font-bold text-xl mb-2">{currentQ.pinyin}</div>
                     <div className="text-gray-400 text-center">{currentQ.meaning}</div>
                     
                     {mode === 'writing' && (
                         <div className="mt-4 scale-75">
                             <HanziWriter data={currentQ} mode="animate" />
                         </div>
                     )}
                 </div>

                 <div className="grid grid-cols-2 gap-4 w-full mt-auto">
                     <button 
                        onClick={() => handleResult(false)}
                        className="p-4 bg-red-900/30 border border-red-900/50 text-red-400 rounded-xl flex flex-col items-center justify-center hover:bg-red-900/50"
                     >
                         <X size={24} className="mb-2" />
                         <span>I was wrong</span>
                     </button>
                     <button 
                        onClick={() => handleResult(true)}
                        className="p-4 bg-green-900/30 border border-green-900/50 text-green-400 rounded-xl flex flex-col items-center justify-center hover:bg-green-900/50"
                     >
                         <Check size={24} className="mb-2" />
                         <span>Correct</span>
                     </button>
                 </div>
             </div>
         )}
      </div>
    </div>
  );
};

export default Quiz;