<?php

namespace Database\Factories;

use App\Models\Organization;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Organization>
 */
class OrganizationFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name_ar' => 'مكتب '.fake()->company(),
            'name_en' => fake()->company().' Engineering Consultants',
            'specialty_tags' => ['common', 'mep', 'pm'],
            'default_locale' => 'ar-SA',
            'available_cash' => 5000000,
            'monthly_payroll' => 350000,
            'overdue_fees_total' => 0,
            'is_demo' => false,
        ];
    }
}
