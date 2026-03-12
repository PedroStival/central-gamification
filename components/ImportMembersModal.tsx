import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';

interface Participant {
  name: string;
  email: string;
}

interface ImportMembersModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDistribute: (members: Participant[]) => void;
}

const ImportMembersModal: React.FC<ImportMembersModalProps> = ({ isOpen, onClose, onDistribute }) => {
  const [importedParticipants, setImportedParticipants] = useState<Participant[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    file.arrayBuffer().then(buffer => {
      const wb = XLSX.read(buffer, { type: 'array' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json<any>(ws);

      if (data.length === 0) {
        alert('O arquivo está vazio.');
        return;
      }

      const firstRow = data[0];
      const nameKey = Object.keys(firstRow).find(k => k.toLowerCase() === 'nome');
      const emailKey = Object.keys(firstRow).find(k => k.toLowerCase() === 'email');

      if (!nameKey) {
        alert('Coluna "Nome" não encontrada no arquivo.');
        return;
      }
      if (!emailKey) {
        alert('Coluna "Email" não encontrada no arquivo.');
        return;
      }

      const participants: Participant[] = [];
      let skipped = 0;

      const emailRegex = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;

      data.forEach(row => {
        const name = String(row[nameKey] ?? '').trim();
        const email = String(row[emailKey] ?? '').trim();
        if (name && emailRegex.test(email)) {
          participants.push({ name, email });
        } else {
          skipped++;
        }
      });

      if (participants.length === 0) {
        alert('Nenhum participante válido encontrado. Verifique se as colunas "Nome" e "Email" estão preenchidas corretamente.');
        return;
      }

      if (skipped > 0) {
        alert(`${skipped} linha(s) ignorada(s) por falta de nome ou email válido.`);
      }

      setImportedParticipants(prev => [...prev, ...participants]);

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    });
  };

  const handleRemove = (index: number) => {
    setImportedParticipants(prev => prev.filter((_, i) => i !== index));
  };

  const handleDistribute = () => {
    if (importedParticipants.length === 0) return;
    onDistribute(importedParticipants);
    setImportedParticipants([]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-darkSurface border border-darkBorder rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]">

        {/* Header */}
        <div className="p-6 border-b border-darkBorder flex justify-between items-center bg-black/20 rounded-t-2xl">
          <h3 className="text-xl font-bold text-white flex items-center gap-3">
            <i className="fas fa-users-cog text-primary" /> Importar & Distribuir Membros
          </h3>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto custom-scroll flex-1 space-y-6">

          {/* Excel Import */}
          <div className="bg-black/30 p-5 rounded-xl border border-white/5">
            <h4 className="text-sm font-bold text-gray-300 mb-3 uppercase tracking-wider">Importar via Excel / CSV</h4>
            <p className="text-xs text-gray-500 mb-4">
              O arquivo deve conter colunas chamadas <strong className="text-white">"Nome"</strong> e <strong className="text-white">"Email"</strong>.
              Linhas sem os dois campos serão ignoradas.
            </p>
            <input
              type="file"
              accept=".xlsx, .xls, .csv"
              onChange={handleFileUpload}
              ref={fileInputRef}
              className="block w-full text-sm text-gray-400 file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-gray-800 file:text-primary hover:file:bg-gray-700 cursor-pointer"
            />
          </div>

          {/* Preview List */}
          {importedParticipants.length > 0 && (
            <div>
              <div className="flex justify-between items-center mb-3">
                <h4 className="text-sm font-bold text-gray-300 uppercase tracking-wider">Prontos para Distribuição</h4>
                <span className="text-xs bg-primary/20 text-primary px-2 py-1 rounded font-bold">{importedParticipants.length} Membros</span>
              </div>
              <div className="bg-black/50 border border-darkBorder rounded-xl p-4 max-h-64 overflow-y-auto custom-scroll space-y-2">
                {importedParticipants.map((p, idx) => (
                  <div key={p.email} className="bg-darkSurface border border-white/10 text-sm text-gray-300 px-3 py-2 rounded-lg flex items-center justify-between group">
                    <div className="flex items-center gap-3">
                      <div className="w-7 h-7 rounded-full bg-gray-900 border border-gray-800 flex items-center justify-center text-primary text-xs font-bold shrink-0">
                        {p.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-white leading-tight">{p.name}</p>
                        <p className="text-xs text-gray-500 leading-tight">{p.email}</p>
                      </div>
                    </div>
                    <button onClick={() => handleRemove(idx)} className="text-gray-500 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity ml-2">
                      <i className="fas fa-times text-xs"></i>
                    </button>
                  </div>
                ))}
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
            onClick={handleDistribute}
            disabled={importedParticipants.length === 0}
            className="bg-primary hover:bg-primaryDark disabled:opacity-50 disabled:cursor-not-allowed text-black font-bold py-3 px-8 rounded-lg shadow-[0_0_15px_rgba(0,199,60,0.4)] transition-all uppercase text-xs tracking-wider flex items-center gap-2"
          >
            <i className="fas fa-random"></i> Distribuir nos Times
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImportMembersModal;
