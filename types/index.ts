// types/index.ts
// Shared TypeScript types across the application

// ─────────────────────────────────────────────────────────────
// Domain Types
// ─────────────────────────────────────────────────────────────

export type LeadStatus = "new" | "contacted" | "qualified" | "converted" | "lost";
export type LeadCategory = "Hot" | "Warm" | "Cold";
export type LeadSource =
  | "manual"
  | "web_form"
  | "webhook"
  | "whatsapp"
  | "referral";
export type MessageChannel = "email" | "whatsapp";
export type WhatsAppProvider = "twilio" | "meta" | "baileys" | "mock";
export type WorkflowTrigger =
  | "ON_LEAD_CREATED"
  | "ON_LEAD_UPDATED"
  | "ON_SCORE_CHANGED";

// ─────────────────────────────────────────────────────────────
// API Response shapes
// ─────────────────────────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  meta?: Record<string, unknown>;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

// ─────────────────────────────────────────────────────────────
// Lead types
// ─────────────────────────────────────────────────────────────

export interface Lead {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  source: LeadSource;
  status: LeadStatus;
  score: number;
  category: LeadCategory;
  notes?: string | null;
  tags: string[];
  metadata: Record<string, unknown>;
  orgId: string;
  createdAt: string;
  updatedAt: string;
  activities?: Activity[];
}

export interface CreateLeadInput {
  name: string;
  email?: string;
  phone?: string;
  source?: LeadSource;
  notes?: string;
  tags?: string[];
  metadata?: Record<string, unknown>;
  runWorkflow?: boolean;
}

export interface UpdateLeadInput {
  status?: LeadStatus;
  notes?: string;
  tags?: string[];
  score?: number;
  category?: LeadCategory;
}

export interface LeadFilters {
  status?: LeadStatus;
  source?: LeadSource;
  category?: LeadCategory;
  scoreMin?: number;
  scoreMax?: number;
  search?: string;
  page?: number;
  pageSize?: number;
}

// ─────────────────────────────────────────────────────────────
// Activity types
// ─────────────────────────────────────────────────────────────

export interface Activity {
  id: string;
  type: string;
  data: Record<string, unknown>;
  orgId: string;
  leadId: string;
  createdAt: string;
}

// ─────────────────────────────────────────────────────────────
// AI types
// ─────────────────────────────────────────────────────────────

export interface QualificationResult {
  score: number; // 0–100
  category: LeadCategory;
  summary: string;
  suggestedReply: string;
}

export interface FollowUpResult {
  message: string;
  channel: MessageChannel;
}

// ─────────────────────────────────────────────────────────────
// Workflow types
// ─────────────────────────────────────────────────────────────

export type WorkflowStepType =
  | "QUALIFY_LEAD"
  | "SEND_EMAIL"
  | "SEND_WHATSAPP"
  | "WAIT"
  | "UPDATE_STATUS"
  | "BRANCH";

export interface WorkflowCondition {
  scoreGte?: number;
  scoreLt?: number;
  category?: LeadCategory;
  status?: LeadStatus;
}

export interface WorkflowAction {
  type: Exclude<WorkflowStepType, "BRANCH">;
  template?: string;
  subject?: string;
  status?: LeadStatus;
  minutes?: number;
}

export interface WorkflowBranch {
  condition: WorkflowCondition;
  actions: WorkflowAction[];
}

export interface WorkflowStep {
  type: WorkflowStepType;
  order: number;
  // For simple actions
  template?: string;
  subject?: string;
  status?: LeadStatus;
  minutes?: number;
  // For BRANCH type
  conditions?: WorkflowBranch[];
}

export interface Workflow {
  id: string;
  name: string;
  description?: string | null;
  trigger: WorkflowTrigger;
  isActive: boolean;
  conditions: Record<string, unknown>[];
  actions: Record<string, unknown>[];
  orgId: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateWorkflowInput {
  name: string;
  description?: string;
  trigger: WorkflowTrigger;
  steps: WorkflowStep[];
}

// ─────────────────────────────────────────────────────────────
// Dashboard types
// ─────────────────────────────────────────────────────────────

export interface DashboardStats {
  totalLeads: number;
  newLeadsThisWeek: number;
  conversionRate: number;
  avgScore: number;
  leadsByStatus: Record<LeadStatus, number>;
  leadsBySource: Record<string, number>;
  leadsByCategory: Record<LeadCategory, number>;
  recentActivity: Activity[];
  monthlyTrend: { month: string; leads: number; converted: number }[];
}

// ─────────────────────────────────────────────────────────────
// Session types (extending next-auth)
// ─────────────────────────────────────────────────────────────

export interface SessionUser {
  id: string;
  name?: string | null;
  email?: string | null;
  orgId: string;
  role: string;
}

// ─────────────────────────────────────────────────────────────
// Message types
// ─────────────────────────────────────────────────────────────

export interface SendMessageResult {
  success: boolean;
  provider: string;
  externalId?: string;
  error?: string;
}

export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  body: string;
}

// ─────────────────────────────────────────────────────────────
// Organization settings
// ─────────────────────────────────────────────────────────────

export interface OrgSettings {
  hotThreshold: number;
  warmThreshold: number;
  emailFrom: string;
  whatsappEnabled: boolean;
  emailTemplates?: EmailTemplate[];
}
