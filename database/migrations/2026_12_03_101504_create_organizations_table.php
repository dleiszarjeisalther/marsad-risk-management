<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('organizations', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->string('name_ar');
            $table->string('name_en');
            $table->json('specialty_tags');
            $table->string('default_locale', 10)->default('ar-SA');
            $table->decimal('available_cash', 14, 2)->default(7000000);
            $table->decimal('monthly_payroll', 14, 2)->default(450000);
            $table->decimal('overdue_fees_total', 14, 2)->default(0);
            $table->boolean('is_demo')->default(false);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('organizations');
    }
};
