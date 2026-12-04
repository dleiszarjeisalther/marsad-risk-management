<?php

namespace App\Models;

use App\Enums\UserRole;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;

/**
 * @property int $id
 * @property string|null $org_id
 * @property string|null $department_id
 * @property string|null $employee_code
 * @property string $name
 * @property string|null $name_ar
 * @property UserRole $role
 * @property string|null $job_title_ar
 * @property string|null $job_title_en
 * @property string|null $duties
 * @property bool $can_add_risk
 * @property bool $can_evaluate
 * @property bool $can_manage_employees
 * @property bool $is_active
 * @property string $email
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'org_id',
    'department_id',
    'employee_code',
    'name',
    'name_ar',
    'role',
    'job_title_ar',
    'job_title_en',
    'duties',
    'can_add_risk',
    'can_evaluate',
    'can_manage_employees',
    'is_active',
    'email',
    'email_verified_at',
    'password',
])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
            'role' => UserRole::class,
            'can_add_risk' => 'boolean',
            'can_evaluate' => 'boolean',
            'can_manage_employees' => 'boolean',
            'is_active' => 'boolean',
        ];
    }

    /** @return BelongsTo<Organization, $this> */
    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class, 'org_id');
    }

    /** @return BelongsTo<Department, $this> */
    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class, 'department_id');
    }

    /** @return HasMany<Risk, $this> */
    public function assignedRisks(): HasMany
    {
        return $this->hasMany(Risk::class, 'assignee_user_id');
    }

    /** @return HasMany<Notification, $this> */
    public function marsadNotifications(): HasMany
    {
        return $this->hasMany(Notification::class, 'user_id');
    }
}
