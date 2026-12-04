<?php

namespace App\Http\Controllers\Marsad;

use App\Enums\NotificationTrigger;
use App\Enums\RiskStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Marsad\StoreEmployeeRequest;
use App\Http\Requests\Marsad\UpdateEmployeeRequest;
use App\Models\Department;
use App\Models\Notification;
use App\Models\Risk;
use App\Models\RiskAuditLog;
use App\Models\User;
use App\Services\MarsadContextService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Inertia\Inertia;

class TeamController extends Controller
{
    public function __construct(
        private readonly MarsadContextService $context,
    ) {}

    public function store(StoreEmployeeRequest $request): RedirectResponse
    {
        $org = $this->context->resolveOrganization($request);
        $actor = $this->context->resolveActor($request, $org);

        if (! $actor->role->isExecutive() && ! $actor->can_manage_employees) {
            abort(403, 'Unauthorized to add employees.');
        }

        $validated = $request->validated();

        $createdEmployeeCode = null;

        DB::transaction(function () use ($org, $validated, &$createdEmployeeCode): void {
            $deptId = $validated['department_id'] ?? null;
            if ($deptId === null && ! empty($validated['new_department_name'])) {
                $dept = Department::create([
                    'org_id' => $org->id,
                    'code' => strtoupper(Str::slug($validated['new_department_name'], '_')) ?: 'DEPT_'.rand(10, 99),
                    'name_ar' => $validated['new_department_name'],
                    'name_en' => $validated['new_department_name'],
                ]);
                $deptId = $dept->id;
            }

            if ($deptId === null) {
                $deptId = Department::where('org_id', $org->id)->value('id');
            }

            $role = UserRole::from($validated['role']);
            $maxCode = (int) User::max('employee_code');
            $nextCode = (string) max(1100, $maxCode + 1);
            while (User::where('employee_code', $nextCode)->exists()) {
                $nextCode = (string) ((int) $nextCode + 1);
            }
            $createdEmployeeCode = $nextCode;

            $user = User::create([
                'org_id' => $org->id,
                'department_id' => $deptId,
                'employee_code' => $nextCode,
                'name' => $validated['name_en'] ?? $validated['name_ar'],
                'name_ar' => $validated['name_ar'],
                'email' => 'emp.'.$nextCode.'.'.Str::random(4).'@marsad.test',
                'email_verified_at' => now(),
                'password' => Hash::make(Str::password(16)),
                'role' => $role,
                'job_title_ar' => $validated['job_title_ar'] ?? $role->labelAr(),
                'job_title_en' => $role->labelEn(),
                'duties' => $validated['duties'] ?? null,
                'can_add_risk' => $validated['can_add_risk'] ?? ($role !== UserRole::Auditor),
                'can_evaluate' => $validated['can_evaluate'] ?? $role->isLead(),
                'can_manage_employees' => $role->isExecutive(),
                'is_active' => true,
            ]);

            if ($role === UserRole::DeptManager && $deptId !== null) {
                Department::where('id', $deptId)
                    ->whereNull('manager_user_id')
                    ->update(['manager_user_id' => $user->id]);
            }
        });

        $isArabic = $request->session()->get('marsad_locale', 'ar') !== 'en';
        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $isArabic
                ? "تمت إضافة الموظف. رمز الدخول الخاص به: {$createdEmployeeCode}. سلّمه له بشكل خاص."
                : "Employee added. Their login code is {$createdEmployeeCode}. Share it privately.",
        ]);

        return back();
    }

    public function autoAssign(Request $request): RedirectResponse
    {
        $org = $this->context->resolveOrganization($request);
        $actor = $this->context->resolveActor($request, $org);

        if (! $actor->role->isExecutive()) {
            abort(403, 'Only executives can auto-assign unassigned risks.');
        }

        DB::transaction(function () use ($org, $actor): void {
            $departments = Department::where('org_id', $org->id)->get()->keyBy('id');
            $unassigned = Risk::forOrganization($org->id)
                ->whereNull('assignee_user_id')
                ->where('status', '!=', RiskStatus::Closed->value)
                ->get();

            foreach ($unassigned as $risk) {
                $dept = $departments->get($risk->department_id);
                if ($dept === null || $dept->manager_user_id === null) {
                    continue;
                }

                $risk->update(['assignee_user_id' => $dept->manager_user_id]);

                RiskAuditLog::create([
                    'org_id' => $org->id,
                    'risk_id' => $risk->id,
                    'actor_user_id' => $actor->id,
                    'action_type' => 'ASSIGNEE_CHANGED',
                    'description' => "توزيع تلقائي على مدير القسم: {$risk->title_ar}",
                    'new_values' => ['assignee_user_id' => $dept->manager_user_id],
                    'created_at' => now(),
                ]);

                Notification::create([
                    'org_id' => $org->id,
                    'user_id' => $dept->manager_user_id,
                    'risk_id' => $risk->id,
                    'trigger_type' => NotificationTrigger::TaskAssigned,
                    'message_ar' => "تم إسناد خطر القسم لك: {$risk->title_ar}",
                    'message_en' => 'Department risk assigned to you: '.($risk->title_en ?: $risk->title_ar),
                    'target_tab' => 'mine',
                ]);
            }
        });

        return back();
    }

    public function update(UpdateEmployeeRequest $request, User $user): RedirectResponse
    {
        $org = $this->context->resolveOrganization($request);
        $actor = $this->context->resolveActor($request, $org);

        if (! $actor->role->isExecutive()) {
            abort(403, 'Only executives can edit employees.');
        }

        abort_unless($user->org_id === $org->id, 404);

        $validated = $request->validated();

        if ($actor->id === $user->id) {
            $role = $user->role;
            $validated['can_manage_employees'] = true;
        } else {
            $role = UserRole::from($validated['role']);
        }

        DB::transaction(function () use ($org, $user, $role, $validated): void {
            $departmentId = $validated['department_id'] ?? null;

            if ($departmentId !== null) {
                abort_unless(
                    Department::where('id', $departmentId)->where('org_id', $org->id)->exists(),
                    404,
                );
            }

            $user->update([
                'name' => $validated['name_en'] ?? $validated['name_ar'],
                'name_ar' => $validated['name_ar'],
                'department_id' => $departmentId,
                'role' => $role,
                'job_title_ar' => $validated['job_title_ar'] ?? null,
                'job_title_en' => $validated['job_title_en'] ?? null,
                'duties' => $validated['duties'] ?? null,
                'can_add_risk' => $validated['can_add_risk'],
                'can_evaluate' => $validated['can_evaluate'],
                'can_manage_employees' => $validated['can_manage_employees'],
            ]);

            if ($role === UserRole::DeptManager && $departmentId !== null) {
                Department::where('id', $departmentId)
                    ->where('org_id', $org->id)
                    ->where(function ($query) use ($user): void {
                        $query->whereNull('manager_user_id')
                            ->orWhere('manager_user_id', $user->id);
                    })
                    ->update(['manager_user_id' => $user->id]);
            }
        });

        $isArabic = $request->session()->get('marsad_locale', 'ar') !== 'en';
        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $isArabic ? 'تم تحديث بيانات الموظف.' : 'Employee updated.',
        ]);

        return back();
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        $org = $this->context->resolveOrganization($request);
        $actor = $this->context->resolveActor($request, $org);

        if (! $actor->role->isExecutive() && ! $actor->can_manage_employees) {
            abort(403, 'Unauthorized to remove employees.');
        }

        abort_unless($user->org_id === $org->id, 404);
        abort_if($user->id === $actor->id, 422, 'You cannot remove your own account.');
        $user->update(['is_active' => false]);

        return back();
    }
}
