<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('risk_audit_logs', function (Blueprint $table): void {
            $table->id();
            $table->foreignUuid('org_id')->constrained('organizations')->cascadeOnDelete();
            $table->foreignUuid('risk_id')->nullable()->constrained('risks')->cascadeOnDelete();
            $table->foreignId('actor_user_id')->constrained('users');
            $table->string('action_type', 50);
            $table->text('description')->nullable();
            $table->json('old_values')->nullable();
            $table->json('new_values')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['org_id', 'risk_id', 'created_at'], 'idx_audit_org_risk');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('risk_audit_logs');
    }
};
