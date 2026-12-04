export type MarsadLocale = 'ar' | 'en';

export type MarsadTab =
    | 'dash'
    | 'mine'
    | 'team'
    | 'ai'
    | 'reg'
    | 'close'
    | 'appr'
    | 'prio'
    | 'rep'
    | 'audit'
    | 'data'
    | 'setup';

export type UserRoleCode =
    | 'SUPER_ADMIN'
    | 'GM'
    | 'DEPT_MANAGER'
    | 'RISK_OWNER'
    | 'AUDITOR';

export type RiskStatusCode =
    | 'OPEN'
    | 'UNDER_PROCESSING'
    | 'PENDING_CLOSURE'
    | 'CLOSED';

export type SeverityLevelCode = 'CRITICAL' | 'HIGH' | 'AVERAGE' | 'LOW';

export type CommitmentCategory =
    | 'رواتب'
    | 'تأمينات اجتماعية'
    | 'حكومي'
    | 'بنك'
    | 'إيجار'
    | 'مورد'
    | 'أخرى';
export type CommitmentStatus = 'غير مدفوع' | 'مدفوع جزئي' | 'مدفوع';

export interface FinancialCommitment {
    id: string;
    item: string;
    category: CommitmentCategory;
    amount: number;
    due_date: string;
    status: CommitmentStatus;
}

export interface CommitmentSummary {
    rows: number;
    outstanding_total: number;
    overdue_total: number;
    upcoming_total: number;
}

export interface ReportDocuments {
    management: string | null;
    audit: string | null;
}

export interface OrganizationData {
    id: string;
    name_ar: string;
    name_en: string;
    specialty_tags: string[];
    default_locale: string;
    available_cash: number;
    monthly_payroll: number;
    overdue_fees_total: number;
    is_demo: boolean;
}

export interface DepartmentItem {
    id: string;
    code: string;
    name_ar: string;
    name_en: string;
    manager_user_id: number | null;
    manager_name_ar: string | null;
    manager_name_en: string | null;
}

export interface DepartmentMatrixRow {
    id: string;
    code: string;
    name_ar: string;
    name_en: string;
    manager_name_ar: string | null;
    manager_name_en: string | null;
    open_count: number;
    critical_high_count: number;
    overdue_count: number;
    unassigned_count: number;
    pending_approvals_count: number;
}

export interface UserItem {
    id: number;
    org_id: string | null;
    department_id: string | null;
    department_name_ar: string | null;
    department_name_en: string | null;
    employee_code: string | null;
    name: string;
    name_ar: string;
    email: string;
    role: UserRoleCode;
    role_ar: string;
    role_en: string;
    job_title_ar: string | null;
    job_title_en: string | null;
    duties: string | null;
    can_add_risk: boolean;
    can_evaluate: boolean;
    can_manage_employees: boolean;
}

export interface RiskItem {
    id: string;
    department_id: string;
    department_code: string | null;
    department_ar: string;
    department_en: string;
    category: string;
    category_ar: string;
    category_en: string;
    title_ar: string;
    title_en: string | null;
    cause_ar: string | null;
    indicator_text: string;
    consequences_text: string;
    possibility: number;
    impact: number;
    risk_score: number;
    severity_level: SeverityLevelCode;
    severity_ar: string;
    severity_en: string;
    responsible_role_label: string;
    assignee_user_id: number | null;
    assignee_name_ar: string | null;
    assignee_name_en: string | null;
    status: RiskStatusCode;
    status_ar: string;
    status_en: string;
    treatment_plan: string;
    action_note: string | null;
    closure_evidence: string | null;
    closing_date: string | null;
    original_closing_date: string | null;
    extension_count: number;
    overdue_justification: string | null;
    mitigation_cost: number;
    auto_source_note: string | null;
    source_type: string;
    created_at: string | null;
}

export interface HeatmapCell {
    possibility: number;
    impact: number;
    score: number;
    count: number;
}

export interface ApprovalItem {
    id: string;
    risk_id: string;
    risk_title_ar: string;
    risk_title_en: string;
    risk_score: number;
    department_id: string | null;
    approval_type: string;
    approval_type_ar: string;
    approval_type_en: string;
    decision: 'PENDING' | 'APPROVED' | 'REJECTED';
    decision_ar: string;
    decision_en: string;
    requested_by: number;
    requester_name_ar: string;
    requester_name_en: string;
    reviewer_name_ar: string | null;
    submission_note: string | null;
    reviewer_note: string | null;
    payload: Record<string, unknown> | null;
    requested_at: string | null;
    decided_at: string | null;
}

export interface AuditLogItem {
    id: number;
    risk_id: string | null;
    risk_title_ar: string | null;
    risk_title_en: string | null;
    department_id: string | null;
    actor_user_id: number;
    actor_name_ar: string;
    actor_name_en: string;
    actor_role: UserRoleCode | null;
    action_type: string;
    description: string | null;
    old_values: Record<string, unknown> | null;
    new_values: Record<string, unknown> | null;
    created_at: string | null;
}

export interface NotificationItem {
    id: string;
    risk_id: string | null;
    trigger_type: string;
    message_ar: string;
    message_en: string;
    target_tab: MarsadTab | null;
    is_read: boolean;
    created_at: string | null;
}

export interface AuthorityRuleItem {
    id: number;
    procedure_key: string;
    label_ar: string;
    label_en: string;
    approval_levels: number;
}

export interface RiskAnalysisResult {
    title_ar: string;
    title_en: string;
    category: string;
    dept_code: string;
    possibility: number;
    impact: number;
    residual_possibility: number;
    residual_impact: number;
    cause_ar: string;
    reason_ar: string;
    consequences: string[];
    treatments: string[];
    recommended_role: string;
    indicator_text: string;
    quick_action: string;
    source: string;
}

export interface MarsadPageProps {
    initialTab: MarsadTab;
    locale: MarsadLocale;
    organization: OrganizationData;
    activeUser: UserItem;
    departments: DepartmentItem[];
    users: UserItem[];
    risks: RiskItem[];
    kpis: {
        total: number;
        critical: number;
        high: number;
        average_score: number;
    };
    heatmap: HeatmapCell[];
    departmentMatrix: DepartmentMatrixRow[];
    approvals: ApprovalItem[];
    auditLogs: AuditLogItem[];
    notifications: NotificationItem[];
    authorityRules: AuthorityRuleItem[];
    commitmentSummary: CommitmentSummary;
    reportDocuments: ReportDocuments;
    [key: string]: unknown;
}
