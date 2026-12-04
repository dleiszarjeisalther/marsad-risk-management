<?php

namespace Database\Factories;

use App\Enums\RiskCategory;
use App\Enums\RiskStatus;
use App\Models\Department;
use App\Models\Organization;
use App\Models\Risk;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Risk>
 */
class RiskFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $possibility = fake()->numberBetween(1, 5);
        $impact = fake()->numberBetween(1, 5);

        return [
            'org_id' => Organization::factory(),
            'department_id' => Department::factory(),
            'category' => fake()->randomElement(RiskCategory::cases()),
            'title_ar' => fake()->sentence(5),
            'title_en' => fake()->sentence(5),
            'cause_ar' => fake()->sentence(8),
            'indicator_text' => fake()->sentence(4),
            'consequences_text' => fake()->sentence(8),
            'possibility' => $possibility,
            'impact' => $impact,
            'responsible_role_label' => 'مدير القسم',
            'assignee_user_id' => null,
            'status' => RiskStatus::Open,
            'treatment_plan' => fake()->sentence(10),
            'closing_date' => now()->addDays(45)->toDateString(),
            'source_type' => 'MANUAL',
            'created_by' => User::factory(),
        ];
    }
}
