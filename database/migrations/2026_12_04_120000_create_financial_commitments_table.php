<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('financial_commitments', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('org_id')->constrained('organizations')->cascadeOnDelete();
            $table->string('item', 255);
            $table->string('category', 64);
            $table->decimal('amount', 14, 2);
            $table->date('due_date');
            $table->string('status', 32);
            $table->foreignId('imported_by')->constrained('users');
            $table->timestamps();
            $table->index(['org_id', 'status', 'due_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('financial_commitments');
    }
};
