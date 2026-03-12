import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { Activity, ScoreRule, Team } from '../types';

interface ImportedActivity {
  name: string;
  rules: Omit<ScoreRule, 'id'>[];
}

interface ImportActivitiesModalProps {
  isOpen: boolean;
  onClose: () => void;
  teams: Team[];
  onImport: (activities: Activity[], createTournaments: boolean) => void;
}

const PLACEMENT_KEYS = ['1', '2', '3', '4', '5', '6', '1º', '2º', '3º', '4º', '5º', '6º'];

const ImportActivitiesModal: React.FC<ImportActivitiesModalProps> = ({
  isOpen,
  onClose,
  teams,
  onImport,
}) => {
  const [importedActivities, setImportedActivities] = useState<ImportedActivity[]>([]);
  const [createTournaments, setCreateTournaments] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    file.arrayBuffer().then(buffer => {
      const wb = XLSX.read(buffer, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const data = XLSX.utils.sheet_to_json<any>(ws);

      if (data.length === 0) {
        alert('O arquivo está vazio.');
        return;
      }

      const firstRow = data[0];
      const activityKey = Object.keys(firstRow).find(k => k.toLowerCase() === 'atividade');

      if (!activityKey) {
        alert('Coluna "Atividade" não encontrada no arquivo.');
        return;
      }

      // Find which placement columns exist (1, 2, 3... or 1º, 2º, 3º...)
      // Deduplicate: once a numeric position is matched, skip the º variant
      const seen = new Set<string>();
      const placementColumns = PLACEMENT_KEYS.map(label => {
        const num = label.replace('º', '');
        if (seen.has(num)) return null;
        const key = Object.keys(firstRow).find(k => k.trim() === label) ?? null;
        if (key) seen.add(num);
        return key ? { label: `${num}º`, key } : null;
      }).filter(Boolean) as { label: string; key: string }[];

      if (placementColumns.length === 0) {
        alert('Nenhuma coluna de colocação encontrada (ex: "1º", "2º", "3º", "4º").');
        return;
      }

      const activities: ImportedActivity[] = [];
      let skipped = 0;

      data.forEach(row => {
        const name = String(row[activityKey] ?? '').trim();
        if (!name) { skipped++; return; }

        const rules: Omit<ScoreRule, 'id'>[] = [];
        for (const col of placementColumns) {
          const raw = String(row[col.key] ?? '').trim();
          if (!raw || raw === '-') continue;
          const points = Number(raw);
          if (!Number.isNaN(points)) {
            rules.push({ name: `${col.label} lugar`, points });
          }
        }

        if (rules.length === 0) { skipped++; return; }

        activities.push({ name, rules });
      });

      if (activities.length === 0) {
        alert('Nenhuma atividade válida encontrada.');
        return;
      }

      if (skipped > 0) {
        alert(`${skipped} linha(s) ignorada(s) por ausência de nome ou pontuações válidas.`);
      }

      setImportedActivities(prev => [...prev, ...activities]);

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    });
  };

  const handleRemove = (index: number) => {
    setImportedActivities(prev => prev.filter((_, i) => i !== index));
  };

  const handleImport = () => {
    if (importedActivities.length === 0) return;

    const activities: Activity[] = importedActivities.map(a => ({
      id: crypto.randomUUID(),
      name: a.name,
      rules: a.rules.map(r => ({ ...r, id: crypto.randomUUID() })),
    }));

    onImport(activities, createTournaments);
    setImportedActivities([]);
    setCreateTournaments(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-darkSurface border border-darkBorder rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]">

        {/* Header */}
        <div className="p-6 border-b border-darkBorder flex justify-between items-center bg-black/20 rounded-t-2xl">
          <h3 className="text-xl font-bold text-white flex items-center gap-3">
            <i className="fas fa-file-import text-primary" /> Importar Atividades
          </h3>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto custom-scroll flex-1 space-y-6">

          {/* Upload */}
          <div className="bg-black/30 p-5 rounded-xl border border-white/5">
            <h4 className="text-sm font-bold text-gray-300 mb-2 uppercase tracking-wider">Importar via Excel / CSV</h4>
            <p className="text-xs text-gray-500 mb-1">
              O arquivo deve ter uma coluna <strong className="text-white">"Atividade"</strong> e colunas de colocação:{' '}
              <strong className="text-white">1º, 2º, 3º, 4º, ...</strong>
            </p>
            <p className="text-xs text-gray-600 mb-4">Células vazias ou com "-" são ignoradas.</p>
            <input
              type="file"
              accept=".xlsx, .xls, .csv"
              onChange={handleFileUpload}
              ref={fileInputRef}
              className="block w-full text-sm text-gray-400 file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-gray-800 file:text-primary hover:file:bg-gray-700 cursor-pointer"
            />
          </div>

          {/* Preview */}
          {importedActivities.length > 0 && (
            <div>
              <div className="flex justify-between items-center mb-3">
                <h4 className="text-sm font-bold text-gray-300 uppercase tracking-wider">Atividades para Importar</h4>
                <span className="text-xs bg-primary/20 text-primary px-2 py-1 rounded font-bold">{importedActivities.length} Atividades</span>
              </div>
              <div className="bg-black/50 border border-darkBorder rounded-xl p-4 max-h-64 overflow-y-auto custom-scroll space-y-2">
                {importedActivities.map((a, idx) => (
                  <div
                    key={`${a.name}-${idx}`}
                    className="bg-darkSurface border border-white/10 px-3 py-2.5 rounded-lg flex items-center justify-between group"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-white text-sm leading-tight truncate">{a.name}</p>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {a.rules.map(r => (
                          <span key={r.name} className="text-[10px] bg-primary/10 text-primary border border-primary/20 px-1.5 py-0.5 rounded">
                            {r.name}: +{r.points}
                          </span>
                        ))}
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemove(idx)}
                      className="text-gray-500 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity ml-3 shrink-0"
                    >
                      <i className="fas fa-times text-xs"></i>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Option: create tournaments */}
          {importedActivities.length > 0 && (
            <div
              className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all ${createTournaments ? 'border-primary/50 bg-primary/5' : 'border-darkBorder bg-black/20 hover:border-gray-600'}`}
              onClick={() => setCreateTournaments(v => !v)}
            >
              <div className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 mt-0.5 transition-all ${createTournaments ? 'border-primary bg-primary' : 'border-gray-600'}`}>
                {createTournaments && <i className="fas fa-check text-black text-[10px]"></i>}
              </div>
              <div>
                <p className="text-sm font-bold text-white">Criar torneio de ranking para cada atividade</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {teams.length > 0
                    ? `${teams.length} time(s) serão adicionados como participantes.`
                    : 'Nenhum time cadastrado — os torneios serão criados vazios.'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-darkBorder bg-black/20 rounded-b-2xl flex justify-end gap-4">
          <button
            onClick={onClose}
            className="px-6 py-3 rounded-lg font-bold text-sm text-gray-400 hover:text-white hover:bg-white/5 transition-all"
          >
            Cancelar
          </button>
          <button
            onClick={handleImport}
            disabled={importedActivities.length === 0}
            className="bg-primary hover:bg-primaryDark disabled:opacity-50 disabled:cursor-not-allowed text-black font-bold py-3 px-8 rounded-lg shadow-[0_0_15px_rgba(0,199,60,0.4)] transition-all uppercase text-xs tracking-wider flex items-center gap-2"
          >
            <i className="fas fa-check"></i> Importar
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImportActivitiesModal;
