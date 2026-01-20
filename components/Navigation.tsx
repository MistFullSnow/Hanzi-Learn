import React from 'react';
import { NavLink } from 'react-router-dom';
import { BookOpen, Search, Layers, BarChart2 } from 'lucide-react';

const Navigation = () => {
  const navItems = [
    { to: '/', icon: <BookOpen size={24} />, label: 'Study' },
    { to: '/dictionary', icon: <Search size={24} />, label: 'Search' },
    { to: '/decks', icon: <Layers size={24} />, label: 'Decks' },
    { to: '/stats', icon: <BarChart2 size={24} />, label: 'Stats' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-surface border-t border-gray-800 pb-safe z-50">
      <div className="flex justify-around items-center h-16 max-w-md mx-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center w-full h-full space-y-1 ${
                isActive ? 'text-primary' : 'text-muted'
              }`
            }
          >
            {item.icon}
            <span className="text-xs font-medium">{item.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
};

export default Navigation;