import React, { useState } from 'react';
import { Team, PointLogEntry } from '../types';

interface DashboardProps {
  teams: Team[];
}

const medals = [
  { icon: '🥇', label: '1º', bg: 'bg-yellow-500/10', border: 'border-yellow-500/40', text: 'text-yellow-400', glow: 'shadow-[0_0_24px_rgba(234,179,8,0.25)]' },
  { icon: '🥈', label: '2º', bg: 'bg-slate-400/10', border: 'border-slate-400/40', text: 'text-slate-300', glow: '' },
  { icon: '🥉', label: '3º', bg: 'bg-amber-700/10', border: 'border-amber-700/40', text: 'text-amber-600', glow: '' },
];

const barColor = (index: number): string => {
  if (index === 0) return 'bg-yellow-400';
  if (index === 1) return 'bg-slate-400';
  if (index === 2) return 'bg-amber-600';
  return 'bg-primary/60';
};

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
};

const PointsDetailModal: React.FC<{ team: Team; onClose: () => void }> = ({ team, onClose }) => {
  const log = [...(team.pointsLog ?? [])].reverse();
  return (
    <dialog
      open
      className="fixed inset-0 z-50 w-full h-full bg-black/80 backdrop-blur-sm p-4 flex items-center justify-center border-0 max-w-none max-h-none"
    >
      <button
        type="button"
        aria-label="Fechar"
        className="absolute inset-0 w-full h-full cursor-default"
        onClick={onClose}
      />
      <div
        className="relative bg-darkSurface border border-darkBorder rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[80vh]"
      >
        {/* Header */}
        <div className="p-5 border-b border-darkBorder flex items-center gap-3">
          <img src={team.logo} alt={team.name} className="w-10 h-10 rounded-full border border-white/10" />
          <div className="flex-1 min-w-0">
            <h3 className="text-white font-bold truncate">{team.name}</h3>
            <p className="text-xs text-gray-500">{log.length} lançamento(s)</p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-2xl font-black font-mono text-primary">{team.points}</p>
            <p className="text-[10px] text-gray-600 uppercase">pts total</p>
          </div>
          <button onClick={onClose} className="ml-3 text-gray-500 hover:text-white transition-colors">
            <i className="fas fa-times text-lg"></i>
          </button>
        </div>

        {/* Log */}
        <div className="overflow-y-auto custom-scroll flex-1 p-4 space-y-2">
          {log.length === 0 ? (
            <p className="text-center text-gray-600 py-12">Nenhum lançamento registrado.</p>
          ) : (
            log.map((entry: PointLogEntry) => (
              <div key={entry.id} className="bg-black/30 border border-white/5 rounded-xl px-4 py-3 flex gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${entry.source === 'tournament' ? 'bg-primary/10' : 'bg-gray-800'}`}>
                  <i className={`fas ${entry.source === 'tournament' ? 'fa-trophy text-primary' : 'fa-pen text-gray-400'} text-xs`}></i>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm text-white font-medium truncate">{entry.description}</p>
                    <div className="text-right shrink-0">
                      <p className={`font-bold font-mono text-sm ${entry.change >= 0 ? 'text-primary' : 'text-red-400'}`}>
                        {entry.change >= 0 ? '+' : ''}{entry.change}
                      </p>
                      <p className="text-[10px] text-gray-600 font-mono">= {entry.total}</p>
                    </div>
                  </div>
                  {entry.grantedBy && (
                    <p className="text-[11px] text-gray-400 mt-1">
                      <span className="text-gray-600">Por:</span> <span className="font-medium">{entry.grantedBy}</span>
                    </p>
                  )}
                  {entry.justification && (
                    <p className="text-[11px] text-gray-500 mt-0.5 italic">"{entry.justification}"</p>
                  )}
                  <p className="text-[10px] text-gray-700 mt-1">{formatDate(entry.date)}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </dialog>
  );
};

const Dashboard: React.FC<DashboardProps> = ({ teams }) => {
  const [detailTeam, setDetailTeam] = useState<Team | null>(null);
  const sorted = [...teams].sort((a, b) => b.points - a.points);
  const maxPoints = sorted[0]?.points || 1;

  return (
    <div className="h-full flex flex-col p-4 lg:p-8 overflow-y-auto custom-scroll relative z-10">
      <div className="max-w-3xl mx-auto w-full">

        {/* Header */}
        <div className="mb-8 flex justify-between items-end">
          <div>
            <h2 className="text-3xl font-bold text-white tracking-tight">Quadro de Medalhas</h2>
            <p className="text-gray-500 text-sm">Classificação geral do evento</p>
          </div>
          <div className="bg-white/5 px-4 py-2 rounded-lg border border-white/10">
            <span className="text-xs text-gray-400 uppercase font-bold">Times: </span>
            <span className="text-primary font-bold">{teams.length}</span>
          </div>
        </div>

        {sorted.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 text-gray-700 border border-dashed border-darkBorder rounded-2xl bg-white/5">
            <i className="fas fa-trophy text-5xl mb-4 opacity-20"></i>
            <p>Aguardando dados...</p>
          </div>
        ) : (
          <div className="space-y-3">
            {sorted.map((team, index) => {
              const medal = medals[index];
              const pct = maxPoints > 0 ? (team.points / maxPoints) * 100 : 0;

              return (
                <div
                  key={team.id}
                  className={`flex items-center gap-4 p-4 rounded-2xl border transition-all
                    ${medal ? `${medal.bg} ${medal.border} ${medal.glow}` : 'bg-darkSurface border-darkBorder'}
                  `}
                >
                  {/* Position */}
                  <div className="w-10 text-center shrink-0">
                    {medal ? (
                      <span className="text-2xl">{medal.icon}</span>
                    ) : (
                      <span className="text-lg font-black text-gray-600 font-mono">{index + 1}</span>
                    )}
                  </div>

                  {/* Logo */}
                  <img
                    src={team.logo}
                    alt={team.name}
                    className="w-10 h-10 rounded-full object-cover border-2 border-white/10 shrink-0"
                  />

                  {/* Name + Progress */}
                  <div className="flex-1 min-w-0">
                    <p className={`font-bold text-sm uppercase tracking-wide truncate ${medal ? medal.text : 'text-white'}`}>
                      {team.name}
                    </p>
                    <div className="mt-1.5 h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${barColor(index)}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Points */}
                  <div className="text-right shrink-0">
                    <span className={`font-black font-mono text-xl ${medal ? medal.text : 'text-white'}`}>
                      {team.points}
                    </span>
                    <p className="text-[10px] text-gray-600 uppercase font-bold">pts</p>
                  </div>

                  {/* Details button */}
                  <button
                    onClick={() => setDetailTeam(team)}
                    className="shrink-0 w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-gray-500 hover:text-white transition-all"
                    title="Ver detalhes"
                  >
                    <i className="fas fa-list-ul text-xs"></i>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {detailTeam && <PointsDetailModal team={detailTeam} onClose={() => setDetailTeam(null)} />}
    </div>
  );
};

export default Dashboard;