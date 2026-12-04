<?php

namespace App\Console\Commands;

use App\Enums\UserRole;
use App\Models\Department;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class BootstrapMarsadCommand extends Command
{
    protected $signature = 'marsad:bootstrap {name_ar} {employee_code : 4-20 digit administrator code} {--name-en=}';
    protected $description = 'Create the first empty Marsad organization and administrator.';

    public function handle(): int
    {
        if (Organization::query()->exists()) { $this->error('An organization already exists.'); return self::FAILURE; }
        $code = (string) $this->argument('employee_code');
        if (! preg_match('/^\d{4,20}$/', $code) || User::where('employee_code', $code)->exists()) { $this->error('Employee code must be unique and contain 4-20 digits.'); return self::FAILURE; }
        DB::transaction(function () use ($code): void {
            $org = Organization::create(['name_ar' => $this->argument('name_ar'), 'name_en' => $this->option('name-en') ?: $this->argument('name_ar'), 'specialty_tags' => [], 'default_locale' => 'ar-SA', 'available_cash' => 0, 'monthly_payroll' => 0, 'is_demo' => false]);
            $dept = Department::create(['org_id' => $org->id, 'code' => 'ADMIN', 'name_ar' => 'الإدارة', 'name_en' => 'Management']);
            User::create(['org_id' => $org->id, 'department_id' => $dept->id, 'employee_code' => $code, 'name' => 'Administrator', 'name_ar' => 'مسؤول النظام', 'email' => 'admin-'.$org->id.'@marsad.local', 'email_verified_at' => now(), 'password' => 'temporary-disabled', 'role' => UserRole::SuperAdmin, 'can_add_risk' => true, 'can_evaluate' => true, 'can_manage_employees' => true, 'is_active' => true]);
        });
        $this->info('Empty Marsad workspace created.'); return self::SUCCESS;
    }
}
