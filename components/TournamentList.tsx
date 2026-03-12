import React, { useState } from 'react';
import { Tournament, Activity, TournamentType, Team, TournamentParticipant, TournamentMatch } from '../types';
import TournamentDetail from './TournamentDetail';

interface TournamentListProps {
  tournaments: Tournament[];
  activities: Activity[];
  teams: Team[];
  onSaveTournament: (t: Tournament) => void;
  onDeleteTournament: (id: string) => void;
  onUpdateParticipant: (tId: string, p: TournamentParticipant) => void;
  onAddTeam: (tId: string, teamId: number) => void;
  onRemoveTeam: (tId: string, teamId: number) => void;
  onUpdateTournamentMatches: (tId: string, matches: TournamentMatch[]) => void;
  onFinalizeTournament: (tId: string) => void;
}

const TournamentList: React.FC<TournamentListProps> = ({
  tournaments,
  activities,
  teams,
  onSaveTournament,
  onDeleteTournament,
  onUpdateParticipant,
  onAddTeam,
  onRemoveTeam,
  onUpdateTournamentMatches,
  onFinalizeTournament,
}) => {
  const [activeView, setActiveView] = useState<'list' | 'create' | 'detail'>('list');
  const [selectedTournamentId, setSelectedTournamentId] = useState<string | null>(null);

  // Form State
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<TournamentType>('ranking');
  const [newActivityId, setNewActivityId] = useState('');

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newTournament: Tournament = {
      id: crypto.randomUUID(),
      name: newName,
      type: newType,
      activityId: newActivityId,
      participants: [],
      matches: []
    };
    onSaveTournament(newTournament);
    setNewName('');
    setNewType('ranking');
    setNewActivityId('');
    setActiveView('list');
  };

  const handleEnterTournament = (id: string) => {
    setSelectedTournamentId(id);
    setActiveView('detail');
  };

  const activeTournament = tournaments.find(t => t.id === selectedTournamentId);
  const activeActivity = activities.find(a => a.id === activeTournament?.activityId);

  // --- DETAIL VIEW ---
  if (activeView === 'detail' && activeTournament) {
    return (
      <TournamentDetail 
        tournament={activeTournament}
        teams={teams}
        activity={activeActivity}
        onBack={() => setActiveView('list')}
        onUpdateParticipant={onUpdateParticipant}
        onAddTeam={onAddTeam}
        onRemoveTeam={onRemoveTeam}
        onUpdateTournamentMatches={onUpdateTournamentMatches}
        onFinalize={onFinalizeTournament}
      />
    );
  }

  // --- LIST / CREATE VIEW ---
  return (
    <div className="h-full flex flex-col relative z-10">
      
      {activeView === 'list' && (
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-3xl font-bold text-white mb-1">Torneios</h2>
            <p className="text-gray-500 text-sm">Gerencie campeonatos e visualizações de chaves.</p>
          </div>
          <button 
            onClick={() => setActiveView('create')}
            className="bg-primary hover:bg-primaryDark text-black font-bold py-3 px-6 rounded-lg shadow-lg transition-all uppercase text-xs tracking-wider flex items-center gap-2"
          >
            <i className="fas fa-plus"></i> Novo Torneio
          </button>
        </div>
      )}

      {activeView === 'create' && (
        <div className="mb-8 p-6 bg-darkSurface border border-darkBorder rounded-2xl animate-fade-in shadow-xl max-w-2xl mx-auto w-full">
           <h3 className="text-xl font-bold text-white mb-4">Criar Novo Torneio</h3>
           <form onSubmit={handleCreateSubmit} className="space-y-4">
             <div>
               <label className="block text-xs font-bold text-gray-500 mb-2 uppercase">Nome do Torneio</label>
               <input 
                 type="text" 
                 required
                 value={newName} 
                 onChange={e => setNewName(e.target.value)}
                 className="w-full bg-white/5 border border-darkBorder text-white text-sm rounded-lg p-3 outline-none focus:border-primary"
                 placeholder="Ex: Campeonato de Inverno"
               />
             </div>
             <div className="grid grid-cols-2 gap-4">
               <div>
                  <label className="block text-xs font-bold text-gray-500 mb-2 uppercase">Tipo de Chave</label>
                  <select 
                    value={newType} 
                    onChange={e => setNewType(e.target.value as TournamentType)}
                    className="w-full bg-zinc-900 border border-darkBorder text-white text-sm rounded-lg p-3 outline-none focus:border-primary cursor-pointer"
                  >
                    <option value="ranking">Ranking (Tabela)</option>
                    <option value="elimination">Eliminação Simples (Mata-Mata)</option>
                    <option value="elimination-duo">Eliminação Duo (2 Membros por Time)</option>
                  </select>
               </div>
               <div>
                  <label className="block text-xs font-bold text-gray-500 mb-2 uppercase">Atividade Base</label>
                  <select 
                    value={newActivityId} 
                    onChange={e => setNewActivityId(e.target.value)}
                    required
                    className="w-full bg-zinc-900 border border-darkBorder text-white text-sm rounded-lg p-3 outline-none focus:border-primary cursor-pointer"
                  >
                    <option value="" disabled>Selecione...</option>
                    {activities.map(a => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
               </div>
             </div>
             <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setActiveView('list')} className="px-4 py-2 text-gray-400 hover:text-white text-sm">Cancelar</button>
                <button type="submit" className="bg-primary hover:bg-primaryDark text-black font-bold py-2 px-6 rounded-lg text-sm">CRIAR</button>
             </div>
           </form>
        </div>
      )}

      {activeView === 'list' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 overflow-y-auto custom-scroll pb-10">
          {tournaments.map(t => {
            const activityName = activities.find(a => a.id === t.activityId)?.name || 'Desconhecida';
            let typeIcon = 'fa-sitemap';
            if (t.type === 'ranking') typeIcon = 'fa-list-ol';
            else if (t.type === 'elimination-duo') typeIcon = 'fa-users';
            let typeLabel = 'Eliminação Simples';
            if (t.type === 'ranking') typeLabel = 'Tabela de Pontos';
            else if (t.type === 'elimination-duo') typeLabel = 'Eliminação Duo';
            return (
              <div key={t.id} className="bg-darkSurface border border-darkBorder rounded-2xl p-6 hover:border-primary/50 transition-all group relative flex flex-col">

                <div className="w-12 h-12 rounded-lg bg-black flex items-center justify-center border border-gray-800 mb-4 group-hover:border-primary/50 transition-colors">
                  <i className={`fas ${typeIcon} text-white text-xl`}></i>
                </div>

                <h3 className="text-xl font-bold text-white mb-1 truncate">{t.name}</h3>
                <p className="text-xs text-primary font-bold uppercase tracking-wide mb-4">
                  {typeLabel}
                </p>

                <div className="mt-auto space-y-3">
                   <div className="flex items-center gap-2 text-sm text-gray-500 bg-white/5 p-2 rounded-lg">
                     <i className="fas fa-gamepad text-xs"></i>
                     <span className="truncate">{activityName}</span>
                   </div>
                   
                   <div className="flex justify-between items-center text-sm text-gray-400">
                      <span>{t.participants.length} Times inscritos</span>
                      {t.type === 'elimination' && t.matches && t.matches.length > 0 && (
                        <span className="text-[10px] text-primary">Em andamento</span>
                      )}
                   </div>

                   <button 
                     onClick={() => handleEnterTournament(t.id)}
                     className="w-full bg-white/5 hover:bg-primary hover:text-black text-white font-bold py-2 rounded-lg transition-all border border-white/10 text-sm mt-2"
                   >
                     Entrar no Chaveamento
                   </button>
                </div>

                {/* Delete Button - Moved to end for stacking order, forced z-index, always visible */}
                <div className="absolute top-4 right-4 z-[100]">
                   <button 
                     onClick={(e) => { 
                       e.preventDefault();
                       e.stopPropagation(); 
                       onDeleteTournament(t.id); 
                     }} 
                     className="text-gray-500 hover:text-red-500 p-2 bg-black/60 rounded-lg backdrop-blur-sm border border-transparent hover:border-red-500/30 transition-all shadow-lg"
                     title="Excluir Torneio"
                   >
                     <i className="fas fa-trash"></i>
                   </button>
                </div>
              </div>
            );
          })}

          {tournaments.length === 0 && (
            <div className="col-span-full text-center py-20 text-gray-600 border border-dashed border-darkBorder rounded-2xl bg-white/5">
               <i className="fas fa-trophy text-5xl mb-4 opacity-20"></i>
               <p>Nenhum torneio criado.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default TournamentList;