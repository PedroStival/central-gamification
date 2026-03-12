import React, { useState, useEffect, useRef } from 'react';
import { Team, Tab, Activity, Tournament, TournamentParticipant, TournamentMatch, PointLogEntry } from './types';
import TeamMemberModal from './components/TeamMemberModal';
import ActivityModal from './components/ActivityModal';
import PointsRow from './components/PointsRow';
import Dashboard from './components/Dashboard';
import TournamentList from './components/TournamentList';
import ImportMembersModal from './components/ImportMembersModal';
import ImportActivitiesModal from './components/ImportActivitiesModal';
import ImportMembersToTeamsModal from './components/ImportMembersToTeamsModal';
import PointsConfirmModal, { PendingPointsAction } from './components/PointsConfirmModal';

async function apiGet<T>(resource: string): Promise<T> {
  const res = await fetch(`/api/${resource}`);
  if (!res.ok) throw new Error(`Erro ao carregar ${resource}`);
  return res.json();
}

async function apiPut(resource: string, data: unknown): Promise<void> {
  await fetch(`/api/${resource}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

// --- Sidebar Component ---
const SidebarItem = ({ 
  icon, 
  label, 
  isActive, 
  onClick 
}: { icon: string, label: string, isActive: boolean, onClick: () => void }) => (
  <button 
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
      isActive 
        ? 'bg-primary/10 text-primary border border-primary/20 shadow-[0_0_15px_rgba(0,199,60,0.2)]' 
        : 'text-gray-500 hover:bg-white/5 hover:text-white'
    }`}
  >
    <i className={`fas ${icon} w-5 text-center ${isActive ? 'text-primary' : 'text-gray-500 group-hover:text-white'}`}></i>
    <span className="font-medium text-sm">{label}</span>
  </button>
);

const App: React.FC = () => {
  // --- State ---
  const [teams, setTeams] = useState<Team[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>('create-team');
  const [isLoading, setIsLoading] = useState(true);
  const loaded = useRef(false);
  
  // Create Team Form
  const [teamName, setTeamName] = useState('');
  const [logoFile, setLogoFile] = useState<File | null>(null);

  // Modals
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null);
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);
  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isImportActivitiesModalOpen, setIsImportActivitiesModalOpen] = useState(false);
  const [isImportMembersToTeamsOpen, setIsImportMembersToTeamsOpen] = useState(false);
  const [pendingPoints, setPendingPoints] = useState<PendingPointsAction | null>(null);

  // Animation State
  const [distributingMember, setDistributingMember] = useState<{name: string, teamId: number} | null>(null);
  const [highlightedTeamId, setHighlightedTeamId] = useState<number | null>(null);

  // Active Context for Points Tab
  const [activeActivityId, setActiveActivityId] = useState<string>('');

  // --- Effects ---
  useEffect(() => {
    Promise.all([
      apiGet<Team[]>('teams'),
      apiGet<Activity[]>('activities'),
      apiGet<Tournament[]>('tournaments'),
    ])
      .then(([t, a, to]) => {
        setTeams(t.map(team => ({ ...team, pointsLog: team.pointsLog ?? [] })));
        setActivities(a);
        setTournaments(to);
      })
      .catch((e) => console.error('[load]', e))
      .finally(() => {
        loaded.current = true;
        setIsLoading(false);
      });
  }, []);

  useEffect(() => { if (loaded.current) apiPut('teams', teams); }, [teams]);
  useEffect(() => { if (loaded.current) apiPut('activities', activities); }, [activities]);
  useEffect(() => { if (loaded.current) apiPut('tournaments', tournaments); }, [tournaments]);

  // --- Logic: Teams ---
  const handleCreateTeam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamName || !logoFile) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const newTeam: Team = {
        id: Date.now(),
        name: teamName,
        logo: ev.target?.result as string,
        points: 0,
        members: [],
        pointsLog: [],
      };
      setTeams(prev => [...prev, newTeam]);
      setTeamName('');
      setLogoFile(null);
    };
    reader.readAsDataURL(logoFile);
  };

  const handleDeleteTeam = (id: number) => {
    if (window.confirm("Confirmar exclusão deste time?")) {
      setTeams(prev => prev.filter(t => t.id !== id));
    }
  };

  const handleRequestPoints = (teamId: number, change: number, description: string) => {
    const team = teams.find(t => t.id === teamId);
    if (!team) return;
    setPendingPoints({ team, change, description });
  };

  const handleConfirmPoints = (grantedBy: string, justification: string) => {
    if (!pendingPoints) return;
    const { team, change, description } = pendingPoints;
    const newPoints = Math.max(0, team.points + change);
    const actualChange = newPoints - team.points;
    const entry: PointLogEntry = {
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      change: actualChange,
      total: newPoints,
      source: 'manual',
      description,
      grantedBy,
      justification,
    };
    setTeams(prev => prev.map(t =>
      t.id === team.id
        ? { ...t, points: newPoints, pointsLog: [...(t.pointsLog ?? []), entry] }
        : t
    ));
    setPendingPoints(null);
  };


  const handleOpenMembers = (teamId: number) => {
    setSelectedTeamId(teamId);
    setIsTeamModalOpen(true);
  };

  const handleAddMember = (teamId: number, memberName: string, memberEmail: string) => {
    setTeams(prev => prev.map(t => {
      if (t.id !== teamId) return t;
      return {
        ...t,
        members: [...(t.members || []), { id: crypto.randomUUID(), name: memberName, email: memberEmail }]
      };
    }));
  };

  const handleRemoveMember = (teamId: number, memberId: string) => {
    setTeams(prev => prev.map(t => {
      if (t.id !== teamId) return t;
      return {
        ...t,
        members: (t.members || []).filter(m => m.id !== memberId)
      };
    }));
  };

  const resolveTeamByName = (list: Team[], teamName: string): Team | undefined => {
    const byIndex = /^time\s+(\d+)$/i.exec(teamName);
    if (byIndex) return list[Number.parseInt(byIndex[1], 10) - 1];
    return list.find(t => t.name.toLowerCase() === teamName.toLowerCase());
  };

  const handleImportMembersToTeams = (rows: { name: string; email: string; teamName: string }[]) => {
    setTeams(prev => {
      const updated = [...prev];
      rows.forEach(row => {
        const team = resolveTeamByName(updated, row.teamName);
        if (!team) return;
        const teamIdx = updated.indexOf(team);
        const alreadyExists = team.members.some(m => m.name.toLowerCase() === row.name.toLowerCase());
        if (alreadyExists) return;
        const newMember = { id: crypto.randomUUID(), name: row.name, email: row.email };
        updated[teamIdx] = { ...team, members: [...team.members, newMember] };
      });
      return updated;
    });
  };

  const handleDistributeMembers = async (membersToDistribute: { name: string; email: string }[]) => {
    if (teams.length === 0) {
      alert("Crie pelo menos um time antes de distribuir membros.");
      return;
    }

    const shuffled = [...membersToDistribute].sort(() => 0.5 - Math.random());

    let currentTeams = [...teams];

    for (const member of shuffled) {
      let minTeamIdx = 0;
      for (let i = 1; i < currentTeams.length; i++) {
        if ((currentTeams[i].members?.length || 0) < (currentTeams[minTeamIdx].members?.length || 0)) {
          minTeamIdx = i;
        }
      }

      const targetTeamId = currentTeams[minTeamIdx].id;

      setDistributingMember({ name: member.name, teamId: targetTeamId });
      setHighlightedTeamId(targetTeamId);

      await new Promise(resolve => setTimeout(resolve, 800));

      currentTeams[minTeamIdx] = {
        ...currentTeams[minTeamIdx],
        members: [
          ...(currentTeams[minTeamIdx].members || []),
          { id: crypto.randomUUID(), name: member.name, email: member.email }
        ]
      };

      setTeams([...currentTeams]);
    }

    setDistributingMember(null);
    setHighlightedTeamId(null);
  };

  // --- Logic: Activities ---
  const handleSaveActivity = (activity: Activity) => {
    setActivities(prev => {
      const exists = prev.find(a => a.id === activity.id);
      if (exists) {
        return prev.map(a => a.id === activity.id ? activity : a);
      }
      return [...prev, activity];
    });
    setIsActivityModalOpen(false);
  };

  const handleDeleteActivity = (id: string) => {
    if (window.confirm("Excluir esta atividade?")) {
      setActivities(prev => prev.filter(a => a.id !== id));
      if (activeActivityId === id) setActiveActivityId('');
    }
  };

  const handleEditActivity = (activity: Activity) => {
    setSelectedActivity(activity);
    setIsActivityModalOpen(true);
  };

  const handleCreateActivity = () => {
    setSelectedActivity(null);
    setIsActivityModalOpen(true);
  };

  const buildParticipants = (activity: Activity): TournamentParticipant[] =>
    teams.map(team => ({
      teamId: team.id,
      selectedMemberIds: team.members.map(m => m.id),
      tournamentPoints: 0,
      gamesPlayed: 0,
      status: 'active' as const,
    }));

  const handleImportActivities = (newActivities: Activity[], createTournaments: boolean) => {
    setActivities(prev => [...prev, ...newActivities]);

    if (createTournaments) {
      const newTournaments: Tournament[] = newActivities.map(activity => ({
        id: crypto.randomUUID(),
        name: activity.name,
        type: 'ranking' as const,
        activityId: activity.id,
        participants: buildParticipants(activity),
      }));
      setTournaments(prev => [...prev, ...newTournaments]);
    }
  };

  // --- Logic: Tournaments ---
  const handleSaveTournament = (t: Tournament) => {
    setTournaments(prev => [...prev, t]);
  };
  
  const handleDeleteTournament = (id: string) => {
    if (window.confirm("Excluir este torneio?")) {
      setTournaments(prev => prev.filter(t => t.id !== id));
    }
  };

  const handleUpdateTournamentParticipant = (tournamentId: string, participant: TournamentParticipant) => {
    setTournaments(prev => prev.map(t => {
      if (t.id !== tournamentId) return t;
      return {
        ...t,
        participants: t.participants.map(p => p.teamId === participant.teamId ? participant : p)
      };
    }));
  };

  const handleUpdateTournamentMatches = (tournamentId: string, matches: TournamentMatch[]) => {
    setTournaments(prev => prev.map(t => {
      if (t.id !== tournamentId) return t;
      return { ...t, matches: matches };
    }));
  };

  const handleAddTeamToTournament = (tournamentId: string, teamId: number) => {
    setTournaments(prev => prev.map(t => {
      if (t.id !== tournamentId) return t;
      // Find the team to default members
      const team = teams.find(tm => tm.id === teamId);
      if (!team) return t;
      
      const newParticipant: TournamentParticipant = {
        teamId: teamId,
        selectedMemberIds: team.members.map(m => m.id), // Default all members
        tournamentPoints: 0,
        gamesPlayed: 0,
        status: 'active'
      };
      return { ...t, participants: [...t.participants, newParticipant] };
    }));
  };

  const handleRemoveTeamFromTournament = (tournamentId: string, teamId: number) => {
    setTournaments(prev => prev.map(t => {
      if (t.id !== tournamentId) return t;
      return { ...t, participants: t.participants.filter(p => p.teamId !== teamId) };
    }));
  };

  const handleFinalizeTournament = (tournamentId: string) => {
    const tournament = tournaments.find(t => t.id === tournamentId);
    if (!tournament) return;
    const activity = activities.find(a => a.id === tournament.activityId);

    const pointsByPlacement = (placement: string): number => {
      const rule = activity?.rules.find(r => r.name === placement);
      return rule?.points ?? 0;
    };

    if ((tournament.type === 'elimination' || tournament.type === 'elimination-duo') && tournament.matches) {
      const grandFinal = tournament.matches.find(m => m.roundName === 'Grande Final');
      const thirdPlace = tournament.matches.find(m => m.id === 'm-3rd-0');

      const placements: { teamId: number; place: string }[] = [];

      if (grandFinal?.winnerId) {
        placements.push({ teamId: grandFinal.winnerId, place: '1º lugar' });
        const secondId = grandFinal.teamAId === grandFinal.winnerId ? grandFinal.teamBId : grandFinal.teamAId;
        if (secondId) placements.push({ teamId: secondId, place: '2º lugar' });
      }

      if (thirdPlace?.winnerId) {
        placements.push({ teamId: thirdPlace.winnerId, place: '3º lugar' });
        const fourthId = thirdPlace.teamAId === thirdPlace.winnerId ? thirdPlace.teamBId : thirdPlace.teamAId;
        if (fourthId) placements.push({ teamId: fourthId, place: '4º lugar' });
      }

      if (placements.length > 0) {
        setTeams(prev => prev.map(team => {
          const placement = placements.find(p => p.teamId === team.id);
          if (!placement) return team;
          const pts = pointsByPlacement(placement.place);
          const newPoints = team.points + pts;
          const entry: PointLogEntry = {
            id: crypto.randomUUID(),
            date: new Date().toISOString(),
            change: pts,
            total: newPoints,
            source: 'tournament',
            description: `Torneio: ${tournament.name} — ${placement.place}`,
          };
          return { ...team, points: newPoints, pointsLog: [...(team.pointsLog ?? []), entry] };
        }));
      }
    } else if (tournament.type === 'ranking') {
      setTeams(prev => prev.map(team => {
        const participant = tournament.participants.find(p => p.teamId === team.id);
        if (!participant || participant.tournamentPoints === 0) return team;
        const newPoints = team.points + participant.tournamentPoints;
        const entry: PointLogEntry = {
          id: crypto.randomUUID(),
          date: new Date().toISOString(),
          change: participant.tournamentPoints,
          total: newPoints,
          source: 'tournament',
          description: `Torneio: ${tournament.name}`,
        };
        return { ...team, points: newPoints, pointsLog: [...(team.pointsLog ?? []), entry] };
      }));
    }

    setTournaments(prev => prev.map(t => t.id === tournamentId ? { ...t, finalized: true } : t));
  };

  const handleResetAll = async () => {
    if (!globalThis.confirm('⚠️ Isso vai apagar todos os times e torneios. As atividades serão mantidas. Tem certeza?')) return;
    loaded.current = false;
    await fetch('/api/reset', { method: 'DELETE' });
    setTeams([]);
    setTournaments([]);
    loaded.current = true;
  };

  // Helper
  const selectedTeam = teams.find(t => t.id === selectedTeamId) || null;
  const currentActiveActivity = activities.find(a => a.id === activeActivityId) || null;

  if (isLoading) {
    return (
      <div className="flex w-full h-full bg-darkBg items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-[0_0_20px_rgba(0,199,60,0.3)] animate-pulse">
            <i className="fas fa-cube text-black text-xl"></i>
          </div>
          <p className="text-gray-500 text-sm">Carregando dados...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full h-full bg-darkBg text-white font-sans selection:bg-primary selection:text-black">
      
      {/* Sidebar Navigation */}
      <aside className="w-20 lg:w-64 bg-black border-r border-darkBorder flex flex-col shrink-0 transition-all z-20">
        <div className="p-4 flex items-center justify-center">
          <img src="/mtc.png" alt="MTC Logo" className="w-full h-auto max-h-16 object-contain" />
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-4">
          <SidebarItem 
            icon="fa-users" 
            label="Times" 
            isActive={activeTab === 'create-team'} 
            onClick={() => setActiveTab('create-team')} 
          />
          <SidebarItem 
            icon="fa-tasks" 
            label="Atividades" 
            isActive={activeTab === 'activities'} 
            onClick={() => setActiveTab('activities')} 
          />
          <SidebarItem 
            icon="fa-sitemap" 
            label="Torneios" 
            isActive={activeTab === 'tournaments'} 
            onClick={() => setActiveTab('tournaments')} 
          />
          <SidebarItem 
            icon="fa-trophy" 
            label="Pontuação" 
            isActive={activeTab === 'manage-points'} 
            onClick={() => setActiveTab('manage-points')} 
          />
          <SidebarItem 
            icon="fa-chart-pie" 
            label="Dashboard" 
            isActive={activeTab === 'dashboards'} 
            onClick={() => setActiveTab('dashboards')} 
          />
        </nav>

        <div className="p-4 border-t border-darkBorder flex flex-col gap-3">
          <div className="hidden lg:flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center border border-white/20">
              <i className="fas fa-user text-xs text-gray-400"></i>
            </div>
            <div className="text-xs">
              <p className="text-white font-medium">Admin</p>
              <p className="text-primary text-[10px] uppercase font-bold tracking-wider">Online</p>
            </div>
          </div>
          <button
            onClick={handleResetAll}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-[10px] font-bold uppercase tracking-wider text-red-400 hover:text-red-300 hover:bg-red-500/10 border border-red-500/20 hover:border-red-500/40 transition-all"
            title="Zerar todos os dados"
          >
            <i className="fas fa-trash-alt"></i>
            <span className="hidden lg:inline">Zerar Dados</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative bg-darkBg">
        
        {/* Background Ambient Light */}
        <div className="absolute top-0 left-0 w-full h-96 bg-primary/5 blur-[100px] pointer-events-none"></div>

        {/* Tab 1: Teams Grid */}
        {activeTab === 'create-team' && (
          <section className="h-full overflow-y-auto custom-scroll p-4 lg:p-8 relative z-10">
            <div className="max-w-6xl mx-auto">
              
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                <div>
                  <h2 className="text-3xl font-bold text-white mb-1">Gerenciar Times</h2>
                  <p className="text-gray-500 text-sm">Cadastre as equipes e organize os participantes.</p>
                </div>
                <div className="flex gap-2 flex-wrap justify-end">
                  <button
                    onClick={() => setIsImportMembersToTeamsOpen(true)}
                    className="bg-primary/10 hover:bg-primary/20 text-primary border border-primary/30 font-bold py-3 px-5 rounded-lg transition-all uppercase text-xs tracking-wider flex items-center gap-2"
                  >
                    <i className="fas fa-file-import"></i> Importar por Time
                  </button>
                  <button
                    onClick={() => setIsImportModalOpen(true)}
                    className="bg-white/5 hover:bg-white/10 text-white font-bold py-3 px-5 rounded-lg shadow-lg transition-all uppercase text-xs tracking-wider flex items-center gap-2"
                  >
                    <i className="fas fa-random"></i> Distribuir Aleatório
                  </button>
                </div>
              </div>

              {/* Create Team Card */}
              <div className="glass-panel p-6 rounded-2xl mb-10 shadow-lg">
                 <form onSubmit={handleCreateTeam} className="flex flex-col md:flex-row gap-5 items-end">
                  <div className="flex-1 w-full">
                    <label className="block text-xs font-bold text-gray-400 mb-2 uppercase tracking-wider">Nome do Time</label>
                    <input 
                      type="text" 
                      required 
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      className="w-full bg-white/5 border border-darkBorder text-white text-sm rounded-lg focus:ring-1 focus:ring-primary focus:border-primary block p-3 outline-none transition-all placeholder-gray-400"
                      placeholder="Ex: Dev Squad" 
                    />
                  </div>
                  <div className="flex-1 w-full">
                    <label className="block text-xs font-bold text-gray-400 mb-2 uppercase tracking-wider">Logo</label>
                    <input 
                      type="file" 
                      accept=".jpeg, .jpg, .png" 
                      required 
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setLogoFile(e.target.files[0]);
                        }
                      }}
                      className="block w-full text-sm text-gray-400 file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-gray-800 file:text-primary hover:file:bg-gray-700 cursor-pointer"
                    />
                  </div>
                  <button type="submit" className="w-full md:w-auto bg-primary hover:bg-primaryDark text-black font-bold py-3 px-8 rounded-lg shadow-[0_0_15px_rgba(0,199,60,0.4)] transition-all transform hover:scale-105 active:scale-95 uppercase text-xs tracking-wider">
                    <i className="fas fa-plus mr-2"></i> Criar
                  </button>
                </form>
              </div>

              {/* Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {teams.map(team => (
                  <div key={team.id} className={`group relative bg-darkSurface rounded-2xl border transition-all duration-300 overflow-hidden flex flex-col ${highlightedTeamId === team.id ? 'border-primary shadow-[0_0_30px_rgba(0,199,60,0.6)] scale-105 z-50' : 'border-darkBorder hover:border-primary/50 hover:shadow-[0_0_20px_rgba(0,199,60,0.15)]'}`}>
                    
                    <div className="p-6 flex flex-col items-center flex-1 cursor-pointer z-10" onClick={() => handleOpenMembers(team.id)}>
                      <div className="relative mb-4">
                        <div className="absolute -inset-2 bg-primary/20 rounded-full blur-md opacity-0 group-hover:opacity-100 transition duration-500"></div>
                        <img src={team.logo} alt={team.name} className="relative w-20 h-20 rounded-full object-cover border-2 border-darkBorder bg-black group-hover:border-primary transition-colors duration-300" />
                      </div>
                      
                      <h3 className="font-bold text-lg text-white uppercase tracking-wide text-center mb-1 group-hover:text-primary transition-colors">{team.name}</h3>
                      <div className="flex items-center gap-2 mb-4">
                        <span className="px-3 py-1 rounded text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                          {team.points} PTS
                        </span>
                      </div>
                      
                      <div className="mt-auto w-full pt-4 border-t border-white/5 flex justify-center">
                         <div className="text-xs text-gray-500 group-hover:text-white transition-colors flex items-center gap-2">
                           <i className="fas fa-users"></i>
                           <span>{team.members.length} Integrantes</span>
                           <i className="fas fa-arrow-right text-[10px] opacity-0 group-hover:opacity-100 transform translate-x-[-5px] group-hover:translate-x-0 transition-all text-primary"></i>
                         </div>
                      </div>
                    </div>

                    <button 
                      onClick={(e) => { e.stopPropagation(); handleDeleteTeam(team.id); }} 
                      className="absolute top-3 right-3 text-gray-600 hover:text-red-500 bg-black/50 hover:bg-black p-2 rounded-lg transition-all z-20 opacity-0 group-hover:opacity-100"
                    >
                      <i className="fas fa-trash-alt"></i>
                    </button>
                  </div>
                ))}
                
                {teams.length === 0 && (
                  <div className="col-span-full flex flex-col items-center justify-center py-20 text-gray-600 border border-dashed border-darkBorder rounded-2xl bg-white/5">
                    <i className="fas fa-code-branch text-5xl mb-4 opacity-20"></i>
                    <p className="font-medium text-gray-500">Nenhum time cadastrado.</p>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Tab 2: Activities */}
        {activeTab === 'activities' && (
          <section className="h-full overflow-y-auto custom-scroll p-4 lg:p-8 relative z-10">
            <div className="max-w-6xl mx-auto">
              <div className="flex justify-between items-center mb-8">
                <div>
                  <h2 className="text-3xl font-bold text-white mb-1">Atividades & Desafios</h2>
                  <p className="text-gray-500 text-sm">Configure os torneios e suas regras de pontuação.</p>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => setIsImportActivitiesModalOpen(true)}
                    className="bg-white/5 hover:bg-white/10 text-white font-bold py-3 px-6 rounded-lg shadow-lg transition-all uppercase text-xs tracking-wider flex items-center gap-2"
                  >
                    <i className="fas fa-file-import"></i> Importar
                  </button>
                  <button
                    onClick={handleCreateActivity}
                    className="bg-primary hover:bg-primaryDark text-black font-bold py-3 px-6 rounded-lg shadow-lg transition-all uppercase text-xs tracking-wider flex items-center gap-2"
                  >
                    <i className="fas fa-plus"></i> Nova Atividade
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {activities.map(activity => (
                  <div key={activity.id} className="bg-darkSurface border border-darkBorder rounded-2xl p-6 hover:border-primary/50 transition-all group">
                    <div className="flex justify-between items-start mb-4">
                      <div className="w-12 h-12 rounded-lg bg-black flex items-center justify-center border border-gray-800 group-hover:border-primary/50 transition-colors">
                        <i className="fas fa-gamepad text-primary text-xl"></i>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => handleEditActivity(activity)} className="text-gray-500 hover:text-white p-2">
                          <i className="fas fa-pen"></i>
                        </button>
                        <button onClick={() => handleDeleteActivity(activity.id)} className="text-gray-500 hover:text-red-500 p-2">
                          <i className="fas fa-trash"></i>
                        </button>
                      </div>
                    </div>
                    
                    <h3 className="text-xl font-bold text-white mb-2">{activity.name}</h3>
                    <div className="text-sm text-gray-500 mb-4">{activity.rules.length} Regras de pontuação</div>
                    
                    <div className="flex flex-wrap gap-2">
                      {activity.rules.map(rule => (
                        <span key={rule.id} className="text-xs bg-white/5 text-gray-300 px-2 py-1 rounded border border-white/10">
                          {rule.name}: <strong className={rule.points >= 0 ? 'text-primary' : 'text-red-500'}>{rule.points > 0 ? '+' : ''}{rule.points}</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                ))}

                {activities.length === 0 && (
                  <div className="col-span-full text-center py-20 text-gray-600 border border-dashed border-darkBorder rounded-2xl bg-white/5">
                    <i className="fas fa-clipboard-list text-5xl mb-4 opacity-20"></i>
                    <p className="font-medium text-gray-500">Nenhuma atividade criada.</p>
                    <button onClick={handleCreateActivity} className="mt-4 text-primary text-sm font-bold hover:underline">Criar a primeira</button>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Tab 3: Tournaments (NEW) */}
        {activeTab === 'tournaments' && (
          <section className="h-full overflow-hidden p-4 lg:p-8 relative z-10">
             <div className="max-w-6xl mx-auto h-full">
               <TournamentList 
                 tournaments={tournaments}
                 activities={activities}
                 teams={teams}
                 onSaveTournament={handleSaveTournament}
                 onDeleteTournament={handleDeleteTournament}
                 onUpdateParticipant={handleUpdateTournamentParticipant}
                 onAddTeam={handleAddTeamToTournament}
                 onRemoveTeam={handleRemoveTeamFromTournament}
                 onUpdateTournamentMatches={handleUpdateTournamentMatches}
               onFinalizeTournament={handleFinalizeTournament}
               />
             </div>
          </section>
        )}

        {/* Tab 4: Manage Points */}
        {activeTab === 'manage-points' && (
          <section className="h-full overflow-y-auto custom-scroll p-4 lg:p-8 relative z-10">
            <div className="max-w-5xl mx-auto">
              <div className="mb-6 pb-6 border-b border-darkBorder flex flex-col md:flex-row justify-between items-end md:items-center gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-white">Pontuação</h2>
                  <p className="text-gray-500 text-sm">Selecione uma atividade para pontuar os times.</p>
                </div>

                {/* Activity Selector */}
                <div className="w-full md:w-64">
                   <label className="block text-xs font-bold text-gray-500 mb-2 uppercase tracking-wide">Atividade Atual</label>
                   <div className="relative">
                     <select 
                       value={activeActivityId} 
                       onChange={(e) => setActiveActivityId(e.target.value)}
                       className="w-full bg-zinc-900 border border-darkBorder text-white text-sm rounded-lg focus:ring-1 focus:ring-primary focus:border-primary block p-3 outline-none appearance-none cursor-pointer"
                     >
                       <option value="">Selecione uma atividade...</option>
                       {activities.map(act => (
                         <option key={act.id} value={act.id}>{act.name}</option>
                       ))}
                     </select>
                     <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none text-primary">
                        <i className="fas fa-chevron-down text-xs"></i>
                     </div>
                   </div>
                </div>
              </div>
              
              <div className="space-y-3">
                {teams.map(team => (
                  <PointsRow
                    key={team.id}
                    team={team}
                    activeActivity={currentActiveActivity}
                    onRequestPoints={handleRequestPoints}
                  />
                ))}
                {teams.length === 0 && (
                  <div className="text-center text-gray-600 mt-20">
                    Cadastre times para gerenciar pontos.
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Tab 5: Dashboard */}
        {activeTab === 'dashboards' && (
          <Dashboard teams={teams} />
        )}
        
        {/* Distribution Animation Overlay */}
        {distributingMember && (
          <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none bg-black/40 backdrop-blur-sm transition-all">
            <div className="bg-darkSurface border-2 border-primary p-8 rounded-2xl shadow-[0_0_50px_rgba(0,199,60,0.4)] flex flex-col items-center animate-bounce">
              <i className="fas fa-random text-4xl text-primary mb-4"></i>
              <h3 className="text-2xl font-bold text-white mb-2">Sorteando...</h3>
              <p className="text-3xl text-primary font-black uppercase tracking-widest">{distributingMember.name}</p>
              <p className="text-gray-400 mt-4">Indo para: <span className="text-white font-bold">{teams.find(t => t.id === distributingMember.teamId)?.name}</span></p>
            </div>
          </div>
        )}
      </main>

      {/* Modals */}
      <TeamMemberModal 
        isOpen={isTeamModalOpen}
        team={selectedTeam}
        onClose={() => setIsTeamModalOpen(false)}
        onAddMember={handleAddMember}
        onRemoveMember={handleRemoveMember}
      />

      <ActivityModal 
        isOpen={isActivityModalOpen}
        activity={selectedActivity}
        onClose={() => setIsActivityModalOpen(false)}
        onSave={handleSaveActivity}
      />

      <ImportMembersModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onDistribute={handleDistributeMembers}
      />

      <ImportActivitiesModal
        isOpen={isImportActivitiesModalOpen}
        onClose={() => setIsImportActivitiesModalOpen(false)}
        teams={teams}
        onImport={handleImportActivities}
      />

      <ImportMembersToTeamsModal
        isOpen={isImportMembersToTeamsOpen}
        teams={teams}
        onClose={() => setIsImportMembersToTeamsOpen(false)}
        onImport={handleImportMembersToTeams}
      />

      <PointsConfirmModal
        action={pendingPoints}
        onConfirm={handleConfirmPoints}
        onCancel={() => setPendingPoints(null)}
      />
    </div>
  );
};

export default App;