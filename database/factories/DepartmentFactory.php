<?php

namespace Database\Factories;

use App\Models\Department;
use App\Models\Organization;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Department>
 */
class DepartmentFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'org_id' => Organization::factory(),
            'code' => strtoupper(fake()->unique()->lexify('DEPT_????')),
            'name_ar' => 'قسم '.fake()->word(),
            'name_en' => fake()->word().' Department',
            'manager_user_id' => null,
        ];
    }
}
