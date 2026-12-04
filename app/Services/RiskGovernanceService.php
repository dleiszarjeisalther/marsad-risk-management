<?php

namespace App\Services;

use App\Enums\ApprovalDecision;
use App\Enums\ApprovalType;
use App\Enums\NotificationTrigger;
use App\Enums\RiskCategory;
use App\Enums\RiskStatus;
use App\Enums\UserRole;
use App\Models\Notification;
use App\Models\Organization;
use App\Models\Risk;
use App\Models\RiskApproval;
use App\Models\RiskAuditLog;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\DB;

class RiskGovernanceService
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function createRisk(Organization $org, User $actor, array $data): Risk
    {
        return DB::transaction(function () use ($org, $actor, $data): Risk {
            $risk = Risk::create([
                'org_id' => $org->id,
                'department_id' => $data['department_id'],
                'category' => $data['category'] instanceof RiskCategory
                    ? $data['category']
                    : RiskCategory::fromArabicOrSlug((string) $data['category']),
                'title_ar' => $data['title_ar'],
                'title_en' => $data['title_en'] ?? null,
                'cause_ar' => $data['cause_ar'] ?? null,
                'indicator_text' => $data['indicator_text'] ?? '—',
                'consequences_text' => $data['consequences_text'] ?? '—',
                'possibility' => (int) $data['possibility'],
                'impact' => (int) $data['impact'],
                'responsible_role_label' => $data['responsible_role_label'] ?? 'مدير القسم',
                'assignee_user_id' => $data['assignee_user_id'] ?? null,
                'status' => $data['status'] ?? RiskStatus::Open,
                'treatment_plan' => $data['treatment_plan'] ?? '—',
                'closing_date' => $data['closing_date'] ?? null,
                'mitigation_cost' => (float) ($data['mitigation_cost'] ?? 0),
                'source_type' => $data['source_type'] ?? 'MANUAL',
                'created_by' => $actor->id,
            ]);

            RiskAuditLog::create([
                'org_id' => $org->id,
                'risk_id' => $risk->id,
                'actor_user_id' => $actor->id,
                'action_type' => 'CREATED',
                'description' => "تسجيل خطر جديد: {$risk->title_ar}",
                'new_values' => [
                    'possibility' => $risk->possibility,
                    'impact' => $risk->impact,
                    'risk_score' => $risk->risk_score,
                    'severity_level' => $risk->severity_level->value,
                    'status' => $risk->status->value,
                ],
                'created_at' => now(),
            ]);

            if ($risk->risk_score >= 20) {
                $this->notifyExecutives(
                    $org,
                    $risk,
                    NotificationTrigger::CriticalScore,
                    "خطر حرج ({$risk->risk_score}/25): {$risk->title_ar}",
                    "Critical risk ({$risk->risk_score}/25): ".($risk->title_en ?: $risk->title_ar),
                    'dash',
                );
            }

            if ($risk->assignee_user_id !== null) {
                $this->notifyAssignee($org, $risk);
            }

            return $risk;
        });
    }

    /**
     * @param  array<string, mixed>  $data
     *
     * @throws AuthorizationException
     */
    public function updateRisk(Risk $risk, User $actor, array $data): Risk
    {
        if (
            isset($data['status'])
            && $data['status'] === RiskStatus::Closed->value
            && ! $actor->role->isExecutive()
        ) {
            throw new AuthorizationException('Direct risk closure requires executive approval.');
        }

        return DB::transaction(function () use ($risk, $actor, $data): Risk {
            $oldValues = [
                'possibility' => $risk->possibility,
                'impact' => $risk->impact,
                'risk_score' => $risk->risk_score,
                'status' => $risk->status->value,
                'assignee_user_id' => $risk->assignee_user_id,
                'responsible_role_label' => $risk->responsible_role_label,
                'closing_date' => $risk->closing_date?->toDateString(),
            ];

            $risk->fill(array_filter([
                'title_ar' => $data['title_ar'] ?? null,
                'title_en' => $data['title_en'] ?? null,
                'department_id' => $data['department_id'] ?? null,
                'category' => isset($data['category']) ? RiskCategory::fromArabicOrSlug((string) $data['category']) : null,
                'indicator_text' => $data['indicator_text'] ?? null,
                'consequences_text' => $data['consequences_text'] ?? null,
                'treatment_plan' => $data['treatment_plan'] ?? null,
                'action_note' => $data['action_note'] ?? null,
                'responsible_role_label' => $data['responsible_role_label'] ?? null,
                'mitigation_cost' => isset($data['mitigation_cost']) ? (float) $data['mitigation_cost'] : null,
                'closing_date' => $data['closing_date'] ?? null,
                'overdue_justification' => $data['overdue_justification'] ?? null,
            ], fn (mixed $v): bool => $v !== null));

            if (array_key_exists('assignee_user_id', $data)) {
                $risk->assignee_user_id = $data['assignee_user_id'] ?: null;
            }

            if (isset($data['possibility'])) {
                $risk->possibility = (int) $data['possibility'];
            }

            if (isset($data['impact'])) {
                $risk->impact = (int) $data['impact'];
            }

            if (isset($data['status'])) {
                $newStatus = RiskStatus::from((string) $data['status']);
                $risk->status = $newStatus;
                if ($newStatus === RiskStatus::Closed) {
                    $risk->closed_at = now();
                } else {
                    $risk->closed_at = null;
                }
            }

            $risk->save();

            $newValues = [
                'possibility' => $risk->possibility,
                'impact' => $risk->impact,
                'risk_score' => $risk->risk_score,
                'status' => $risk->status->value,
                'assignee_user_id' => $risk->assignee_user_id,
                'responsible_role_label' => $risk->responsible_role_label,
                'closing_date' => $risk->closing_date?->toDateString(),
            ];

            $actionType = 'UPDATED';
            $description = "تحديث بيانات الخطر: {$risk->title_ar}";

            if ($oldValues['possibility'] !== $newValues['possibility'] || $oldValues['impact'] !== $newValues['impact']) {
                $actionType = 'SCORE_UPDATED';
                $description = "تحديث التقييم من {$oldValues['risk_score']} إلى {$newValues['risk_score']}";
            } elseif ($oldValues['assignee_user_id'] !== $newValues['assignee_user_id']) {
                $actionType = 'ASSIGNEE_CHANGED';
                $description = 'تحديث إسناد المسؤول عن المعالجة';
            } elseif ($oldValues['status'] !== $newValues['status']) {
                $actionType = 'STATUS_CHANGED';
                $description = "تغيير الحالة من {$oldValues['status']} إلى {$newValues['status']}";
            }

            RiskAuditLog::create([
                'org_id' => $risk->org_id,
                'risk_id' => $risk->id,
                'actor_user_id' => $actor->id,
                'action_type' => $actionType,
                'description' => $description,
                'old_values' => $oldValues,
                'new_values' => $newValues,
                'created_at' => now(),
            ]);

            if ($oldValues['risk_score'] < 20 && $risk->risk_score >= 20) {
                $this->notifyExecutives(
                    $risk->organization,
                    $risk,
                    NotificationTrigger::CriticalScore,
                    "تصاعد الخطر إلى حرج ({$risk->risk_score}/25): {$risk->title_ar}",
                    "Risk escalated to Critical ({$risk->risk_score}/25): ".($risk->title_en ?: $risk->title_ar),
                    'dash',
                );
            }

            if ($oldValues['assignee_user_id'] !== $risk->assignee_user_id && $risk->assignee_user_id !== null) {
                $this->notifyAssignee($risk->organization, $risk);
            }

            return $risk->fresh(['department', 'assignee']);
        });
    }

    public function requestClosure(Risk $risk, User $actor, string $evidence): RiskApproval
    {
        return DB::transaction(function () use ($risk, $actor, $evidence): RiskApproval {
            $oldStatus = $risk->status->value;
            $risk->update([
                'status' => RiskStatus::PendingClosure,
                'closure_evidence' => $evidence,
            ]);

            $approval = RiskApproval::create([
                'org_id' => $risk->org_id,
                'risk_id' => $risk->id,
                'approval_type' => ApprovalType::RiskClosure,
                'requested_by' => $actor->id,
                'decision' => ApprovalDecision::Pending,
                'submission_note' => $evidence,
                'requested_at' => now(),
            ]);

            RiskAuditLog::create([
                'org_id' => $risk->org_id,
                'risk_id' => $risk->id,
                'actor_user_id' => $actor->id,
                'action_type' => 'CLOSURE_REQUESTED',
                'description' => "طلب اعتماد إقفال للخطر: {$risk->title_ar}",
                'old_values' => ['status' => $oldStatus],
                'new_values' => ['status' => RiskStatus::PendingClosure->value, 'evidence' => $evidence],
                'created_at' => now(),
            ]);

            $this->notifyExecutives(
                $risk->organization,
                $risk,
                NotificationTrigger::ApprovalNeeded,
                "طلب اعتماد إقفال جديد: {$risk->title_ar}",
                'New closure approval requested: '.($risk->title_en ?: $risk->title_ar),
                'appr',
            );

            return $approval;
        });
    }

    public function requestDeadlineExtension(Risk $risk, User $actor, string $newDate, string $justification): RiskApproval
    {
        return DB::transaction(function () use ($risk, $actor, $newDate, $justification): RiskApproval {
            $approval = RiskApproval::create([
                'org_id' => $risk->org_id,
                'risk_id' => $risk->id,
                'approval_type' => ApprovalType::DueExtension,
                'requested_by' => $actor->id,
                'decision' => ApprovalDecision::Pending,
                'payload' => ['new_closing_date' => $newDate],
                'submission_note' => $justification,
                'requested_at' => now(),
            ]);

            RiskAuditLog::create([
                'org_id' => $risk->org_id,
                'risk_id' => $risk->id,
                'actor_user_id' => $actor->id,
                'action_type' => 'EXTENSION_REQUESTED',
                'description' => "طلب تمديد موعد الإقفال إلى {$newDate}",
                'old_values' => ['closing_date' => $risk->closing_date?->toDateString()],
                'new_values' => ['proposed_closing_date' => $newDate, 'justification' => $justification],
                'created_at' => now(),
            ]);

            $this->notifyExecutives(
                $risk->organization,
                $risk,
                NotificationTrigger::ApprovalNeeded,
                "طلب تمديد موعد إقفال: {$risk->title_ar}",
                'Deadline extension requested: '.($risk->title_en ?: $risk->title_ar),
                'appr',
            );

            return $approval;
        });
    }

    public function decideApproval(
        RiskApproval $approval,
        User $reviewer,
        ApprovalDecision $decision,
        ?string $note = null,
    ): RiskApproval {
        return DB::transaction(function () use ($approval, $reviewer, $decision, $note): RiskApproval {
            $risk = $approval->risk()->lockForUpdate()->firstOrFail();

            $approval->update([
                'decision' => $decision,
                'reviewed_by' => $reviewer->id,
                'reviewer_note' => $note,
                'decided_at' => now(),
            ]);

            if ($decision === ApprovalDecision::Approved) {
                if ($approval->approval_type === ApprovalType::RiskClosure) {
                    $risk->update([
                        'status' => RiskStatus::Closed,
                        'closed_at' => now(),
                    ]);
                } elseif ($approval->approval_type === ApprovalType::DueExtension && is_array($approval->payload)) {
                    $newDate = $approval->payload['new_closing_date'] ?? null;
                    if (is_string($newDate)) {
                        $risk->update([
                            'closing_date' => $newDate,
                            'extension_count' => $risk->extension_count + 1,
                            'overdue_justification' => $approval->submission_note,
                        ]);
                    }
                } elseif ($approval->approval_type === ApprovalType::ScoreChange && is_array($approval->payload)) {
                    $risk->update([
                        'possibility' => (int) ($approval->payload['possibility'] ?? $risk->possibility),
                        'impact' => (int) ($approval->payload['impact'] ?? $risk->impact),
                    ]);
                } elseif ($approval->approval_type === ApprovalType::SoftDelete) {
                    $risk->delete();
                }

                RiskAuditLog::create([
                    'org_id' => $approval->org_id,
                    'risk_id' => $risk->id,
                    'actor_user_id' => $reviewer->id,
                    'action_type' => 'APPROVED',
                    'description' => "اعتماد طلب ({$approval->approval_type->labelAr()}): {$risk->title_ar}",
                    'new_values' => ['decision' => 'APPROVED', 'note' => $note],
                    'created_at' => now(),
                ]);
            } else {
                if ($approval->approval_type === ApprovalType::RiskClosure && $risk->status === RiskStatus::PendingClosure) {
                    $risk->update([
                        'status' => RiskStatus::UnderProcessing,
                    ]);
                }

                RiskAuditLog::create([
                    'org_id' => $approval->org_id,
                    'risk_id' => $risk->id,
                    'actor_user_id' => $reviewer->id,
                    'action_type' => 'REJECTED',
                    'description' => "رفض طلب ({$approval->approval_type->labelAr()}): {$risk->title_ar}",
                    'new_values' => ['decision' => 'REJECTED', 'note' => $note],
                    'created_at' => now(),
                ]);
            }

            Notification::create([
                'org_id' => $approval->org_id,
                'user_id' => $approval->requested_by,
                'risk_id' => $risk->id,
                'trigger_type' => NotificationTrigger::ApprovalDecided,
                'message_ar' => $decision === ApprovalDecision::Approved
                    ? "تم اعتماد طلبك للخطر: {$risk->title_ar}"
                    : "تم رفض طلبك للخطر: {$risk->title_ar}".($note ? " — {$note}" : ''),
                'message_en' => $decision === ApprovalDecision::Approved
                    ? 'Your request was approved: '.($risk->title_en ?: $risk->title_ar)
                    : 'Your request was rejected: '.($risk->title_en ?: $risk->title_ar).($note ? " — {$note}" : ''),
                'target_tab' => 'appr',
            ]);

            return $approval->fresh(['risk', 'requester', 'reviewer']);
        });
    }

    public function softDeleteRisk(Risk $risk, User $actor): void
    {
        DB::transaction(function () use ($risk, $actor): void {
            $snapshot = [
                'title_ar' => $risk->title_ar,
                'risk_score' => $risk->risk_score,
                'status' => $risk->status->value,
            ];

            $risk->delete();

            RiskAuditLog::create([
                'org_id' => $risk->org_id,
                'risk_id' => $risk->id,
                'actor_user_id' => $actor->id,
                'action_type' => 'SOFT_DELETED',
                'description' => "حذف ناعم للخطر: {$risk->title_ar}",
                'old_values' => $snapshot,
                'created_at' => now(),
            ]);
        });
    }

    private function notifyExecutives(
        Organization $org,
        Risk $risk,
        NotificationTrigger $trigger,
        string $messageAr,
        string $messageEn,
        string $targetTab,
    ): void {
        $recipients = User::query()
            ->where('org_id', $org->id)
            ->whereIn('role', [UserRole::Gm->value, UserRole::SuperAdmin->value])
            ->get();

        foreach ($recipients as $recipient) {
            Notification::create([
                'org_id' => $org->id,
                'user_id' => $recipient->id,
                'risk_id' => $risk->id,
                'trigger_type' => $trigger,
                'message_ar' => $messageAr,
                'message_en' => $messageEn,
                'target_tab' => $targetTab,
            ]);
        }
    }

    private function notifyAssignee(Organization $org, Risk $risk): void
    {
        if ($risk->assignee_user_id === null) {
            return;
        }

        Notification::create([
            'org_id' => $org->id,
            'user_id' => $risk->assignee_user_id,
            'risk_id' => $risk->id,
            'trigger_type' => NotificationTrigger::TaskAssigned,
            'message_ar' => "تم إسناد خطر لك: {$risk->title_ar}",
            'message_en' => 'A risk has been assigned to you: '.($risk->title_en ?: $risk->title_ar),
            'target_tab' => 'mine',
        ]);
    }
}
