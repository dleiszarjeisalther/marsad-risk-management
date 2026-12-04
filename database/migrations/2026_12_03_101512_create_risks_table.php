<?php

use App\Enums\RiskStatus;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('risks', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('org_id')->constrained('organizations')->cascadeOnDelete();
            $table->foreignUuid('department_id')->constrained('departments')->restrictOnDelete();
            $table->string('category', 32);
            $table->string('title_ar', 255);
            $table->string('title_en', 255)->nullable();
            $table->text('cause_ar')->nullable();
            $table->text('indicator_text');
            $table->text('consequences_text');
            $table->unsignedTinyInteger('possibility');
            $table->unsignedTinyInteger('impact');
            $table->unsignedTinyInteger('risk_score');
            $table->string('severity_level', 20);
            $table->string('responsible_role_label', 100);
            $table->foreignId('assignee_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('status', 32)->default(RiskStatus::Open->value);
            $table->text('treatment_plan');
            $table->text('action_note')->nullable();
            $table->text('closure_evidence')->nullable();
            $table->date('closing_date')->nullable();
            $table->date('original_closing_date')->nullable();
            $table->unsignedInteger('extension_count')->default(0);
            $table->text('overdue_justification')->nullable();
            $table->decimal('mitigation_cost', 14, 2)->default(0);
            $table->string('auto_source_note')->nullable();
            $table->string('source_type', 32)->default('MANUAL');
            $table->foreignId('created_by')->constrained('users');
            $table->timestamp('closed_at')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['org_id', 'department_id', 'status'], 'idx_risks_org_dept_status');
            $table->index(['org_id', 'possibility', 'impact'], 'idx_risks_heatmap_coords');
            $table->index(['org_id', 'risk_score', 'impact'], 'idx_risks_top_score');
            $table->index(['org_id', 'assignee_user_id', 'status'], 'idx_risks_assignee');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('risks');
    }
};
