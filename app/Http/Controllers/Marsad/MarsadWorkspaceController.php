<?php

namespace App\Http\Controllers\Marsad;

use App\Enums\ApprovalDecision;
use App\Enums\RiskStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\AuthorityMatrixRule;
use App\Models\Department;
use App\Models\FinancialCommitment;
use App\Models\Notification;
use App\Models\Organization;
use App\Models\ReportDocument;
use App\Models\Risk;
use App\Models\RiskApproval;
use App\Models\RiskAuditLog;
use App\Models\User;
use App\Services\MarsadContextService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MarsadWorkspaceController extends Controller
{
    /**
     * Map the public Marsad page slugs to the tab identifiers used by the SPA.
     *
     * @var array<string, string>
     */
    private const PAGE_TABS = [
        'risk-panel' => 'dash',
        'my-tasks' => 'mine',
        'team' => 'team',
        'analyze-risk' => 'ai',
        'risk-record' => 'reg',
        'closure-monitoring' => 'close',
        'approvals' => 'appr',
        'upload-data' => 'data',
        'priorities' => 'prio',
        'management-report' => 'rep',
        'internal-audit' => 'audit',
        'new-setup' => 'setup',
    ];

    public function __construct(
        private readonly MarsadContextService $context,
    ) {}

    public function index(Request $request): Response
    {
        $org = $this->context->resolveOrganization($request);
        $actor = $this->context->resolveActor($request, $org);
        $locale = $this->context->resolveLocale($request, $org);

        $departments = Department::query()
            ->where('org_id', $org->id)
            ->with('manager:id,name,name_ar')
            ->orderBy('created_at')
            ->get();

        $users = User::query()
            ->where('org_id', $org->id)
            ->where('is_active', true)
            ->with('department:id,code,name_ar,name_en')
            ->orderBy('employee_code')
            ->get();

        $allRisks = Risk::query()
            ->where('org_id', $org->id)
            ->with(['department:id,code,name_ar,name_en', 'assignee:id,name,name_ar,department_id,role'])
            ->orderByDesc('risk_score')
            ->orderByDesc('impact')
            ->orderBy('closing_date')
            ->get();

        // Scope visible risks by actor role per SRS NFR-04.1
        $visibleRisks = match ($actor->role) {
            UserRole::SuperAdmin, UserRole::Gm, UserRole::Auditor => $allRisks,
            UserRole::DeptManager => $allRisks->filter(
                fn (Risk $r): bool => $r->department_id === $actor->department_id || $r->assignee_user_id === $actor->id,
            )->values(),
            UserRole::RiskOwner => $allRisks->filter(
                fn (Risk $r): bool => $r->assignee_user_id === $actor->id || $r->created_by === $actor->id,
            )->values(),
        };

        $activeRisks = $visibleRisks->filter(fn (Risk $r): bool => $r->status !== RiskStatus::Closed)->values();
        $totalCount = $visibleRisks->count();
        $criticalCount = $activeRisks->filter(fn (Risk $r): bool => $r->risk_score >= 20)->count();
        $highCount = $activeRisks->filter(fn (Risk $r): bool => $r->risk_score >= 10 && $r->risk_score <= 19)->count();
        $avgScore = $activeRisks->count() > 0
            ? round((float) $activeRisks->avg('risk_score'), 1)
            : 0.0;

        // 5x5 Heatmap matrix counts (possibility 1..5 x impact 1..5)
        $heatmap = [];
        for ($impact = 5; $impact >= 1; $impact--) {
            for ($possibility = 1; $possibility <= 5; $possibility++) {
                $count = $activeRisks
                    ->filter(fn (Risk $r): bool => $r->possibility === $possibility && $r->impact === $impact)
                    ->count();
                $heatmap[] = [
                    'possibility' => $possibility,
                    'impact' => $impact,
                    'score' => $possibility * $impact,
                    'count' => $count,
                ];
            }
        }

        $approvals = RiskApproval::query()
            ->where('org_id', $org->id)
            ->with(['risk:id,title_ar,title_en,risk_score,department_id,status', 'requester:id,name,name_ar,role', 'reviewer:id,name,name_ar'])
            ->orderByRaw("CASE WHEN decision = 'PENDING' THEN 0 ELSE 1 END")
            ->orderByDesc('requested_at')
            ->get();

        // Departmental Accountability Matrix across all org departments
        $todayStr = now()->toDateString();
        $departmentMatrix = $departments->map(function (Department $dept) use ($allRisks, $approvals, $todayStr): array {
            $deptRisks = $allRisks->where('department_id', $dept->id);
            $openRisks = $deptRisks->filter(fn (Risk $r): bool => $r->status !== RiskStatus::Closed);

            return [
                'id' => $dept->id,
                'code' => $dept->code,
                'name_ar' => $dept->name_ar,
                'name_en' => $dept->name_en,
                'manager_name_ar' => $dept->manager?->name_ar,
                'manager_name_en' => $dept->manager?->name,
                'open_count' => $openRisks->count(),
                'critical_high_count' => $openRisks->filter(fn (Risk $r): bool => $r->risk_score >= 10)->count(),
                'overdue_count' => $openRisks->filter(fn (Risk $r): bool => $r->closing_date !== null && $r->closing_date->toDateString() < $todayStr)->count(),
                'unassigned_count' => $openRisks->filter(fn (Risk $r): bool => $r->assignee_user_id === null)->count(),
                'pending_approvals_count' => $approvals->filter(
                    fn (RiskApproval $a): bool => $a->decision === ApprovalDecision::Pending && $a->risk?->department_id === $dept->id,
                )->count(),
            ];
        })->values();

        $auditLogs = RiskAuditLog::query()
            ->where('org_id', $org->id)
            ->with(['actor:id,name,name_ar,role', 'risk:id,title_ar,title_en,department_id'])
            ->when(
                $actor->role === UserRole::DeptManager,
                fn ($q) => $q->whereHas('risk', fn ($rq) => $rq->where('department_id', $actor->department_id)),
            )
            ->orderByDesc('created_at')
            ->get();

        $notifications = Notification::query()
            ->where('org_id', $org->id)
            ->where('user_id', $actor->id)
            ->orderByDesc('created_at')
            ->limit(50)
            ->get();

        $commitments = FinancialCommitment::query()->where('org_id', $org->id)->get();
        $today = now()->toDateString();

        $authorityRules = AuthorityMatrixRule::query()
            ->where('org_id', $org->id)
            ->orderBy('id')
            ->get();

        $visibleReportTypes = [];
        if ($actor->role !== UserRole::RiskOwner) {
            $visibleReportTypes[] = 'management';
        }
        if ($actor->role->isExecutive() || $actor->role === UserRole::Auditor) {
            $visibleReportTypes[] = 'audit';
        }

        $reportDocuments = ReportDocument::query()
            ->where('org_id', $org->id)
            ->where('locale', $locale)
            ->whereIn('report_type', $visibleReportTypes)
            ->get(['report_type', 'content'])
            ->keyBy('report_type');

        return Inertia::render('marsad/index', [
            'initialTab' => (string) $request->query('tab', 'dash'),
            'locale' => $locale,
            'organization' => $this->serializeOrganization($org),
            'activeUser' => $this->serializeUser($actor, $actor->id),
            'departments' => $departments->map(fn (Department $d): array => [
                'id' => $d->id,
                'code' => $d->code,
                'name_ar' => $d->name_ar,
                'name_en' => $d->name_en,
                'manager_user_id' => $d->manager_user_id,
                'manager_name_ar' => $d->manager?->name_ar,
                'manager_name_en' => $d->manager?->name,
            ])->values(),
            'users' => $users->map(fn (User $u): array => $this->serializeUser(
                $u,
                $actor->role->isExecutive() ? $u->id : ($actor->id === $u->id ? $actor->id : null),
            ))->values(),
            'risks' => $visibleRisks->map(fn (Risk $r): array => $this->serializeRisk($r))->values(),
            'kpis' => [
                'total' => $totalCount,
                'critical' => $criticalCount,
                'high' => $highCount,
                'average_score' => $avgScore,
            ],
            'heatmap' => $heatmap,
            'departmentMatrix' => $departmentMatrix,
            'approvals' => $approvals->map(fn (RiskApproval $a): array => [
                'id' => $a->id,
                'risk_id' => $a->risk_id,
                'risk_title_ar' => $a->risk->title_ar ?? '',
                'risk_title_en' => $a->risk->title_en ?? '',
                'risk_score' => $a->risk->risk_score ?? 0,
                'department_id' => $a->risk?->department_id,
                'approval_type' => $a->approval_type->value,
                'approval_type_ar' => $a->approval_type->labelAr(),
                'approval_type_en' => $a->approval_type->labelEn(),
                'decision' => $a->decision->value,
                'decision_ar' => $a->decision->labelAr(),
                'decision_en' => $a->decision->labelEn(),
                'requested_by' => $a->requested_by,
                'requester_name_ar' => $a->requester->name_ar ?? $a->requester->name ?? '',
                'requester_name_en' => $a->requester->name ?? '',
                'reviewer_name_ar' => $a->reviewer->name_ar ?? $a->reviewer?->name,
                'submission_note' => $a->submission_note,
                'reviewer_note' => $a->reviewer_note,
                'payload' => $a->payload,
                'requested_at' => $a->requested_at?->toIso8601String(),
                'decided_at' => $a->decided_at?->toIso8601String(),
            ])->values(),
            'auditLogs' => $auditLogs->map(fn (RiskAuditLog $log): array => [
                'id' => $log->id,
                'risk_id' => $log->risk_id,
                'risk_title_ar' => $log->risk?->title_ar,
                'risk_title_en' => $log->risk?->title_en,
                'department_id' => $log->risk?->department_id,
                'actor_user_id' => $log->actor_user_id,
                'actor_name_ar' => $log->actor->name_ar ?? $log->actor->name ?? '',
                'actor_name_en' => $log->actor->name ?? '',
                'actor_role' => $log->actor?->role?->value,
                'action_type' => $log->action_type,
                'description' => $log->description,
                'old_values' => $log->old_values,
                'new_values' => $log->new_values,
                'created_at' => $log->created_at?->toIso8601String(),
            ])->values(),
            'notifications' => $notifications->map(fn (Notification $n): array => [
                'id' => $n->id,
                'risk_id' => $n->risk_id,
                'trigger_type' => $n->trigger_type->value,
                'message_ar' => $n->message_ar,
                'message_en' => $n->message_en,
                'target_tab' => $n->target_tab,
                'is_read' => $n->is_read,
                'created_at' => $n->created_at?->toIso8601String(),
            ])->values(),
            'authorityRules' => $authorityRules->map(fn (AuthorityMatrixRule $rule): array => [
                'id' => $rule->id,
                'procedure_key' => $rule->procedure_key,
                'label_ar' => $rule->label_ar,
                'label_en' => $rule->label_en,
                'approval_levels' => $rule->approval_levels,
            ])->values(),
            'commitmentSummary' => [
                'rows' => $commitments->count(),
                'outstanding_total' => (float) $commitments->where('status', '!=', 'مدفوع')->sum('amount'),
                'overdue_total' => (float) $commitments->where('status', '!=', 'مدفوع')->filter(fn (FinancialCommitment $c): bool => $c->due_date?->toDateString() < $today)->sum('amount'),
                'upcoming_total' => (float) $commitments->where('status', '!=', 'مدفوع')->filter(fn (FinancialCommitment $c): bool => $c->due_date?->toDateString() >= $today)->sum('amount'),
            ],
            'reportDocuments' => [
                'management' => $reportDocuments->get('management')?->content,
                'audit' => $reportDocuments->get('audit')?->content,
            ],
        ]);
    }

    public function page(Request $request, string $page): Response
    {
        abort_unless(isset(self::PAGE_TABS[$page]), 404);

        $request->query->set('tab', self::PAGE_TABS[$page]);

        return $this->index($request);
    }

    public function switchLocale(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'locale' => ['required', 'string', 'in:ar,en'],
        ]);

        $request->session()->put(MarsadContextService::SESSION_LOCALE_KEY, $validated['locale']);

        return back();
    }

    public function readAllNotifications(Request $request): RedirectResponse
    {
        $org = $this->context->resolveOrganization($request);
        $actor = $this->context->resolveActor($request, $org);

        Notification::query()
            ->where('org_id', $org->id)
            ->where('user_id', $actor->id)
            ->where('is_read', false)
            ->update(['is_read' => true]);

        return back();
    }

    public function readNotification(Request $request, Notification $notification): RedirectResponse
    {
        $org = $this->context->resolveOrganization($request);
        $actor = $this->context->resolveActor($request, $org);

        if ($notification->org_id !== $org->id || $notification->user_id !== $actor->id) {
            abort(404);
        }

        $notification->update(['is_read' => true]);

        return back();
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeOrganization(Organization $org): array
    {
        return [
            'id' => $org->id,
            'name_ar' => $org->name_ar,
            'name_en' => $org->name_en,
            'specialty_tags' => $org->specialty_tags ?? [],
            'default_locale' => $org->default_locale,
            'available_cash' => $org->available_cash,
            'monthly_payroll' => $org->monthly_payroll,
            'overdue_fees_total' => $org->overdue_fees_total,
            'is_demo' => $org->is_demo,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeUser(User $user, ?int $employeeCodeViewerId = null): array
    {
        return [
            'id' => $user->id,
            'org_id' => $user->org_id,
            'department_id' => $user->department_id,
            'department_name_ar' => $user->department?->name_ar,
            'department_name_en' => $user->department?->name_en,
            'employee_code' => $employeeCodeViewerId === $user->id ? $user->employee_code : null,
            'name' => $user->name,
            'name_ar' => $user->name_ar ?? $user->name,
            'email' => $user->email,
            'role' => $user->role->value,
            'role_ar' => $user->role->labelAr(),
            'role_en' => $user->role->labelEn(),
            'job_title_ar' => $user->job_title_ar,
            'job_title_en' => $user->job_title_en,
            'duties' => $user->duties,
            'can_add_risk' => $user->can_add_risk,
            'can_evaluate' => $user->can_evaluate,
            'can_manage_employees' => $user->can_manage_employees,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeRisk(Risk $risk): array
    {
        return [
            'id' => $risk->id,
            'department_id' => $risk->department_id,
            'department_code' => $risk->department?->code,
            'department_ar' => $risk->department->name_ar ?? '',
            'department_en' => $risk->department->name_en ?? '',
            'category' => $risk->category->value,
            'category_ar' => $risk->category->labelAr(),
            'category_en' => $risk->category->labelEn(),
            'title_ar' => $risk->title_ar,
            'title_en' => $risk->title_en,
            'cause_ar' => $risk->cause_ar,
            'indicator_text' => $risk->indicator_text,
            'consequences_text' => $risk->consequences_text,
            'possibility' => $risk->possibility,
            'impact' => $risk->impact,
            'risk_score' => $risk->risk_score,
            'severity_level' => $risk->severity_level->value,
            'severity_ar' => $risk->severity_level->labelAr(),
            'severity_en' => $risk->severity_level->labelEn(),
            'responsible_role_label' => $risk->responsible_role_label,
            'assignee_user_id' => $risk->assignee_user_id,
            'assignee_name_ar' => $risk->assignee->name_ar ?? $risk->assignee?->name,
            'assignee_name_en' => $risk->assignee?->name,
            'status' => $risk->status->value,
            'status_ar' => $risk->status->labelAr(),
            'status_en' => $risk->status->labelEn(),
            'treatment_plan' => $risk->treatment_plan,
            'action_note' => $risk->action_note,
            'closure_evidence' => $risk->closure_evidence,
            'closing_date' => $risk->closing_date?->toDateString(),
            'original_closing_date' => $risk->original_closing_date?->toDateString(),
            'extension_count' => $risk->extension_count,
            'overdue_justification' => $risk->overdue_justification,
            'mitigation_cost' => $risk->mitigation_cost,
            'auto_source_note' => $risk->auto_source_note,
            'source_type' => $risk->source_type,
            'created_at' => $risk->created_at?->toIso8601String(),
        ];
    }
}
