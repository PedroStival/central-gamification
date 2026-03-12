import React, { useState, useEffect } from 'react';
import { Team } from '../types';

export interface PendingPointsAction {
  team: Team;
  change: number;
  description: string;
}

interface PointsConfirmModalProps {
  action: PendingPointsAction | null;
  onConfirm: (grantedBy: string, justification: string) => void;
  onCancel: () => void;
}

const PointsConfirmModal: React.FC<PointsConfirmModalProps> = ({ action, onConfirm, onCancel }) => {
  const [grantedBy, setGrantedBy] = useState('');
  const [justification, setJustification] = useState('');

  useEffect(() => {
    if (action) {
      setGrantedBy('');
      setJustification('');
    }
  }, [action]);

  if (!action) return null;

  const { team, change, description } = action;
  const isPositive = change >= 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!grantedBy.trim() || !justification.trim()) return;
    onConfirm(grantedBy.trim(), justification.trim());
  };

  return (
    <dialog
      open
      className="fixed inset-0 z-50 w-full h-full bg-black/80 backdrop-blur-sm p-4 flex items-center justify-center border-0 max-w-none max-h-none"
    >
      <button
        type="button"
        aria-label="Fechar"
        className="absolute inset-0 w-full h-full cursor-default"
        onClick={onCancel}
      />

      <div className="relative bg-darkSurface border border-darkBorder rounded-2xl w-full max-w-md shadow-2xl">
        {/* Header */}
        <div className="p-5 border-b border-darkBorder flex items-center gap-3">
          <img src={team.logo} alt={team.name} className="w-10 h-10 rounded-full border border-white/10 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Lançar pontos</p>
            <h3 className="text-white font-bold truncate">{team.name}</h3>
          </div>
          <div className={`shrink-0 text-right px-3 py-1.5 rounded-lg border font-black font-mono text-xl ${isPositive ? 'bg-primary/10 border-primary/30 text-primary' : 'bg-red-500/10 border-red-500/30 text-red-400'}`}>
            {isPositive ? '+' : ''}{change}
          </div>
        </div>

        {/* Source label */}
        <div className="px-5 pt-4">
          <span className="text-xs bg-white/5 border border-white/10 text-gray-400 px-2 py-1 rounded font-medium">
            {description}
          </span>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-2 uppercase tracking-wider">
              Quem está pontuando
            </label>
            <input
              type="text"
              required
              autoFocus
              value={grantedBy}
              onChange={e => setGrantedBy(e.target.value)}
              placeholder="Seu nome..."
              className="w-full bg-white/5 border border-darkBorder text-white text-sm rounded-lg p-3 outline-none focus:border-primary transition-colors placeholder-gray-600"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-2 uppercase tracking-wider">
              Justificativa
            </label>
            <textarea
              required
              value={justification}
              onChange={e => setJustification(e.target.value)}
              placeholder="Descreva o motivo da pontuação..."
              rows={3}
              className="w-full bg-white/5 border border-darkBorder text-white text-sm rounded-lg p-3 outline-none focus:border-primary transition-colors resize-none placeholder-gray-600"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 py-3 rounded-lg border border-darkBorder text-gray-400 hover:text-white hover:border-gray-500 text-sm font-bold transition-all"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!grantedBy.trim() || !justification.trim()}
              className={`flex-1 py-3 rounded-lg font-bold text-sm uppercase tracking-wider transition-all disabled:opacity-40 disabled:cursor-not-allowed
                ${isPositive
                  ? 'bg-primary hover:bg-primaryDark text-black shadow-[0_0_12px_rgba(0,199,60,0.3)]'
                  : 'bg-red-500 hover:bg-red-600 text-white'
                }`}
            >
              Confirmar
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
};

export default PointsConfirmModal;
