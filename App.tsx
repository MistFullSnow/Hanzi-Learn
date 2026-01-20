import React, { useEffect, useState } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navigation from './components/Navigation';
import Study from './pages/Study';
import Dictionary from './pages/Dictionary';
import DeckList from './pages/DeckList';
import Stats from './pages/Stats';
import Quiz from './pages/Quiz'; // Import Quiz
import { db } from './services/db';

const App: React.FC = () => {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Initialize DB and load demo data
    const init = async () => {
      try {
        await db.init();
        setReady(true);
      } catch (e) {
        console.error("DB Init failed", e);
      }
    };
    init();
  }, []);

  if (!ready) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div className="animate-pulse text-primary font-bold">Hanzi Trainer...</div>
      </div>
    );
  }

  return (
    <HashRouter>
      <div className="min-h-screen bg-bg text-text font-sans antialiased pb-safe">
        <main className="h-full">
          <Routes>
            <Route path="/" element={<Study />} />
            <Route path="/dictionary" element={<Dictionary />} />
            <Route path="/decks" element={<DeckList />} />
            <Route path="/quiz/:deckId" element={<Quiz />} />
            <Route path="/stats" element={<Stats />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Navigation />
      </div>
    </HashRouter>
  );
};

export default App;