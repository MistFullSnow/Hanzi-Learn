import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../services/db';
import { api } from '../services/api';
import { Deck, HanziData } from '../types';
import { Layers, RefreshCw, AlertCircle, BrainCircuit } from 'lucide-react';

const DeckList = () => {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string>("");
  const navigate = useNavigate();

  useEffect(() => {
    loadLocalDecks();
    autoSync();
  }, []);

  const loadLocalDecks = () => {
    db.getDecks().then(d => {
        // Sort decks by ID naturally
        setDecks(d.sort((a,b) => a.id.localeCompare(b.id, undefined, {numeric: true})));
    });
  };

  const autoSync = async () => {
    setLoading(true);
    setSyncStatus("Checking for updates...");
    
    try {
      // 1. Fetch Decks
      const res = await api.getDecks();
      
      if (res.error) {
        console.error("Sync error:", res.error);
        setSyncStatus("Offline mode or sync failed.");
      } else if (Array.isArray(res) && res.length > 0) {
        
        // Process remote decks
        const remoteDecks = res.map((d: any) => ({
          ...d,
          isSystem: d.isSystem === 'TRUE' || d.isSystem === true,
          cards: typeof d.cards === 'string' ? d.cards.split(',').map((c: string) => c.trim()) : (d.cards || [])
        }));

        let newDeckCount = 0;
        for (const d of remoteDecks) {
          if (d.id && d.name) {
            await db.saveDeck(d);
            newDeckCount++;
          }
        }

        // 2. Fetch Characters
        setSyncStatus("Updating characters...");
        const charRes = await api.getCharacters();
        if (!charRes.error && Array.isArray(charRes)) {
             const chars: HanziData[] = charRes.map((c: any) => {
                 let strokes: string[] = [];
                 try {
                     const raw = typeof c.strokes === 'string' ? JSON.parse(c.strokes) : c.strokes;
                     strokes = Array.isArray(raw) ? raw : [];
                 } catch (e) {
                     strokes = [];
                 }
                 return {
                    char: c.char,
                    pinyin: c.pinyin,
                    meaning: c.meaning,
                    radical: c.radical || c.char,
                    strokeCount: strokes.length,
                    level: Number(c.level) || 1,
                    strokes: strokes
                 }
             });
             
             if (chars.length > 0) {
                 await db.saveHanziBatch(chars);
             }
        }
        
        loadLocalDecks();
        setSyncStatus(""); // Clear status on success
      } else {
        setSyncStatus(""); 
      }
    } catch (e) {
      console.error(e);
      setSyncStatus("Sync failed. Using local data.");
    }
    setLoading(false);
  };

  return (
    <div className="p-4 pb-32 max-w-md mx-auto">
      <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Decks</h1>
          {syncStatus && (
              <div className="flex items-center text-xs text-primary animate-pulse">
                  <RefreshCw size={12} className="mr-1 animate-spin" />
                  {syncStatus}
              </div>
          )}
      </div>
      
      <div className="grid gap-4">
        {decks.map(deck => (
          <div key={deck.id} className="bg-surface p-5 rounded-xl border border-gray-800 animate-in fade-in">
            <div className="flex justify-between items-start mb-2">
              <div className="p-2 bg-primary/10 rounded-lg text-primary">
                <Layers size={20} />
              </div>
              {deck.isSystem && (
                <span className="px-2 py-1 bg-gray-800 text-xs rounded text-muted">Level {deck.name.replace(/\D/g,'')}</span>
              )}
            </div>
            <h3 className="text-lg font-bold text-white mb-1">{deck.name}</h3>
            <p className="text-sm text-muted mb-4 line-clamp-2">{deck.description}</p>
            
            <div className="grid grid-cols-2 gap-3 mt-4">
                <button 
                  onClick={() => navigate('/')}
                  className="py-2 bg-gray-800 rounded-lg text-sm text-white font-medium hover:bg-gray-700 transition"
                >
                  Study
                </button>
                <button 
                  onClick={() => navigate(`/quiz/${deck.id}`)}
                  className="py-2 bg-primary/20 text-primary border border-primary/50 rounded-lg text-sm font-medium hover:bg-primary/30 transition flex items-center justify-center"
                >
                  <BrainCircuit size={16} className="mr-2" />
                  Quiz
                </button>
            </div>
          </div>
        ))}

        {!loading && decks.length === 0 && (
           <div className="flex flex-col items-center justify-center py-12 text-center text-muted">
             <AlertCircle size={48} className="mb-4 opacity-50" />
             <p>No decks found locally.</p>
             <p className="text-sm mt-2">Connecting to cloud...</p>
           </div>
        )}
      </div>
    </div>
  );
};

export default DeckList;