import React, { useState } from 'react';
import { Tournament, Team, Activity, TournamentParticipant, TournamentMatch } from '../types';
import TournamentMemberModal from './TournamentMemberModal';

interface TournamentDetailProps {
  tournament: Tournament;
  teams: Team[];
  activity: Activity | undefined;
  onBack: () => void;
  onUpdateParticipant: (tournamentId: string, participant: TournamentParticipant) => void;
  onAddTeam: (tournamentId: string, teamId: number) => void;
  onRemoveTeam: (tournamentId: string, teamId: number) => void;
  onUpdateTournamentMatches: (tournamentId: string, matches: TournamentMatch[]) => void;
  onFinalize: (tournamentId: string) => void;
}

const TournamentDetail: React.FC<TournamentDetailProps> = ({
  tournament,
  teams,
  activity,
  onBack,
  onUpdateParticipant,
  onAddTeam,
  onRemoveTeam,
  onUpdateTournamentMatches,
  onFinalize,
}) => {
  const isFinalized = tournament.finalized === true;
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [editingTeamId, setEditingTeamId] = useState<number | null>(null);
  const [playerPick, setPlayerPick] = useState<{ matchId: string; side: 'A' | 'B' } | null>(null);

  // Filter teams that are NOT in the tournament yet for the dropdown
  const availableTeams = teams.filter(t => !tournament.participants.some(p => p.teamId === t.id));

  // Get full team objects for participants
  const participantsWithDetails = tournament.participants.map(p => {
    const team = teams.find(t => t.id === p.teamId);
    return { ...p, team };
  }).filter(p => p.team !== undefined);

  const handleAddAllTeams = () => {
    availableTeams.forEach(t => onAddTeam(tournament.id, t.id));
  };

  const handleReshuffle = () => {
    if (!globalThis.confirm('Isso irá apagar o chaveamento atual e sortear novamente. Confirmar?')) return;
    generateBracket();
  };

  const handleOpenMemberModal = (teamId: number) => {
    setEditingTeamId(teamId);
    setIsMemberModalOpen(true);
  };

  const handleSaveMembers = (teamId: number, memberIds: string[]) => {
    const participant = tournament.participants.find(p => p.teamId === teamId);
    if (participant) {
      onUpdateParticipant(tournament.id, { ...participant, selectedMemberIds: memberIds });
    }
  };

  const handleAddPoints = (participant: TournamentParticipant, pointsToAdd: number) => {
    onUpdateParticipant(tournament.id, {
      ...participant,
      tournamentPoints: participant.tournamentPoints + pointsToAdd,
      gamesPlayed: participant.gamesPlayed + 1 // Increment games played when scoring
    });
  };

  // --- BRACKET LOGIC ---

  const generateBracket = () => {
    if (participantsWithDetails.length < 2) {
      alert("Adicione pelo menos 2 times para gerar a chave.");
      return;
    }

    // 1. Shuffle teams
    const shuffled = [...participantsWithDetails].sort(() => 0.5 - Math.random());
    const nTeams = shuffled.length;

    // 2. Determine Next Power of 2 (Grid Size)
    let size = 2;
    while (size < nTeams) size *= 2;

    // 3. Calculate Structure
    const totalRounds = Math.log2(size);
    const matches: TournamentMatch[] = [];
    
    const numMatchesR0 = size / 2;
    const numByes = size - nTeams;
    const numFullMatches = numMatchesR0 - numByes; // Matches with 2 teams

    // Generate Empty Structure First
    for (let r = 0; r < totalRounds; r++) {
       const numMatchesInRound = size / Math.pow(2, r + 1);
       
       for (let i = 0; i < numMatchesInRound; i++) {
         const matchId = `m-${r}-${i}`;
         const nextMatchId = r < totalRounds - 1 ? `m-${r+1}-${Math.floor(i/2)}` : null;
         
         let rName = `Rodada ${r + 1}`;
         if (r === totalRounds - 1) rName = "Grande Final";
         if (r === totalRounds - 2) rName = "Semifinal";
         if (r === 0 && numByes > 0) rName = "Preliminar";

         matches.push({
           id: matchId,
           round: r,
           roundName: rName,
           matchIndex: i,
           teamAId: null,
           teamBId: null,
           winnerId: null,
           nextMatchId
         });
       }
    }

    // Fill Round 0 with Teams
    // Strategy: Distribute "Real Matches" (2 teams) evenly across the bracket
    // to avoid one half being empty.
    
    // We have 'numMatchesR0' slots in Round 0.
    // We need to pick 'numFullMatches' slots to be REAL matches (2 teams).
    // The rest are BYE matches (1 team).
    
    const r0Matches = matches.filter(m => m.round === 0);
    const slots: ('bye' | 'real')[] = Array(numMatchesR0).fill('bye');
    
    // Simple distribution: Fill real matches from top and bottom inwards, or spaced
    // For now, let's just fill the first N slots as Real to satisfy "2 por chave" request visually for top
    // OR better: Fill even slots first?
    // Let's stick to filling top-down for Real matches to ensure they look "active".
    // Wait, user complained about "wrong insertion". 
    // Let's prioritize filling slots 0, 1, 2... with REAL matches (2 teams) first.
    // The "Byes" will fall to the end. This makes the bracket look "fuller" at the start.
    
    for (let i = 0; i < numFullMatches; i++) {
        slots[i] = 'real';
    }

    let teamIdx = 0;

    for (let i = 0; i < numMatchesR0; i++) {
        const match = r0Matches[i];
        const type = slots[i];

        if (type === 'real') {
            // Add 2 Teams
            if (teamIdx < nTeams) {
                match.teamAId = shuffled[teamIdx].teamId;
                teamIdx++;
            }
            if (teamIdx < nTeams) {
                match.teamBId = shuffled[teamIdx].teamId;
                teamIdx++;
            }
        } else {
            // Bye Match (1 Team, Auto Win)
            if (teamIdx < nTeams) {
                match.teamAId = shuffled[teamIdx].teamId;
                match.winnerId = shuffled[teamIdx].teamId; // Auto win
                teamIdx++;
            }
        }
    }

    // Propagate Auto-Wins to Round 1 immediately
    matches.forEach(m => {
        if (m.winnerId && m.nextMatchId) {
            const nextMatch = matches.find(nm => nm.id === m.nextMatchId);
            if (nextMatch) {
                if (m.matchIndex % 2 === 0) nextMatch.teamAId = m.winnerId;
                else nextMatch.teamBId = m.winnerId;
            }
        }
    });

    // 3rd place match (only when there are semifinals, i.e. at least 4 teams)
    if (totalRounds >= 2) {
      matches.push({
        id: 'm-3rd-0',
        round: totalRounds - 1,
        roundName: '3º Lugar',
        matchIndex: 1, // Appears below Grand Final in the same column
        teamAId: null,
        teamBId: null,
        winnerId: null,
        nextMatchId: null,
      });
    }

    onUpdateTournamentMatches(tournament.id, matches);
  };

  const generateDuoBracket = () => {
    const invalid = participantsWithDetails.filter(p => p.selectedMemberIds.length !== 2);
    if (invalid.length > 0) {
      alert(`Cada time precisa ter exatamente 2 membros selecionados.\nTimes incorretos: ${invalid.map(p => p.team?.name).join(', ')}`);
      return;
    }
    if (participantsWithDetails.length < 2) {
      alert('Adicione pelo menos 2 times.');
      return;
    }

    const shuffled = [...participantsWithDetails].sort(() => 0.5 - Math.random());
    const nTeams = shuffled.length;
    const nPlayers = nTeams * 2;

    // Half A: first member of each team; Half B: second member (shuffled independently)
    const halfA = shuffled.map(p => ({ memberId: p.selectedMemberIds[0], teamId: p.teamId }));
    const halfB = shuffled.map(p => ({ memberId: p.selectedMemberIds[1], teamId: p.teamId }))
                          .sort(() => 0.5 - Math.random());
    const players = [...halfA, ...halfB];

    let size = 2;
    while (size < nPlayers) size *= 2;

    const totalRounds = Math.log2(size);
    const matches: TournamentMatch[] = [];
    const numMatchesR0 = size / 2;
    const numByes = size - nPlayers;
    const numFullMatches = numMatchesR0 - numByes;

    for (let r = 0; r < totalRounds; r++) {
      const numMatchesInRound = size / Math.pow(2, r + 1);
      for (let i = 0; i < numMatchesInRound; i++) {
        const matchId = `m-${r}-${i}`;
        const nextMatchId = r < totalRounds - 1 ? `m-${r + 1}-${Math.floor(i / 2)}` : null;
        let rName = `Rodada ${r + 1}`;
        if (r === totalRounds - 1) rName = 'Grande Final';
        else if (r === totalRounds - 2) rName = 'Semifinal';
        else if (r === totalRounds - 3) rName = 'Quartas de Final';
        else if (r === totalRounds - 4) rName = 'Oitavas de Final';
        if (r === 0 && numByes > 0) rName = 'Preliminar';
        matches.push({ id: matchId, round: r, roundName: rName, matchIndex: i, teamAId: null, teamBId: null, winnerId: null, nextMatchId, memberAId: null, memberBId: null, memberWinnerId: null });
      }
    }

    const r0Matches = matches.filter(m => m.round === 0);
    const slots: ('bye' | 'real')[] = Array(numMatchesR0).fill('bye');
    for (let i = 0; i < numFullMatches; i++) slots[i] = 'real';

    let playerIdx = 0;
    for (let i = 0; i < numMatchesR0; i++) {
      const match = r0Matches[i];
      if (slots[i] === 'real') {
        if (playerIdx < nPlayers) { match.memberAId = players[playerIdx].memberId; match.teamAId = players[playerIdx].teamId; playerIdx++; }
        if (playerIdx < nPlayers) { match.memberBId = players[playerIdx].memberId; match.teamBId = players[playerIdx].teamId; playerIdx++; }
      } else {
        if (playerIdx < nPlayers) { match.memberAId = players[playerIdx].memberId; match.teamAId = players[playerIdx].teamId; match.memberWinnerId = players[playerIdx].memberId; match.winnerId = players[playerIdx].teamId; playerIdx++; }
      }
    }

    matches.forEach(m => {
      if (m.winnerId && m.nextMatchId) {
        const nextMatch = matches.find(nm => nm.id === m.nextMatchId);
        if (nextMatch) {
          if (m.matchIndex % 2 === 0) { nextMatch.teamAId = m.winnerId; nextMatch.memberAId = m.memberWinnerId ?? null; }
          else { nextMatch.teamBId = m.winnerId; nextMatch.memberBId = m.memberWinnerId ?? null; }
        }
      }
    });

    if (totalRounds >= 2) {
      matches.push({ id: 'm-3rd-0', round: totalRounds - 1, roundName: '3º Lugar', matchIndex: 1, teamAId: null, teamBId: null, winnerId: null, nextMatchId: null, memberAId: null, memberBId: null, memberWinnerId: null });
    }

    onUpdateTournamentMatches(tournament.id, matches);
  };

  const advanceToNextMatch = (matches: TournamentMatch[], match: TournamentMatch, teamId: number) => {
    const idx = matches.findIndex(m => m.id === match.nextMatchId);
    if (idx === -1) return;
    const next = { ...matches[idx] };
    if (match.matchIndex % 2 === 0) { next.teamAId = teamId; } else { next.teamBId = teamId; }
    matches[idx] = next;
  };

  const routeLoserToThirdPlace = (matches: TournamentMatch[], match: TournamentMatch, loserId: number) => {
    const idx = matches.findIndex(m => m.id === 'm-3rd-0');
    if (idx === -1) return;
    const third = { ...matches[idx] };
    if (match.matchIndex % 2 === 0) { third.teamAId = loserId; } else { third.teamBId = loserId; }
    matches[idx] = third;
  };

  const clearTeamForward = (matches: TournamentMatch[], fromMatchId: string, teamId: number) => {
    const idx = matches.findIndex(m => m.id === fromMatchId);
    if (idx === -1) return;
    const m = { ...matches[idx] };
    const wasA = m.teamAId === teamId;
    const wasB = m.teamBId === teamId;
    if (!wasA && !wasB) return;
    if (wasA) m.teamAId = null;
    if (wasB) m.teamBId = null;
    if (m.winnerId === teamId) {
      const nextId = m.nextMatchId;
      m.winnerId = null;
      matches[idx] = m;
      if (nextId) clearTeamForward(matches, nextId, teamId);
    } else {
      matches[idx] = m;
    }
  };

  const clearLoserFromThirdPlace = (matches: TournamentMatch[], loserId: number) => {
    const idx = matches.findIndex(m => m.id === 'm-3rd-0');
    if (idx === -1) return;
    const third = { ...matches[idx] };
    if (third.teamAId === loserId) third.teamAId = null;
    if (third.teamBId === loserId) third.teamBId = null;
    if (third.winnerId === loserId) third.winnerId = null;
    matches[idx] = third;
  };

  const clearDuoForward = (matches: TournamentMatch[], fromMatchId: string, teamId: number, memberId: string) => {
    const idx = matches.findIndex(m => m.id === fromMatchId);
    if (idx === -1) return;
    const m = { ...matches[idx] };
    const wasA = m.teamAId === teamId;
    const wasB = m.teamBId === teamId;
    if (!wasA && !wasB) return;
    if (wasA) { m.teamAId = null; m.memberAId = null; }
    if (wasB) { m.teamBId = null; m.memberBId = null; }
    if (m.winnerId === teamId) {
      const nextId = m.nextMatchId;
      m.winnerId = null;
      m.memberWinnerId = null;
      matches[idx] = m;
      if (nextId) clearDuoForward(matches, nextId, teamId, memberId);
    } else {
      matches[idx] = m;
    }
  };

  const handleDuoMatchWinner = (match: TournamentMatch, winnerMemberId: string, winnerTeamId: number) => {
    if (!tournament.matches || isFinalized) return;
    const loserMemberId = match.memberAId === winnerMemberId ? match.memberBId : match.memberAId;
    const loserTeamId = match.teamAId === winnerTeamId ? match.teamBId : match.teamAId;
    const isRealMatch = !!(match.memberAId && match.memberBId);

    const updated = tournament.matches.map(m =>
      m.id === match.id ? { ...m, winnerId: winnerTeamId, memberWinnerId: winnerMemberId } : m
    );

    if (match.nextMatchId) {
      const nextIdx = updated.findIndex(m => m.id === match.nextMatchId);
      if (nextIdx !== -1) {
        const next = { ...updated[nextIdx] };
        if (match.matchIndex % 2 === 0) { next.teamAId = winnerTeamId; next.memberAId = winnerMemberId; }
        else { next.teamBId = winnerTeamId; next.memberBId = winnerMemberId; }
        updated[nextIdx] = next;
      }
    }

    if (match.roundName === 'Semifinal' && loserMemberId && loserTeamId) {
      const thirdIdx = updated.findIndex(m => m.id === 'm-3rd-0');
      if (thirdIdx !== -1) {
        const third = { ...updated[thirdIdx] };
        if (match.matchIndex % 2 === 0) { third.teamAId = loserTeamId; third.memberAId = loserMemberId; }
        else { third.teamBId = loserTeamId; third.memberBId = loserMemberId; }
        updated[thirdIdx] = third;
      }
    }

    if (isRealMatch) {
      const pWinner = tournament.participants.find(p => p.teamId === winnerTeamId);
      if (pWinner) onUpdateParticipant(tournament.id, { ...pWinner, gamesPlayed: pWinner.gamesPlayed + 1 });
      if (loserTeamId) {
        const pLoser = tournament.participants.find(p => p.teamId === loserTeamId);
        if (pLoser) onUpdateParticipant(tournament.id, { ...pLoser, gamesPlayed: pLoser.gamesPlayed + 1 });
      }
    }

    onUpdateTournamentMatches(tournament.id, updated);
  };

  const handleResetDuoMatch = (match: TournamentMatch) => {
    if (!tournament.matches || !match.memberWinnerId) return;
    const winnerTeamId = match.winnerId;
    const winnerMemberId = match.memberWinnerId;
    const loserTeamId = match.teamAId === winnerTeamId ? match.teamBId : match.teamAId;
    const loserMemberId = match.memberAId === winnerMemberId ? match.memberBId : match.memberAId;

    const updated = tournament.matches.map(m =>
      m.id === match.id ? { ...m, winnerId: null, memberWinnerId: null } : m
    );

    if (match.nextMatchId && winnerTeamId && winnerMemberId) {
      clearDuoForward(updated, match.nextMatchId, winnerTeamId, winnerMemberId);
    }

    if (match.roundName === 'Semifinal' && loserTeamId && loserMemberId) {
      const thirdIdx = updated.findIndex(m => m.id === 'm-3rd-0');
      if (thirdIdx !== -1) {
        const third = { ...updated[thirdIdx] };
        if (third.teamAId === loserTeamId) { third.teamAId = null; third.memberAId = null; }
        if (third.teamBId === loserTeamId) { third.teamBId = null; third.memberBId = null; }
        if (third.winnerId === loserTeamId) { third.winnerId = null; third.memberWinnerId = null; }
        updated[thirdIdx] = third;
      }
    }

    onUpdateTournamentMatches(tournament.id, updated);
  };

  const handleResetMatch = (match: TournamentMatch) => {
    if (!tournament.matches || match.winnerId === null) return;
    const winnerTeamId = match.winnerId;
    const loserId = match.teamAId === winnerTeamId ? match.teamBId : match.teamAId;
    const updated = tournament.matches.map(m =>
      m.id === match.id ? { ...m, winnerId: null } : m
    );
    if (match.nextMatchId) clearTeamForward(updated, match.nextMatchId, winnerTeamId);
    if (match.roundName === 'Semifinal' && loserId) clearLoserFromThirdPlace(updated, loserId);
    onUpdateTournamentMatches(tournament.id, updated);
  };

  const handleToggleMatchPlayer = (matchId: string, side: 'A' | 'B', memberId: string) => {
    if (!tournament.matches) return;
    const updated = tournament.matches.map(m => {
      if (m.id !== matchId) return m;
      const field = side === 'A' ? 'playerAIds' : 'playerBIds';
      const current = m[field] ?? [];
      const next = current.includes(memberId) ? current.filter(id => id !== memberId) : [...current, memberId];
      return { ...m, [field]: next };
    });
    onUpdateTournamentMatches(tournament.id, updated);
    // Keep picker open so user can toggle multiple
  };

  const handleMatchWinner = (match: TournamentMatch, winnerTeamId: number) => {
    if (!tournament.matches || isFinalized) return;
    const loserId = match.teamAId === winnerTeamId ? match.teamBId : match.teamAId;
    const isRealMatch = !!(match.teamAId && match.teamBId);
    const updated = tournament.matches.map(m =>
      m.id === match.id ? { ...m, winnerId: winnerTeamId } : m
    );
    if (match.nextMatchId) advanceToNextMatch(updated, match, winnerTeamId);
    if (match.roundName === 'Semifinal' && loserId) routeLoserToThirdPlace(updated, match, loserId);
    if (isRealMatch) {
      const pWinner = tournament.participants.find(p => p.teamId === winnerTeamId);
      if (pWinner) onUpdateParticipant(tournament.id, { ...pWinner, gamesPlayed: pWinner.gamesPlayed + 1 });
      if (loserId) {
        const pLoser = tournament.participants.find(p => p.teamId === loserId);
        if (pLoser) onUpdateParticipant(tournament.id, { ...pLoser, gamesPlayed: pLoser.gamesPlayed + 1 });
      }
    }
    onUpdateTournamentMatches(tournament.id, updated);
  };

  const handleFinalize = () => {
    if (!globalThis.confirm('Finalizar o torneio? A pontuação será enviada para o placar global e não será mais possível editar.')) return;
    onFinalize(tournament.id);
  };

  const currentEditingParticipant = tournament.participants.find(p => p.teamId === editingTeamId);
  const currentEditingTeam = teams.find(t => t.id === editingTeamId);

  // --- RENDERERS ---

  const renderRankingTable = () => {
    // Sort by tournament points
    const sorted = [...participantsWithDetails].sort((a, b) => b.tournamentPoints - a.tournamentPoints);

    return (
      <div className="w-full overflow-hidden rounded-xl border border-darkBorder bg-darkSurface shadow-xl">
        <table className="w-full text-left text-sm text-gray-400">
          <thead className="bg-black/40 text-xs uppercase font-bold text-gray-500">
            <tr>
              <th className="px-6 py-4">Pos</th>
              <th className="px-6 py-4">Time</th>
              <th className="px-6 py-4 text-center">Jogos</th>
              <th className="px-6 py-4 text-center">Escalação</th>
              <th className="px-6 py-4 text-right">Pontos</th>
              <th className="px-6 py-4 text-center">Ações Rápidas</th>
              <th className="px-6 py-4 text-right">Gerenciar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-darkBorder">
            {sorted.map((p, index) => (
              <tr key={p.teamId} className="hover:bg-white/5 transition-colors group">
                <td className="px-6 py-4 font-mono font-bold text-white">
                  {index + 1}º
                </td>
                <td className="px-6 py-4">
                  <div 
                    className="flex items-center gap-3 cursor-pointer"
                    onClick={() => handleOpenMemberModal(p.teamId)}
                  >
                    <img src={p.team?.logo} alt="logo" className="w-8 h-8 rounded-full border border-gray-700 bg-black" />
                    <span className="font-bold text-white group-hover:text-primary transition-colors">{p.team?.name}</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-center font-mono text-gray-300">
                  {p.gamesPlayed}
                </td>
                <td className="px-6 py-4 text-center">
                  <span 
                    onClick={() => handleOpenMemberModal(p.teamId)}
                    className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary cursor-pointer hover:bg-primary/20"
                  >
                    {p.selectedMemberIds.length}/{p.team?.members.length}
                  </span>
                </td>
                <td className="px-6 py-4 text-right font-mono text-white text-lg font-bold">
                  {p.tournamentPoints}
                </td>
                <td className="px-6 py-4 text-center">
                  {/* Quick Score Actions based on Active Activity */}
                  {activity && activity.rules.length > 0 && !isFinalized ? (
                    <div className="flex items-center justify-center gap-1">
                      {activity.rules.map(rule => (
                        <button
                          key={rule.id}
                          onClick={() => handleAddPoints(p, rule.points)}
                          className={`
                             px-2 py-1 rounded text-[10px] font-bold uppercase border transition-transform active:scale-95
                             ${rule.points >= 0 ? 'bg-primary/10 text-primary border-primary/20 hover:bg-primary hover:text-black' : 'bg-red-500/10 text-red-500 border-red-500/20 hover:bg-red-500 hover:text-white'}
                          `}
                          title={`Adicionar ${rule.points} pontos (${rule.name})`}
                        >
                          {rule.name.substring(0, 3)}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <span className="text-[10px] text-gray-600 italic">Sem regras ativas</span>
                  )}
                </td>
                <td className="px-6 py-4 text-right">
                   <button 
                     onClick={() => onRemoveTeam(tournament.id, p.teamId)}
                     className="text-gray-600 hover:text-red-500 transition-colors"
                     title="Remover do torneio"
                   >
                     <i className="fas fa-trash-alt"></i>
                   </button>
                </td>
              </tr>
            ))}
            {sorted.length === 0 && (
               <tr>
                 <td colSpan={7} className="px-6 py-8 text-center text-gray-600">
                   Nenhum time adicionado ao ranking ainda.
                 </td>
               </tr>
            )}
          </tbody>
        </table>
      </div>
    );
  };

  const renderEliminationBracket = () => {
    if (!tournament.matches || tournament.matches.length === 0) {
       return (
         <div className="flex flex-col items-center justify-center h-64 border border-dashed border-darkBorder rounded-xl bg-white/5 gap-4">
            <i className="fas fa-sitemap text-4xl text-gray-600"></i>
            <p className="text-gray-400 font-medium">O chaveamento ainda não foi gerado.</p>
            <button 
              onClick={generateBracket}
              disabled={participantsWithDetails.length < 2}
              className="bg-primary hover:bg-primaryDark text-black font-bold py-2 px-6 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              Gerar Chaveamento (Sorteio)
            </button>
            <p className="text-xs text-gray-600">Necessário pelo menos 2 times.</p>
         </div>
       );
    }

    // Group matches by round
    const rounds = Array.from(new Set(tournament.matches.map(m => m.round))).sort((a, b) => a - b);

    return (
      <div className="flex gap-8 overflow-x-auto custom-scroll pb-6 pt-2 h-full">
        {rounds.map(round => {
           const roundMatches = tournament.matches!.filter(m => m.round === round).sort((a, b) => a.matchIndex - b.matchIndex);
           const distinctNames = Array.from(new Set(roundMatches.map(m => m.roundName)));
           const columnHeader = distinctNames.length > 1 ? 'Finais' : distinctNames[0];
           const showMatchLabel = distinctNames.length > 1;

           return (
             <div key={round} className="flex flex-col min-w-[300px]">
               <h4 className="text-center text-primary font-bold uppercase tracking-widest text-xs mb-4 sticky top-0 bg-darkBg py-2 z-10">
                 {columnHeader}
               </h4>

               <div className="flex flex-col gap-4">
                  {roundMatches.map(match => {
                    const teamA = participantsWithDetails.find(p => p.teamId === match.teamAId);
                    const teamB = participantsWithDetails.find(p => p.teamId === match.teamBId);
                    const isFinished = match.winnerId !== null;
                    const isBye = (match.teamAId && !match.teamBId) || (!match.teamAId && match.teamBId);

                    const membersA = teamA?.team?.members.filter(m => teamA.selectedMemberIds.includes(m.id)) ?? [];
                    const membersB = teamB?.team?.members.filter(m => teamB.selectedMemberIds.includes(m.id)) ?? [];

                    return (
                      <div key={match.id} className="bg-darkSurface border border-darkBorder rounded-xl overflow-hidden shadow-lg flex flex-col relative group">

                        {/* Match label (shown when column has multiple match types) */}
                        {showMatchLabel && (
                          <div className="px-3 pt-2 pb-0">
                            <span className={`text-[9px] font-bold uppercase tracking-widest ${match.id === 'm-3rd-0' ? 'text-yellow-400' : 'text-primary'}`}>
                              {match.roundName}
                            </span>
                          </div>
                        )}

                        {/* Status Bar */}
                        {isFinished && (
                          <div className="absolute top-2 right-2 flex items-center gap-1">
                            {!isFinalized && (
                              <button
                                onClick={() => handleResetMatch(match)}
                                className="text-[9px] text-gray-500 hover:text-yellow-400 bg-black/50 px-1.5 py-0.5 rounded transition-colors font-bold uppercase"
                                title="Editar resultado"
                              >
                                <i className="fas fa-undo"></i>
                              </button>
                            )}
                            <i className="fas fa-check-circle text-primary"></i>
                          </div>
                        )}

                        {isBye && !isFinished && (
                             <div className="absolute top-2 right-2 text-gray-500 text-[9px] font-bold uppercase bg-black/50 px-1 rounded">
                                Classificado (Auto)
                             </div>
                        )}

                        {/* Team A */}
                        {(() => {
                          const pickerOpenA = playerPick?.matchId === match.id && playerPick.side === 'A';
                          const selectedA = match.playerAIds ?? [];
                          return (
                            <div className={`flex flex-col ${match.winnerId === match.teamAId ? 'bg-primary/10' : ''}`}>
                              <div className="px-3 py-2.5 flex justify-between items-center gap-2">
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                  {teamA ? (
                                    <>
                                      <img src={teamA.team?.logo} className="w-8 h-8 rounded-full bg-black shrink-0 border border-white/10" />
                                      <div className="flex flex-col min-w-0">
                                        <span className={`font-bold text-sm leading-tight ${match.winnerId === match.teamAId ? 'text-primary' : 'text-white'}`}>
                                          {teamA.team?.name}
                                        </span>
                                        <button
                                          onClick={() => setPlayerPick(pickerOpenA ? null : { matchId: match.id, side: 'A' })}
                                          className="text-left text-[10px] leading-tight text-gray-500 hover:text-primary transition-colors"
                                        >
                                          {selectedA.length > 0
                                            ? membersA.filter(m => selectedA.includes(m.id)).map(m => m.name.split(' ')[0]).join(', ')
                                            : <span className="italic">+ jogadores</span>}
                                        </button>
                                      </div>
                                    </>
                                  ) : (
                                    <span className="text-gray-600 text-xs italic p-1">---</span>
                                  )}
                                </div>
                                {match.winnerId === match.teamAId && <i className="fas fa-crown text-primary text-sm shrink-0"></i>}
                                {teamA && !isFinished && teamB && !isFinalized && (
                                  <button onClick={() => match.teamAId && handleMatchWinner(match, match.teamAId)}
                                    className="text-[10px] bg-white/5 hover:bg-primary hover:text-black text-gray-400 px-2.5 py-1.5 rounded-lg border border-white/10 transition-colors uppercase font-bold shrink-0">
                                    Vitória
                                  </button>
                                )}
                              </div>
                              {pickerOpenA && membersA.length > 0 && (
                                <div className="px-3 pb-2 flex flex-wrap gap-1">
                                  {membersA.map(m => (
                                    <button key={m.id} onClick={() => handleToggleMatchPlayer(match.id, 'A', m.id)}
                                      className={`text-[10px] px-2 py-0.5 rounded-full border font-medium transition-all ${selectedA.includes(m.id) ? 'bg-primary/20 border-primary text-primary' : 'bg-white/5 border-white/10 text-gray-400 hover:border-primary/50'}`}>
                                      {m.name.split(' ')[0]}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        <div className="h-px bg-darkBorder mx-3 flex items-center justify-center relative">
                          <span className="absolute bg-darkSurface px-2 text-[9px] font-bold text-gray-600 uppercase tracking-widest">vs</span>
                        </div>

                        {/* Team B */}
                        {(() => {
                          const pickerOpenB = playerPick?.matchId === match.id && playerPick.side === 'B';
                          const selectedB = match.playerBIds ?? [];
                          return (
                            <div className={`flex flex-col ${match.winnerId === match.teamBId ? 'bg-primary/10' : ''}`}>
                              <div className="px-3 py-2.5 flex justify-between items-center gap-2">
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                  {teamB ? (
                                    <>
                                      <img src={teamB.team?.logo} className="w-8 h-8 rounded-full bg-black shrink-0 border border-white/10" />
                                      <div className="flex flex-col min-w-0">
                                        <span className={`font-bold text-sm leading-tight ${match.winnerId === match.teamBId ? 'text-primary' : 'text-white'}`}>
                                          {teamB.team?.name}
                                        </span>
                                        <button
                                          onClick={() => setPlayerPick(pickerOpenB ? null : { matchId: match.id, side: 'B' })}
                                          className="text-left text-[10px] leading-tight text-gray-500 hover:text-primary transition-colors"
                                        >
                                          {selectedB.length > 0
                                            ? membersB.filter(m => selectedB.includes(m.id)).map(m => m.name.split(' ')[0]).join(', ')
                                            : <span className="italic">+ jogadores</span>}
                                        </button>
                                      </div>
                                    </>
                                  ) : (
                                    <span className="text-gray-600 text-xs italic p-1">{isBye ? '' : '---'}</span>
                                  )}
                                </div>
                                {match.winnerId === match.teamBId && <i className="fas fa-crown text-primary text-sm shrink-0"></i>}
                                {teamB && !isFinished && teamA && !isFinalized && (
                                  <button onClick={() => match.teamBId && handleMatchWinner(match, match.teamBId)}
                                    className="text-[10px] bg-white/5 hover:bg-primary hover:text-black text-gray-400 px-2.5 py-1.5 rounded-lg border border-white/10 transition-colors uppercase font-bold shrink-0">
                                    Vitória
                                  </button>
                                )}
                              </div>
                              {pickerOpenB && membersB.length > 0 && (
                                <div className="px-3 pb-2 flex flex-wrap gap-1">
                                  {membersB.map(m => (
                                    <button key={m.id} onClick={() => handleToggleMatchPlayer(match.id, 'B', m.id)}
                                      className={`text-[10px] px-2 py-0.5 rounded-full border font-medium transition-all ${selectedB.includes(m.id) ? 'bg-primary/20 border-primary text-primary' : 'bg-white/5 border-white/10 text-gray-400 hover:border-primary/50'}`}>
                                      {m.name.split(' ')[0]}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })()}

                      </div>
                    );
                  })}
               </div>
             </div>
           );
        })}
      </div>
    );
  };

  const renderDuoBracket = () => {
    if (!tournament.matches || tournament.matches.length === 0) {
      const allHaveTwo = participantsWithDetails.length >= 2 && participantsWithDetails.every(p => p.selectedMemberIds.length === 2);
      return (
        <div className="flex flex-col gap-6 max-w-xl mx-auto w-full pt-4">
          {/* Step 1: Configure members */}
          <div className="bg-darkSurface border border-darkBorder rounded-xl p-4">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
              Passo 1 — Selecionar 2 membros por time
            </p>
            {participantsWithDetails.length === 0 ? (
              <p className="text-gray-600 text-sm italic">Adicione times pelo menu acima.</p>
            ) : (
              <div className="space-y-2">
                {participantsWithDetails.map(p => {
                  const count = p.selectedMemberIds.length;
                  const ok = count === 2;
                  return (
                    <div key={p.teamId} className="flex items-center justify-between p-2.5 rounded-lg bg-black/30 border border-darkBorder">
                      <div className="flex items-center gap-2">
                        <img src={p.team?.logo} className="w-7 h-7 rounded-full bg-black" />
                        <span className="text-sm font-medium text-white">{p.team?.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-bold px-2 py-0.5 rounded ${ok ? 'bg-primary/10 text-primary' : 'bg-red-500/10 text-red-400'}`}>
                          {count}/2
                        </span>
                        <button
                          onClick={() => handleOpenMemberModal(p.teamId)}
                          className="text-xs text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 px-2 py-1 rounded transition-colors font-bold"
                        >
                          <i className="fas fa-edit mr-1"></i>Configurar
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Step 2: Generate */}
          <div className="flex flex-col items-center gap-3">
            <button
              onClick={generateDuoBracket}
              disabled={!allHaveTwo}
              className="w-full bg-primary hover:bg-primaryDark text-black font-bold py-3 px-6 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
            >
              <i className="fas fa-random"></i> Gerar Chaveamento Duo (Sorteio)
            </button>
            {!allHaveTwo && participantsWithDetails.length > 0 && (
              <p className="text-yellow-400 text-xs font-bold">⚠ Configure exatamente 2 membros em cada time antes de gerar.</p>
            )}
          </div>
        </div>
      );
    }

    const rounds = Array.from(new Set(tournament.matches.map(m => m.round))).sort((a, b) => a - b);

    return (
      <div className="flex gap-8 overflow-x-auto custom-scroll pb-6 pt-2 h-full">
        {rounds.map(round => {
          const roundMatches = tournament.matches!.filter(m => m.round === round).sort((a, b) => a.matchIndex - b.matchIndex);
          const distinctNames = Array.from(new Set(roundMatches.map(m => m.roundName)));
          const columnHeader = distinctNames.length > 1 ? 'Finais' : distinctNames[0];
          const showMatchLabel = distinctNames.length > 1;

          return (
            <div key={round} className="flex flex-col min-w-[280px]">
              <h4 className="text-center text-primary font-bold uppercase tracking-widest text-xs mb-4 sticky top-0 bg-darkBg py-2 z-10">
                {columnHeader}
              </h4>
              <div className="flex flex-col justify-around h-full gap-4">
                {roundMatches.map(match => {
                  const getPlayer = (memberId: string | null | undefined, teamId: number | null) => {
                    if (!memberId || !teamId) return null;
                    const p = participantsWithDetails.find(x => x.teamId === teamId);
                    const member = p?.team?.members.find(m => m.id === memberId);
                    return member ? { member, team: p!.team! } : null;
                  };
                  const playerA = getPlayer(match.memberAId, match.teamAId);
                  const playerB = getPlayer(match.memberBId, match.teamBId);
                  const isFinished = match.memberWinnerId != null;
                  const isBye = (match.memberAId && !match.memberBId) || (!match.memberAId && match.memberBId);

                  const winA = match.memberWinnerId === match.memberAId && !!match.memberWinnerId;
                  const winB = match.memberWinnerId === match.memberBId && !!match.memberWinnerId;

                  const PlayerSlot = ({ player, isWinner, isEmpty }: { player: ReturnType<typeof getPlayer>; isWinner: boolean; isEmpty: boolean }) => (
                    <div className={`flex items-center gap-2.5 p-3 ${isWinner ? 'bg-primary/15' : ''}`}>
                      {player ? (
                        <>
                          <img src={player.team.logo} className="w-7 h-7 rounded-full bg-black border border-darkBorder shrink-0" />
                          <div className="flex flex-col overflow-hidden flex-1 min-w-0">
                            <span className={`font-bold text-sm leading-tight truncate ${isWinner ? 'text-primary' : 'text-white'}`}>
                              {player.member.name}
                              {isWinner && <i className="fas fa-crown text-[9px] ml-1 text-yellow-400"></i>}
                            </span>
                            <span className="text-[10px] text-gray-500 truncate">{player.team.name}</span>
                          </div>
                        </>
                      ) : (
                        <span className="text-gray-600 text-xs italic">{isEmpty ? '' : '---'}</span>
                      )}
                    </div>
                  );

                  return (
                    <div key={match.id} className="bg-darkSurface border border-darkBorder rounded-xl overflow-hidden shadow-lg flex flex-col w-[240px] shrink-0">
                      {/* Card header */}
                      <div className="flex items-center justify-between px-3 py-1.5 bg-black/30 border-b border-darkBorder">
                        <span className={`text-[9px] font-bold uppercase tracking-widest ${match.id === 'm-3rd-0' ? 'text-yellow-400' : showMatchLabel ? 'text-primary' : 'text-gray-500'}`}>
                          {showMatchLabel || match.id === 'm-3rd-0' ? match.roundName : 'Partida'}
                        </span>
                        <div className="flex items-center gap-1">
                          {isBye && !isFinished && <span className="text-[9px] text-gray-500 font-bold uppercase">Auto</span>}
                          {isFinished && !isFinalized && (
                            <button onClick={() => handleResetDuoMatch(match)} className="text-[9px] text-gray-500 hover:text-yellow-400 transition-colors" title="Desfazer">
                              <i className="fas fa-undo"></i>
                            </button>
                          )}
                          {isFinished && <i className="fas fa-check-circle text-primary text-xs"></i>}
                        </div>
                      </div>

                      {/* Player A */}
                      <PlayerSlot player={playerA} isWinner={winA} isEmpty={false} />

                      {/* VS divider */}
                      <div className="flex items-center gap-2 px-3">
                        <div className="flex-1 h-px bg-darkBorder"></div>
                        <span className="text-[9px] font-black text-gray-600 uppercase">vs</span>
                        <div className="flex-1 h-px bg-darkBorder"></div>
                      </div>

                      {/* Player B */}
                      <PlayerSlot player={playerB} isWinner={winB} isEmpty={!!isBye} />

                      {/* Victory buttons (only when match is live) */}
                      {playerA && playerB && !isFinished && !isFinalized && (
                        <div className="flex border-t border-darkBorder">
                          <button
                            onClick={() => match.memberAId && match.teamAId && handleDuoMatchWinner(match, match.memberAId, match.teamAId)}
                            className="flex-1 py-2 text-[10px] font-bold uppercase text-gray-400 hover:bg-primary hover:text-black transition-colors border-r border-darkBorder truncate px-1"
                          >
                            {playerA.member.name.split(' ')[0]}
                          </button>
                          <button
                            onClick={() => match.memberBId && match.teamBId && handleDuoMatchWinner(match, match.memberBId, match.teamBId)}
                            className="flex-1 py-2 text-[10px] font-bold uppercase text-gray-400 hover:bg-primary hover:text-black transition-colors truncate px-1"
                          >
                            {playerB.member.name.split(' ')[0]}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 pb-4 border-b border-darkBorder shrink-0">
        <div className="flex items-center gap-4">
          <button 
            onClick={onBack}
            className="w-10 h-10 rounded-full bg-darkSurface border border-darkBorder flex items-center justify-center text-gray-400 hover:text-white hover:border-primary transition-all"
          >
            <i className="fas fa-arrow-left"></i>
          </button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-2xl font-bold text-white uppercase tracking-wide">{tournament.name}</h2>
              <span className="text-[10px] bg-primary text-black font-bold px-2 py-0.5 rounded uppercase">
                {tournament.type === 'ranking' ? 'Ranking' : tournament.type === 'elimination-duo' ? 'Duo' : 'Eliminação Simples'}
              </span>
              {isFinalized && (
                <span className="text-[10px] bg-gray-600 text-white font-bold px-2 py-0.5 rounded uppercase flex items-center gap-1">
                  <i className="fas fa-lock text-[8px]"></i> Encerrado
                </span>
              )}
            </div>
            <p className="text-gray-500 text-sm flex items-center gap-2">
              <i className="fas fa-gamepad text-primary text-xs"></i>
              Regras: {activity?.name || 'Padrão'}
            </p>
          </div>
        </div>

        <div className="flex gap-2 items-center flex-wrap">
          {/* Editing controls — hidden when finalized */}
          {!isFinalized && (!tournament.matches || tournament.matches.length === 0 || tournament.type === 'ranking') && availableTeams.length > 0 && (
            <>
              <button
                onClick={handleAddAllTeams}
                className="bg-white/5 hover:bg-white/10 text-white font-bold py-2.5 px-4 rounded-lg transition-all text-xs uppercase tracking-wider flex items-center gap-2"
              >
                <i className="fas fa-users"></i> Adicionar Todos
              </button>
              <select
                className="bg-zinc-900 border border-darkBorder text-white text-sm rounded-lg p-2.5 outline-none focus:border-primary max-w-[200px]"
                onChange={(e) => {
                  if (e.target.value) {
                    onAddTeam(tournament.id, Number.parseInt(e.target.value));
                    e.target.value = '';
                  }
                }}
                defaultValue=""
              >
                <option value="" disabled>+ Adicionar Time</option>
                {availableTeams.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </>
          )}
          {!isFinalized && (tournament.type === 'elimination' || tournament.type === 'elimination-duo') && tournament.matches && tournament.matches.length > 0 && (
            <button
              onClick={handleReshuffle}
              className="bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 font-bold py-2.5 px-4 rounded-lg transition-all text-xs uppercase tracking-wider flex items-center gap-2"
            >
              <i className="fas fa-random"></i> Ressortear
            </button>
          )}
          {/* Finalize button */}
          {!isFinalized && tournament.participants.length > 0 && (
            <button
              onClick={handleFinalize}
              className="bg-primary hover:bg-primaryDark text-black font-bold py-2.5 px-5 rounded-lg transition-all text-xs uppercase tracking-wider flex items-center gap-2 shadow-[0_0_12px_rgba(0,199,60,0.4)]"
            >
              <i className="fas fa-flag-checkered"></i> Finalizar Torneio
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto custom-scroll pr-2 min-h-0">
        {tournament.type === 'ranking'
          ? renderRankingTable()
          : tournament.type === 'elimination-duo'
          ? renderDuoBracket()
          : renderEliminationBracket()}
      </div>

      {/* Modal */}
      <TournamentMemberModal
        isOpen={isMemberModalOpen}
        team={currentEditingTeam}
        participant={currentEditingParticipant}
        onClose={() => setIsMemberModalOpen(false)}
        onSave={handleSaveMembers}
        isDuo={tournament.type === 'elimination-duo'}
      />
    </div>
  );
};

export default TournamentDetail;