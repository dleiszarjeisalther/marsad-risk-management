<?php

use App\Enums\ApprovalDecision;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('risk_approvals', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('org_id')->constrained('organizations')->cascadeOnDelete();
            $table->foreignUuid('risk_id')->constrained('risks')->cascadeOnDelete();
            $table->string('approval_type', 32);
            $table->foreignId('requested_by')->constrained('users');
            $table->foreignId('reviewed_by')->nullable()->constrained('users');
            $table->string('decision', 20)->default(ApprovalDecision::Pending->value);
            $table->json('payload')->nullable();
            $table->text('submission_note')->nullable();
            $table->text('reviewer_note')->nullable();
            $table->timestamp('requested_at')->useCurrent();
            $table->timestamp('decided_at')->nullable();
            $table->timestamps();

            $table->index(['org_id', 'decision', 'requested_at'], 'idx_approvals_pending');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('risk_approvals');
    }
};
