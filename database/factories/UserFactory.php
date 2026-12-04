<?php

namespace Database\Factories;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    protected static ?string $password;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = fake()->name();

        return [
            'name' => $name,
            'name_ar' => $name,
            'email' => fake()->unique()->safeEmail(),
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make('password'),
            'remember_token' => Str::random(10),
            'role' => UserRole::RiskOwner,
            'job_title_ar' => 'موظف',
            'job_title_en' => 'Risk Owner',
            'can_add_risk' => true,
            'can_evaluate' => false,
            'can_manage_employees' => false,
            'is_active' => true,
            'two_factor_secret' => null,
            'two_factor_recovery_codes' => null,
            'two_factor_confirmed_at' => null,
        ];
    }

    public function unverified(): static
    {
        return $this->state(fn (array $attributes) => [
            'email_verified_at' => null,
        ]);
    }

    public function withTwoFactor(): static
    {
        return $this->state(fn (array $attributes) => [
            'two_factor_secret' => encrypt('secret'),
            'two_factor_recovery_codes' => encrypt(json_encode(['recovery-code-1'])),
            'two_factor_confirmed_at' => now(),
        ]);
    }

    public function superAdmin(): static
    {
        return $this->state(fn () => [
            'role' => UserRole::SuperAdmin,
            'can_add_risk' => true,
            'can_evaluate' => true,
            'can_manage_employees' => true,
        ]);
    }

    public function gm(): static
    {
        return $this->state(fn () => [
            'role' => UserRole::Gm,
            'can_add_risk' => true,
            'can_evaluate' => true,
            'can_manage_employees' => true,
        ]);
    }

    public function deptManager(): static
    {
        return $this->state(fn () => [
            'role' => UserRole::DeptManager,
            'can_add_risk' => true,
            'can_evaluate' => true,
        ]);
    }

    public function auditor(): static
    {
        return $this->state(fn () => [
            'role' => UserRole::Auditor,
            'can_add_risk' => false,
            'can_evaluate' => false,
        ]);
    }
}
