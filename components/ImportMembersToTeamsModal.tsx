import React, { useState, useRef } from 'react';
import { Team } from '../types';

interface ParsedRow {
  name: string;
  email: string;
  teamName: string;
}

interface ImportMembersToTeamsModalProps {
  isOpen: boolean;
  teams: Team[];
  onClose: () => void;
  onImport: (rows: ParsedRow[]) => void;
}

const ImportMembersToTeamsModal: React.FC<ImportMembersToTeamsModalProps> = ({ isOpen, teams, onClose, onImport }) => {
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const indexPattern = /^time\s*(\d+)$/i;

  // Normalize: remove BOM, zero-width chars, non-breaking spaces, trim
  const normalize = (s: string) =>
    s.replaceAll(/[\uFEFF\u00A0\u200B\u200C]/g, '').trim();

  // Resolve "Time 1" → teams[0], "Time 2" → teams[1], or exact name match
  const resolveTeam = (teamValue: string): Team | undefined => {
    const clean = normalize(teamValue);
    const byIndex = indexPattern.exec(clean);
    if (byIndex) {
      const idx = Number.parseInt(byIndex[1], 10) - 1;
      return teams[idx];
    }
    return teams.find(t => normalize(t.name).toLowerCase() === clean.toLowerCase());
  };

  const stripCell = (s: string) => normalize(s).replaceAll(/^"|"$/g, '').trim();

  const parseCSV = (text: string): ParsedRow[] | null => {
    // Strip BOM from start of file
    const clean = text.replace(/^\uFEFF/, '');
    const lines = clean.split(/\r?\n/).filter(l => l.trim());
    if (lines.length < 2) { alert('O arquivo está vazio.'); return null; }

    const separator = lines[0].includes(';') ? ';' : ',';
    const headers = lines[0].split(separator).map(h => stripCell(h));

    const nameKey = headers.findIndex(h => h.toLowerCase() === 'nome');
    const teamKey = headers.findIndex(h => ['time', 'team', 'equipe'].includes(h.toLowerCase()));

    if (nameKey === -1 || teamKey === -1) {
      alert('O arquivo precisa ter as colunas "Nome" e "Time".');
      return null;
    }

    const parsed: ParsedRow[] = [];
    let skipped = 0;

    lines.slice(1).forEach(line => {
      const cols = line.split(separator).map(c => stripCell(c));
      const name = cols[nameKey] ?? '';
      const teamName = cols[teamKey] ?? '';
      if (name && teamName) {
        parsed.push({ name, email: '', teamName });
      } else {
        skipped++;
      }
    });

    if (parsed.length === 0) {
      alert('Nenhuma linha válida encontrada. Verifique as colunas "Nome" e "Time".');
      return null;
    }
    if (skipped > 0) alert(`${skipped} linha(s) ignorada(s) por dados incompletos.`);
    return parsed;
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      if (!text) return;
      const parsed = parseCSV(text);
      if (!parsed) return;
      setRows(parsed);
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleRemove = (index: number) => setRows(prev => prev.filter((_, i) => i !== index));

  const handleImport = () => {
    if (rows.length === 0) return;
    onImport(rows);
    setRows([]);
    onClose();
  };

  // Group rows by teamName for preview
  const grouped = rows.reduce<Record<string, ParsedRow[]>>((acc, row) => {
    const key = row.teamName;
    if (!acc[key]) acc[key] = [];
    acc[key].push(row);
    return acc;
  }, {});

  const unmatchedTeams = Object.keys(grouped).filter(n => !resolveTeam(n));
  const validCount = rows.filter(r => !!resolveTeam(r.teamName)).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-darkSurface border border-darkBorder rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]">

        {/* Header */}
        <div className="p-6 border-b border-darkBorder flex justify-between items-center bg-black/20 rounded-t-2xl">
          <h3 className="text-xl font-bold text-white flex items-center gap-3">
            <i className="fas fa-file-import text-primary" /> Importar Membros por Time
          </h3>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <i className="fas fa-times text-xl" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto custom-scroll flex-1 space-y-5">

          {/* Format hint */}
          <div className="bg-black/30 p-4 rounded-xl border border-white/5">
            <h4 className="text-sm font-bold text-gray-300 mb-2 uppercase tracking-wider">Formato esperado</h4>
            <p className="text-xs text-gray-500 mb-3">
              O arquivo CSV deve ter as colunas <span className="text-white font-bold">Nome</span> e{' '}
              <span className="text-white font-bold">Time</span>.
              Use <span className="text-primary font-bold">Time 1</span>, <span className="text-primary font-bold">Time 2</span>… para referenciar os times pela ordem de cadastro, ou o nome exato do time.
            </p>
            <div className="bg-black/50 rounded-lg p-3 text-xs font-mono text-gray-400 leading-relaxed">
              <p className="text-gray-500">Nome,Time</p>
              <p>João Silva,<span className="text-primary">Time 1</span></p>
              <p>Maria Santos,<span className="text-primary">Time 2</span></p>
              <p>Carlos Lima,<span className="text-primary">Time 1</span></p>
            </div>
            <input
              type="file"
              accept=".csv"
              onChange={handleFileUpload}
              ref={fileInputRef}
              className="mt-4 block w-full text-sm text-gray-400 file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-gray-800 file:text-primary hover:file:bg-gray-700 cursor-pointer"
            />
          </div>

          {/* Team index reference */}
          {teams.length > 0 && (
            <div className="bg-black/20 border border-white/5 rounded-xl p-4">
              <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Times cadastrados (referência)</h4>
              <div className="grid grid-cols-2 gap-2">
                {teams.map((t, i) => (
                  <div key={t.id} className="flex items-center gap-2">
                    <span className="text-xs text-primary font-bold w-12 shrink-0">Time {i + 1}</span>
                    <img src={t.logo} alt={t.name} className="w-5 h-5 rounded-full border border-white/10 shrink-0" />
                    <span className="text-xs text-gray-400 truncate">{t.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Unmatched warning */}
          {unmatchedTeams.length > 0 && (
            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 flex gap-3">
              <i className="fas fa-exclamation-triangle text-yellow-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-yellow-300 font-bold text-sm">Times não encontrados</p>
                <p className="text-yellow-500/80 text-xs mt-1">
                  Os seguintes valores não correspondem a nenhum time e serão ignorados:{' '}
                  <strong>{unmatchedTeams.join(', ')}</strong>
                </p>
              </div>
            </div>
          )}

          {/* Preview grouped by team */}
          {Object.keys(grouped).length > 0 && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="text-sm font-bold text-gray-300 uppercase tracking-wider">Pré-visualização</h4>
                <span className="text-xs bg-primary/20 text-primary px-2 py-1 rounded font-bold">
                  {rows.length} membros · {Object.keys(grouped).length} times
                </span>
              </div>

              {Object.entries(grouped).map(([teamName, members]) => {
                const matched = resolveTeam(teamName);
                return (
                  <div
                    key={teamName}
                    className={`rounded-xl border overflow-hidden ${matched ? 'border-white/10' : 'border-yellow-500/20 opacity-60'}`}
                  >
                    <div className={`flex items-center gap-3 px-4 py-2.5 ${matched ? 'bg-white/5' : 'bg-yellow-500/5'}`}>
                      {matched ? (
                        <img src={matched.logo} alt={matched.name} className="w-6 h-6 rounded-full border border-white/10" />
                      ) : (
                        <div className="w-6 h-6 rounded-full bg-yellow-500/20 flex items-center justify-center">
                          <i className="fas fa-question text-yellow-400 text-[9px]" />
                        </div>
                      )}
                      <span className={`font-bold text-sm ${matched ? 'text-white' : 'text-yellow-400'}`}>
                        {teamName}{matched && matched.name.toLowerCase() !== teamName.toLowerCase() ? ` → ${matched.name}` : ''}
                      </span>
                      <span className="ml-auto text-xs text-gray-500">{members.length} membro(s)</span>
                      {!matched && (
                        <span className="text-[9px] bg-yellow-500/20 text-yellow-400 px-2 py-0.5 rounded font-bold uppercase">Não encontrado</span>
                      )}
                    </div>

                    <div className="divide-y divide-white/5">
                      {members.map((m) => (
                        <div key={`${teamName}-${m.name}`} className="flex items-center gap-3 px-4 py-2 bg-black/20 group">
                          <div className="w-6 h-6 rounded-full bg-gray-900 border border-gray-700 flex items-center justify-center text-primary text-[10px] font-bold shrink-0">
                            {m.name.charAt(0).toUpperCase()}
                          </div>
                          <p className="text-sm text-white flex-1 truncate">{m.name}</p>
                          <button
                            onClick={() => handleRemove(rows.indexOf(m))}
                            className="text-gray-600 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                          >
                            <i className="fas fa-times text-xs" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-darkBorder bg-black/20 rounded-b-2xl flex justify-between items-center gap-4">
          <p className="text-xs text-gray-600">
            {unmatchedTeams.length > 0
              ? `${unmatchedTeams.length} time(s) serão ignorados`
              : rows.length > 0 ? 'Todos os times foram reconhecidos' : ''}
          </p>
          <div className="flex gap-3">
            <button onClick={onClose} className="px-6 py-3 rounded-lg font-bold text-sm text-gray-400 hover:text-white hover:bg-white/5 transition-all">
              Cancelar
            </button>
            <button
              onClick={handleImport}
              disabled={validCount === 0}
              className="bg-primary hover:bg-primaryDark disabled:opacity-50 disabled:cursor-not-allowed text-black font-bold py-3 px-8 rounded-lg transition-all uppercase text-xs tracking-wider flex items-center gap-2"
            >
              <i className="fas fa-check" />
              Importar {validCount} Membros
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImportMembersToTeamsModal;
