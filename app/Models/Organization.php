<?php

namespace App\Models;

use Database\Factories\OrganizationFactory;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property string $name_ar
 * @property string $name_en
 * @property array<int, string>|null $specialty_tags
 * @property string $default_locale
 * @property float $available_cash
 * @property float $monthly_payroll
 * @property float $overdue_fees_total
 * @property bool $is_demo
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class Organization extends Model
{
    /** @use HasFactory<OrganizationFactory> */
    use HasFactory, HasUuids;

    protected $fillable = [
        'name_ar',
        'name_en',
        'specialty_tags',
        'default_locale',
        'available_cash',
        'monthly_payroll',
        'overdue_fees_total',
        'is_demo',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'specialty_tags' => 'array',
            'available_cash' => 'float',
            'monthly_payroll' => 'float',
            'overdue_fees_total' => 'float',
            'is_demo' => 'boolean',
        ];
    }

    /** @return HasMany<Department, $this> */
    public function departments(): HasMany
    {
        return $this->hasMany(Department::class, 'org_id');
    }

    /** @return HasMany<User, $this> */
    public function users(): HasMany
    {
        return $this->hasMany(User::class, 'org_id');
    }

    /** @return HasMany<Risk, $this> */
    public function risks(): HasMany
    {
        return $this->hasMany(Risk::class, 'org_id');
    }

    /** @return HasMany<RiskApproval, $this> */
    public function approvals(): HasMany
    {
        return $this->hasMany(RiskApproval::class, 'org_id');
    }

    /** @return HasMany<RiskAuditLog, $this> */
    public function auditLogs(): HasMany
    {
        return $this->hasMany(RiskAuditLog::class, 'org_id');
    }

    /** @return HasMany<AuthorityMatrixRule, $this> */
    public function authorityMatrixRules(): HasMany
    {
        return $this->hasMany(AuthorityMatrixRule::class, 'org_id');
    }

    /** @return HasMany<FinancialCommitment, $this> */
    public function financialCommitments(): HasMany
    {
        return $this->hasMany(FinancialCommitment::class, 'org_id');
    }

    /** @return HasMany<ReportDocument, $this> */
    public function reportDocuments(): HasMany
    {
        return $this->hasMany(ReportDocument::class, 'org_id');
    }
}
