/**
 * Shared Type Definitions for Public Voting System
 */

export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'MODERATOR';

export type ContestantStatus = 'ACTIVE' | 'INACTIVE' | 'DISQUALIFIED';

export type VotingPeriodStatus = 'SCHEDULED' | 'OPEN' | 'PAUSED' | 'CLOSED';

export interface User {
  id: string;
  metaFacebookId: string;
  facebookName: string;
  email?: string;
  eligibilityStatus: 'VERIFIED' | 'PENDING' | 'REJECTED';
  hasVoted: boolean;
  blockedStatus: boolean;
  verificationMethod?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Contestant {
  id: string;
  contestantNumber: number;
  name: string;
  photo: string;
  description: string;
  category: string;
  status: ContestantStatus;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ContestantWithVotes extends Contestant {
  voteCount: number;
  percentage: number;
}

export interface Vote {
  id: string;
  voterId: string;
  contestantId: string;
  termsVersion: string;
  termsAcceptedAt: string;
  votedAt: string;
  referenceCode: string;
  // Optional populated fields for admin view
  contestantName?: string;
  contestantNumber?: number;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: 'ACTIVE' | 'SUSPENDED';
  createdAt: string;
}

export interface Terms {
  id: string;
  content: string;
  version: string;
  activeStatus: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorType: 'USER' | 'ADMIN' | 'SYSTEM';
  actorName?: string;
  action: string;
  target: string;
  timestamp: string;
  ipAddress?: string;
  userAgent?: string;
  details?: string;
}

export interface SystemSettings {
  votingStatus: VotingPeriodStatus;
  startDate: string;
  endDate: string;
  timezone: string;
  programTitle: string;
  programSubtitle: string;
  metaAppId: string;
  metaAppSecretConfigured: boolean;
  requireFollowerVerification: boolean;
  verificationWorkflow: 'META_OAUTH_DIRECT' | 'META_API_WITH_FALLBACK' | 'ALTERNATIVE_VERIFICATION';
  allowSelfVerification: boolean;
  maxVotesTotal: number;
}

export interface PublicStatusResponse {
  programTitle: string;
  programSubtitle: string;
  votingStatus: VotingPeriodStatus;
  startDate: string;
  endDate: string;
  timezone: string;
  activeTermsVersion: string;
  requireFollowerVerification: boolean;
}

export interface PublicContestant {
  id: string;
  contestantNumber: number;
  name: string;
  photo: string;
  description: string;
  category: string;
  displayOrder: number;
  status: ContestantStatus;
}

export interface VoteSubmissionPayload {
  contestantId: string;
  termsVersion: string;
  termsAccepted: boolean;
}

export interface VoteSuccessResponse {
  success: true;
  referenceCode: string;
  votedAt: string;
  contestantNumber: number;
  contestantName: string;
  message: string;
}

export interface DashboardMetrics {
  totalVotes: number;
  totalEligibleVoters: number;
  votingStatus: VotingPeriodStatus;
  startDate: string;
  endDate: string;
  timezone: string;
  contestants: ContestantWithVotes[];
  votingActivity: { time: string; count: number }[];
  recentAuditLogs: AuditLog[];
}

export interface TestResult {
  testName: string;
  passed: boolean;
  message: string;
  durationMs: number;
  details?: string;
}
