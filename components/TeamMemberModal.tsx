import React, { useState } from 'react';
import { Team } from '../types';

interface TeamMemberModalProps {
  team: Team | null;
  isOpen: boolean;
  onClose: () => void;
  onAddMember: (teamId: number, memberName: string, memberEmail: string) => void;
  onRemoveMember: (teamId: number, memberId: string) => void;
}

const TeamMemberModal: React.FC<TeamMemberModalProps> = ({
  team,
  isOpen,
  onClose,
  onAddMember,
  onRemoveMember
}) => {
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');

  if (!isOpen || !team) return null;

  const isValid = newMemberName.trim() && newMemberEmail.trim().includes('@');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;
    onAddMember(team.id, newMemberName.trim(), newMemberEmail.trim());
    setNewMemberName('');
    setNewMemberEmail('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-darkSurface border border-darkBorder rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[85vh] transform transition-all scale-100 relative">

        {/* Header */}
        <div className="bg-black/40 border-b border-white/5 p-5 flex justify-between items-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-primary"></div>
          <div className="flex items-center gap-4 z-10">
            <div className="relative">
              <img src={team.logo} alt={team.name} className="relative w-12 h-12 rounded-full border border-white/10 object-cover bg-black" />
            </div>
            <div>
              <h3 className="text-white font-bold text-xl tracking-tight leading-tight uppercase">{team.name}</h3>
              <span className="text-primary text-xs font-bold tracking-wider">
                {team.members.length} MEMBERS
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-white bg-white/5 hover:bg-white/10 rounded-full w-8 h-8 flex items-center justify-center transition-all z-10"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 flex-1 overflow-y-auto custom-scroll bg-darkSurface">

          <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-4 flex items-center gap-2">
            Membros Atuais
          </h4>

          {/* List */}
          <div className="space-y-2 mb-6">
            {team.members.length === 0 ? (
              <div className="text-center py-8 border border-dashed border-darkBorder rounded-xl bg-black/20">
                <i className="fas fa-user-astronaut text-3xl text-gray-700 mb-2"></i>
                <p className="text-gray-600 text-sm">Lista vazia.</p>
              </div>
            ) : (
              team.members.map((member) => (
                <div key={member.id} className="flex justify-between items-center bg-black/40 p-3 rounded-xl border border-transparent hover:border-primary/30 transition-all group">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gray-900 border border-gray-800 flex items-center justify-center text-primary text-xs font-bold shrink-0">
                      {member.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-gray-200 leading-tight">{member.name}</p>
                      <p className="text-xs text-gray-500 leading-tight">{member.email}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => onRemoveMember(team.id, member.id)}
                    className="text-gray-600 hover:text-red-500 p-2 transition-colors opacity-0 group-hover:opacity-100"
                    title="Remover"
                  >
                    <i className="fas fa-trash-alt"></i>
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Add Form */}
          <form onSubmit={handleSubmit} className="mt-4 pt-4 border-t border-darkBorder space-y-2">
            <label className="block text-xs font-bold text-gray-500 mb-2 uppercase tracking-wide">Adicionar Novo</label>
            <input
              type="text"
              value={newMemberName}
              onChange={(e) => setNewMemberName(e.target.value)}
              placeholder="Nome..."
              className="w-full bg-white/5 border border-darkBorder text-white text-sm rounded-lg focus:ring-1 focus:ring-primary focus:border-primary block p-2.5 outline-none transition-all placeholder-gray-700"
            />
            <div className="flex gap-2">
              <input
                type="email"
                value={newMemberEmail}
                onChange={(e) => setNewMemberEmail(e.target.value)}
                placeholder="Email..."
                className="flex-1 bg-white/5 border border-darkBorder text-white text-sm rounded-lg focus:ring-1 focus:ring-primary focus:border-primary block p-2.5 outline-none transition-all placeholder-gray-700"
              />
              <button
                type="submit"
                disabled={!isValid}
                className="bg-primary hover:bg-primaryDark disabled:opacity-50 disabled:cursor-not-allowed text-black font-bold rounded-lg text-sm px-4 py-2.5 text-center transition-all"
              >
                <i className="fas fa-plus"></i>
              </button>
            </div>
          </form>

        </div>
      </div>
    </div>
  );
};

export default TeamMemberModal;
