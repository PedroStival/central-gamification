export interface Member {
  id: string;
  name: string;
  email: string;
}

export interface PointLogEntry {
  id: string;
  date: string; // ISO string
  change: number; // positive or negative
  total: number; // points after this change
  source: 'tournament' | 'manual';
  description: string;
  grantedBy?: string;
  justification?: string;
}

export interface Team {
  id: number;
  name: string;
  logo: string; // Base64 data URL
  points: number;
  members: Member[];
  pointsLog: PointLogEntry[];
}

export interface ScoreRule {
  id: string;
  name: string; // ex: "Vitória", "Empate"
  points: number; // ex: 3, 1, -1
}

export interface Activity {
  id: string;
  name: string; // ex: "Torneio de Pebolim"
  rules: ScoreRule[];
}

export type TournamentType = 'elimination' | 'ranking' | 'elimination-duo';

export interface TournamentParticipant {
  teamId: number;
  selectedMemberIds: string[]; // IDs of members playing in this tournament
  tournamentPoints: number; // Specific score for this tournament (for ranking)
  gamesPlayed: number; // Counter for games played
  status?: 'active' | 'eliminated' | 'champion'; 
}

export interface TournamentMatch {
  id: string;
  round: number; // 0 = final, 1 = semi, 2 = quarters, etc (or reverse)
  roundName: string;
  matchIndex: number;
  teamAId: number | null;
  teamBId: number | null;
  winnerId: number | null;
  nextMatchId: string | null; // For linking the tree
  // Duo bracket fields (individual member competition)
  memberAId?: string | null;
  memberBId?: string | null;
  memberWinnerId?: string | null;
  // Elimination bracket: selected players per side (display only)
  playerAIds?: string[];
  playerBIds?: string[];
}

export interface Tournament {
  id: string;
  name: string;
  type: TournamentType;
  activityId: string; // Links to an Activity for scoring context
  participants: TournamentParticipant[];
  matches?: TournamentMatch[]; // Only for elimination
  finalized?: boolean;
}

export type Tab = 'create-team' | 'activities' | 'manage-points' | 'dashboards' | 'tournaments';