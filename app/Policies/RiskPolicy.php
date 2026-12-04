<?php

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\Risk;
use App\Models\RiskApproval;
use App\Models\User;

class RiskPolicy
{
    public function view(User $user, Risk $risk): bool
    {
        return $user->org_id !== null && $user->org_id === $risk->org_id;
    }

    public function create(User $user): bool
    {
        if ($user->role === UserRole::Auditor) {
            return false;
        }

        return $user->role->isLead() || $user->can_add_risk;
    }

    public function update(User $user, Risk $risk): bool
    {
        if (! $this->view($user, $risk) || $user->role === UserRole::Auditor) {
            return false;
        }

        if ($user->role->isExecutive()) {
            return true;
        }

        if ($user->role === UserRole::DeptManager) {
            return $user->department_id === null || $user->department_id === $risk->department_id;
        }

        return $risk->assignee_user_id === $user->id || $risk->created_by === $user->id;
    }

    public function requestClosure(User $user, Risk $risk): bool
    {
        return $this->update($user, $risk);
    }

    public function delete(User $user, Risk $risk): bool
    {
        if (! $this->view($user, $risk)) {
            return false;
        }

        return $user->role->isExecutive();
    }

    public function decideApproval(User $user, RiskApproval $approval): bool
    {
        if ($user->org_id === null || $user->org_id !== $approval->org_id) {
            return false;
        }

        if ($user->role === UserRole::Auditor || $user->role === UserRole::RiskOwner) {
            return false;
        }

        if ($approval->requested_by === $user->id) {
            return false;
        }

        if ($user->role->isExecutive()) {
            return true;
        }

        // Department manager can only decide non-critical items in their own department
        $risk = $approval->risk;
        if ($risk === null || $risk->risk_score >= 20) {
            return false;
        }

        return $user->department_id !== null && $user->department_id === $risk->department_id;
    }
}
