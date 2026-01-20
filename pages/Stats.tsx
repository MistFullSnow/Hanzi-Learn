import React from 'react';

const Stats = () => {
  return (
    <div className="p-4 pb-24 max-w-md mx-auto">
      <h1 className="text-2xl font-bold mb-6">Statistics</h1>
      
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-surface p-4 rounded-xl border border-gray-800">
          <div className="text-3xl font-bold text-primary mb-1">0</div>
          <div className="text-xs text-muted uppercase">Streak</div>
        </div>
        <div className="bg-surface p-4 rounded-xl border border-gray-800">
          <div className="text-3xl font-bold text-success mb-1">4</div>
          <div className="text-xs text-muted uppercase">Learned</div>
        </div>
      </div>

      <div className="bg-surface p-6 rounded-xl border border-gray-800 mb-6">
        <h3 className="font-bold text-white mb-4">Retention Rate</h3>
        <div className="h-32 flex items-center justify-center text-muted text-sm">
          Chart data will appear after first review.
        </div>
      </div>

      <div className="text-xs text-center text-gray-600 mt-8">
        <p>Data provided by Make Me a Hanzi & CC-CEDICT</p>
        <p>Attribution required by license.</p>
      </div>
    </div>
  );
};

export default Stats;