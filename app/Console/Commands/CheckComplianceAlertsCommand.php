<?php

namespace App\Console\Commands;

use App\Enums\NotificationTrigger;
use App\Enums\RiskCategory;
use App\Enums\RiskStatus;
use App\Enums\UserRole;
use App\Models\Notification;
use App\Models\Risk;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Collection;

class CheckComplianceAlertsCommand extends Command
{
    protected $signature = 'marsad:check-compliance-alerts';

    protected $description = 'Generate 60-day regulatory expiration alerts and overdue risk closure notifications.';

    public function handle(): int
    {
        $today = now()->startOfDay();
        $threshold = $today->copy()->addDays(60);
        $created = 0;

        $expiringRisks = Risk::query()
            ->where('status', '!=', RiskStatus::Closed->value)
            ->whereIn('category', [RiskCategory::Compliance->value, RiskCategory::Hr->value])
            ->whereNotNull('closing_date')
            ->whereDate('closing_date', '>=', $today->toDateString())
            ->whereDate('closing_date', '<=', $threshold->toDateString())
            ->with(['department'])
            ->get();

        foreach ($expiringRisks as $risk) {
            $recipients = $this->complianceRecipients($risk);

            foreach ($recipients as $user) {
                $exists = Notification::query()
                    ->where('user_id', $user->id)
                    ->where('risk_id', $risk->id)
                    ->where('trigger_type', NotificationTrigger::Expiry60Days->value)
                    ->where('is_read', false)
                    ->exists();

                if ($exists) {
                    continue;
                }

                $daysLeft = (int) $today->diffInDays($risk->closing_date, false);

                Notification::create([
                    'org_id' => $risk->org_id,
                    'user_id' => $user->id,
                    'risk_id' => $risk->id,
                    'trigger_type' => NotificationTrigger::Expiry60Days,
                    'message_ar' => "تنبيه انتهاء صلاحية ({$daysLeft} يوم): {$risk->title_ar}",
                    'message_en' => "60-day expiration alert ({$daysLeft} days left): ".($risk->title_en ?: $risk->title_ar),
                    'target_tab' => 'close',
                ]);
                $created++;
            }
        }

        $overdueRisks = Risk::query()
            ->where('status', '!=', RiskStatus::Closed->value)
            ->whereNotNull('closing_date')
            ->whereDate('closing_date', '<', $today->toDateString())
            ->with(['department'])
            ->get();

        foreach ($overdueRisks as $risk) {
            $recipients = $this->complianceRecipients($risk);

            foreach ($recipients as $user) {
                $exists = Notification::query()
                    ->where('user_id', $user->id)
                    ->where('risk_id', $risk->id)
                    ->where('trigger_type', NotificationTrigger::OverdueClosure->value)
                    ->where('is_read', false)
                    ->exists();

                if ($exists) {
                    continue;
                }

                Notification::create([
                    'org_id' => $risk->org_id,
                    'user_id' => $user->id,
                    'risk_id' => $risk->id,
                    'trigger_type' => NotificationTrigger::OverdueClosure,
                    'message_ar' => "تجاوز موعد الإقفال: {$risk->title_ar}",
                    'message_en' => 'Overdue risk closure: '.($risk->title_en ?: $risk->title_ar),
                    'target_tab' => 'close',
                ]);
                $created++;
            }
        }

        $this->info("Generated {$created} compliance/overdue alert(s).");

        return self::SUCCESS;
    }

    /**
     * @return Collection<int, User>
     */
    private function complianceRecipients(Risk $risk)
    {
        $userIds = collect();

        if ($risk->assignee_user_id !== null) {
            $userIds->push($risk->assignee_user_id);
        }

        if ($risk->department?->manager_user_id !== null) {
            $userIds->push($risk->department->manager_user_id);
        }

        // Route to HR/Compliance department staff and executives
        $orgUsers = User::query()
            ->where('org_id', $risk->org_id)
            ->where(function ($query) use ($risk): void {
                $query->where('department_id', $risk->department_id)
                    ->orWhereIn('role', [UserRole::SuperAdmin->value, UserRole::Gm->value]);
            })
            ->pluck('id');

        return User::query()
            ->whereIn('id', $userIds->merge($orgUsers)->unique())
            ->get();
    }
}
