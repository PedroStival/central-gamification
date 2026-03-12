import React, { useState, useEffect } from 'react';
import { Activity, ScoreRule } from '../types';

interface ActivityModalProps {
  isOpen: boolean;
  activity: Activity | null; // If null, creating new
  onClose: () => void;
  onSave: (activity: Activity) => void;
}

const ActivityModal: React.FC<ActivityModalProps> = ({ isOpen, activity, onClose, onSave }) => {
  const [name, setName] = useState('');
  const [rules, setRules] = useState<ScoreRule[]>([]);

  useEffect(() => {
    if (isOpen) {
      if (activity) {
        setName(activity.name);
        setRules(activity.rules);
      } else {
        // Reset for create mode
        setName('');
        setRules([{ id: crypto.randomUUID(), name: 'Vitória', points: 3 }]);
      }
    }
  }, [isOpen, activity]);

  if (!isOpen) return null;

  const handleAddRule = () => {
    setRules([...rules, { id: crypto.randomUUID(), name: '', points: 0 }]);
  };

  const handleRemoveRule = (id: string) => {
    setRules(rules.filter(r => r.id !== id));
  };

  const handleRuleChange = (id: string, field: 'name' | 'points', value: string | number) => {
    setRules(rules.map(r => {
      if (r.id === id) {
        return { ...r, [field]: value };
      }
      return r;
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const newActivity: Activity = {
      id: activity ? activity.id : crypto.randomUUID(),
      name,
      rules: rules.filter(r => r.name.trim() !== '') // Cleanup empty rules
    };
    onSave(newActivity);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-darkSurface border border-darkBorder rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="bg-black/40 border-b border-white/5 p-5 flex justify-between items-center relative">
          <div className="absolute top-0 left-0 w-1 h-full bg-primary"></div>
          <h3 className="text-white font-bold text-xl uppercase tracking-wide pl-2">
            {activity ? 'Editar Atividade' : 'Nova Atividade'}
          </h3>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <i className="fas fa-times text-lg"></i>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto custom-scroll flex-1">
          <form id="activity-form" onSubmit={handleSubmit} className="space-y-6">
            
            {/* Activity Name */}
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-2 uppercase tracking-wide">Nome do Desafio / Torneio</label>
              <input 
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Torneio de Pebolim, Hackathon..." 
                required
                className="w-full bg-white/5 border border-darkBorder text-white text-sm rounded-lg focus:ring-1 focus:ring-primary focus:border-primary block p-3 outline-none transition-all placeholder-gray-700"
              />
            </div>

            {/* Rules Section */}
            <div>
              <div className="flex justify-between items-center mb-3">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Regras de Pontuação</label>
                <button 
                  type="button" 
                  onClick={handleAddRule}
                  className="text-xs text-primary hover:text-white font-bold uppercase transition-colors"
                >
                  <i className="fas fa-plus mr-1"></i> Add Regra
                </button>
              </div>

              <div className="space-y-3">
                {rules.map((rule, index) => (
                  <div key={rule.id} className="flex gap-2 items-center bg-black/30 p-2 rounded-lg border border-white/5 animate-fade-in">
                    <div className="flex-1">
                      <input 
                        type="text" 
                        value={rule.name}
                        onChange={(e) => handleRuleChange(rule.id, 'name', e.target.value)}
                        placeholder="Nome (ex: Vitória)"
                        className="w-full bg-transparent text-white text-sm border-b border-gray-700 focus:border-primary outline-none py-1 placeholder-gray-600"
                      />
                    </div>
                    <div className="w-24 flex items-center gap-1">
                       <span className="text-gray-500 text-xs font-bold">PTS:</span>
                       <input 
                         type="number"
                         value={rule.points}
                         onChange={(e) => handleRuleChange(rule.id, 'points', parseInt(e.target.value))}
                         className="w-full bg-darkBg text-primary font-bold text-center text-sm border border-darkBorder rounded focus:border-primary outline-none py-1"
                       />
                    </div>
                    <button 
                      type="button"
                      onClick={() => handleRemoveRule(rule.id)}
                      className="text-gray-600 hover:text-red-500 p-2 transition-colors"
                    >
                      <i className="fas fa-trash-alt"></i>
                    </button>
                  </div>
                ))}
              </div>
            </div>

          </form>
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-white/5 bg-black/20 flex justify-end gap-3">
          <button 
            type="button" 
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-400 hover:text-white transition-colors"
          >
            Cancelar
          </button>
          <button 
            type="submit" 
            form="activity-form"
            disabled={!name.trim()}
            className="bg-primary hover:bg-primaryDark text-black font-bold py-2 px-6 rounded-lg shadow-[0_0_15px_rgba(0,199,60,0.3)] transition-all uppercase text-xs tracking-wider"
          >
            Salvar
          </button>
        </div>
      </div>
    </div>
  );
};

export default ActivityModal;