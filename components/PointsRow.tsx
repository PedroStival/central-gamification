import React from 'react';
import { Team, Activity } from '../types';

interface PointsRowProps {
  team: Team;
  activeActivity: Activity | null;
  onRequestPoints: (teamId: number, change: number, description: string) => void;
}

const PointsRow: React.FC<PointsRowProps> = ({ team, activeActivity, onRequestPoints }) => {
  return (
    <div className="flex flex-col md:flex-row items-center justify-between bg-darkSurface p-4 rounded-xl border border-darkBorder hover:border-primary/50 transition-all shadow-sm group gap-4">

      {/* Team Info */}
      <div className="flex items-center gap-4 w-full md:w-auto min-w-0">
        <img
          src={team.logo}
          alt={team.name}
          className="w-12 h-12 rounded-full object-cover border border-gray-800 bg-black shrink-0"
        />
        <div className="truncate flex-1">
          <h4 className="font-semibold text-white text-base uppercase tracking-wide truncate">{team.name}</h4>
          <span className="text-xs text-gray-500 flex items-center gap-1">
            <i className="fas fa-trophy text-[10px] text-primary"></i> Total: {team.points} pts
          </span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-2 w-full md:w-auto justify-end flex-wrap">
        {activeActivity ? (
          // --- Activity Mode: rules as buttons ---
          activeActivity.rules.map(rule => (
            <button
              key={rule.id}
              onClick={() => onRequestPoints(team.id, rule.points, `${activeActivity.name} — ${rule.name}`)}
              className={`
                px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all
                border flex flex-col items-center min-w-[80px]
                ${rule.points >= 0
                  ? 'bg-primary/10 text-primary hover:bg-primary hover:text-black border-primary/20'
                  : 'bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white border-red-500/20'
                }
              `}
            >
              <span>{rule.name}</span>
              <span className="text-[10px] opacity-80">{rule.points > 0 ? '+' : ''}{rule.points}</span>
            </button>
          ))
        ) : (
          // --- Default Mode: quick adjustment buttons ---
          <>
            <button
              onClick={() => onRequestPoints(team.id, -10, 'Ajuste manual')}
              className="bg-white/5 text-gray-500 hover:text-red-500 hover:border-red-500/50 w-10 h-10 rounded-lg text-xs font-bold transition flex items-center justify-center border border-darkBorder"
            >
              -10
            </button>
            <button
              onClick={() => onRequestPoints(team.id, -1, 'Ajuste manual')}
              className="bg-white/5 text-gray-500 hover:text-red-500 hover:border-red-500/50 w-10 h-10 rounded-lg text-xs font-bold transition flex items-center justify-center border border-darkBorder"
            >
              -1
            </button>
            <button
              onClick={() => onRequestPoints(team.id, 1, 'Ajuste manual')}
              className="bg-primary/10 text-primary hover:bg-primary hover:text-black w-10 h-10 rounded-lg text-xs font-bold transition flex items-center justify-center border border-primary/20"
            >
              +1
            </button>
            <button
              onClick={() => onRequestPoints(team.id, 10, 'Ajuste manual')}
              className="bg-white/5 text-white hover:bg-white hover:text-black w-10 h-10 rounded-lg text-xs font-bold transition flex items-center justify-center border border-white/10"
            >
              +10
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default PointsRow;
