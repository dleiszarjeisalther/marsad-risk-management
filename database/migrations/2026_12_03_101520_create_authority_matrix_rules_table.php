<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('authority_matrix_rules', function (Blueprint $table): void {
            $table->id();
            $table->foreignUuid('org_id')->constrained('organizations')->cascadeOnDelete();
            $table->string('procedure_key', 40);
            $table->string('label_ar');
            $table->string('label_en');
            $table->unsignedTinyInteger('approval_levels')->default(2);
            $table->timestamps();

            $table->unique(['org_id', 'procedure_key']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('authority_matrix_rules');
    }
};
