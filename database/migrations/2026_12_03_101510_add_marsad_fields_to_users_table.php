<?php

use App\Enums\UserRole;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->foreignUuid('org_id')->nullable()->after('id')->constrained('organizations')->cascadeOnDelete();
            $table->foreignUuid('department_id')->nullable()->after('org_id')->constrained('departments')->nullOnDelete();
            $table->string('employee_code', 20)->nullable()->after('email');
            $table->string('name_ar')->nullable()->after('name');
            $table->string('role', 30)->default(UserRole::RiskOwner->value)->after('name_ar');
            $table->string('job_title_ar')->nullable()->after('role');
            $table->string('job_title_en')->nullable()->after('job_title_ar');
            $table->text('duties')->nullable()->after('job_title_en');
            $table->boolean('can_add_risk')->default(true)->after('duties');
            $table->boolean('can_evaluate')->default(false)->after('can_add_risk');
            $table->boolean('can_manage_employees')->default(false)->after('can_evaluate');
            $table->boolean('is_active')->default(true)->after('can_manage_employees');

            $table->index(['org_id', 'role']);
            $table->index(['org_id', 'employee_code']);
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('department_id');
            $table->dropConstrainedForeignId('org_id');
            $table->dropColumn([
                'employee_code',
                'name_ar',
                'role',
                'job_title_ar',
                'job_title_en',
                'duties',
                'can_add_risk',
                'can_evaluate',
                'can_manage_employees',
                'is_active',
            ]);
        });
    }
};
