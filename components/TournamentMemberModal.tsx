import React, { useState, useEffect } from 'react';
import { Team, TournamentParticipant } from '../types';

interface TournamentMemberModalProps {
  isOpen: boolean;
  team: Team | undefined;
  participant: TournamentParticipant | undefined;
  onClose: () => void;
  onSave: (teamId: number, memberIds: string[]) => void;
  isDuo?: boolean;
}

const TournamentMemberModal: React.FC<TournamentMemberModalProps> = ({
  isOpen,
  team,
  participant,
  onClose,
  onSave,
  isDuo = false,
}) => {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (isOpen && participant) {
      const saved = participant.selectedMemberIds;
      // For duo, only restore if exactly 2 were previously confirmed
      setSelectedIds(isDuo && saved.length !== 2 ? new Set() : new Set(saved));
    } else if (isOpen) {
      setSelectedIds(new Set());
    }
  }, [isOpen, participant, team, isDuo]);

  if (!isOpen || !team) return null;

  const toggleMember = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const handleSave = () => {
    onSave(team.id, Array.from(selectedIds));
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-darkSurface border border-darkBorder rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden flex flex-col">
        
        <div className="bg-black/40 border-b border-white/5 p-4 flex items-center gap-3">
          <img src={team.logo} alt={team.name} className="w-10 h-10 rounded-full border border-gray-700" />
          <div>
            <h3 className="text-white font-bold text-sm uppercase">Escalação do Time</h3>
            <p className="text-gray-500 text-xs">
              {isDuo ? 'Selecione exatamente 2 membros' : 'Selecione quem vai participar'}
            </p>
          </div>
        </div>

        <div className="p-4 max-h-[60vh] overflow-y-auto custom-scroll space-y-2">
          {team.members.length === 0 ? (
            <p className="text-gray-500 text-center text-sm py-4">Este time não possui membros cadastrados.</p>
          ) : (
            team.members.map(member => {
              const isSelected = selectedIds.has(member.id);
              return (
                <div 
                  key={member.id}
                  onClick={() => toggleMember(member.id)}
                  className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-all ${
                    isSelected 
                      ? 'bg-primary/10 border-primary/50' 
                      : 'bg-black/20 border-transparent hover:bg-white/5'
                  }`}
                >
                  <span className={`text-sm font-medium ${isSelected ? 'text-white' : 'text-gray-500'}`}>
                    {member.name}
                  </span>
                  <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                    isSelected ? 'bg-primary border-primary' : 'border-gray-600'
                  }`}>
                    {isSelected && <i className="fas fa-check text-black text-xs"></i>}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="p-4 border-t border-white/5 bg-black/20 flex items-center justify-between gap-2">
          {isDuo && (
            <span className={`text-xs font-bold px-2 py-1 rounded ${selectedIds.size === 2 ? 'bg-primary/10 text-primary' : 'bg-red-500/10 text-red-400'}`}>
              {selectedIds.size}/2 selecionados
            </span>
          )}
          <div className="flex gap-2 ml-auto">
            <button onClick={onClose} className="px-3 py-2 text-xs font-bold text-gray-500 hover:text-white">CANCELAR</button>
            <button
              onClick={handleSave}
              disabled={isDuo && selectedIds.size !== 2}
              className="bg-primary hover:bg-primaryDark text-black font-bold py-2 px-4 rounded-lg text-xs tracking-wide shadow-lg shadow-green-900/20 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              CONFIRMAR
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TournamentMemberModal;