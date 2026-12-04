<?php

namespace App\Models;

use App\Enums\RiskCategory;
use App\Enums\RiskStatus;
use App\Enums\SeverityLevel;
use Carbon\CarbonInterface;
use Database\Factories\RiskFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * @property string $id
 * @property string $org_id
 * @property string $department_id
 * @property RiskCategory $category
 * @property string $title_ar
 * @property string|null $title_en
 * @property string|null $cause_ar
 * @property string|null $indicator_text
 * @property string|null $consequences_text
 * @property int $possibility
 * @property int $impact
 * @property int $risk_score
 * @property SeverityLevel $severity_level
 * @property string|null $responsible_role_label
 * @property int|null $assignee_user_id
 * @property RiskStatus $status
 * @property string|null $treatment_plan
 * @property string|null $action_note
 * @property string|null $closure_evidence
 * @property CarbonInterface|null $closing_date
 * @property CarbonInterface|null $original_closing_date
 * @property int $extension_count
 * @property string|null $overdue_justification
 * @property float $mitigation_cost
 * @property string|null $auto_source_note
 * @property string|null $source_type
 * @property int|null $created_by
 * @property CarbonInterface|null $closed_at
 * @property CarbonInterface|null $created_at
 * @property CarbonInterface|null $updated_at
 * @property CarbonInterface|null $deleted_at
 * @property-read Organization|null $organization
 * @property-read Department|null $department
 * @property-read User|null $assignee
 * @property-read User|null $creator
 */
class Risk extends Model
{
    /** @use HasFactory<RiskFactory> */
    use HasFactory, HasUuids, SoftDeletes;

    protected $fillable = [
        'org_id',
        'department_id',
        'category',
        'title_ar',
        'title_en',
        'cause_ar',
        'indicator_text',
        'consequences_text',
        'possibility',
        'impact',
        'risk_score',
        'severity_level',
        'responsible_role_label',
        'assignee_user_id',
        'status',
        'treatment_plan',
        'action_note',
        'closure_evidence',
        'closing_date',
        'original_closing_date',
        'extension_count',
        'overdue_justification',
        'mitigation_cost',
        'auto_source_note',
        'source_type',
        'created_by',
        'closed_at',
    ];

    protected static function booted(): void
    {
        static::saving(function (Risk $risk): void {
            $possibility = max(1, min(5, (int) $risk->possibility));
            $impact = max(1, min(5, (int) $risk->impact));

            $risk->possibility = $possibility;
            $risk->impact = $impact;
            $risk->risk_score = $possibility * $impact;
            $risk->severity_level = SeverityLevel::fromScore($risk->risk_score);

            if ($risk->closing_date === null) {
                $days = $risk->severity_level->slaDays();
                $risk->closing_date = now()->addDays($days)->startOfDay();
            }

            if ($risk->original_closing_date === null) {
                $risk->original_closing_date = $risk->closing_date;
            }
        });
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'category' => RiskCategory::class,
            'possibility' => 'integer',
            'impact' => 'integer',
            'risk_score' => 'integer',
            'severity_level' => SeverityLevel::class,
            'status' => RiskStatus::class,
            'closing_date' => 'date:Y-m-d',
            'original_closing_date' => 'date:Y-m-d',
            'extension_count' => 'integer',
            'mitigation_cost' => 'float',
            'closed_at' => 'datetime',
        ];
    }

    /**
     * @param  Builder<Risk>  $query
     * @return Builder<Risk>
     */
    public function scopeForOrganization(Builder $query, string $orgId): Builder
    {
        return $query->where('org_id', $orgId);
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

    /** @return BelongsTo<User, $this> */
    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assignee_user_id');
    }

    /** @return BelongsTo<User, $this> */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /** @return HasMany<RiskApproval, $this> */
    public function approvals(): HasMany
    {
        return $this->hasMany(RiskApproval::class, 'risk_id');
    }

    /** @return HasMany<RiskAuditLog, $this> */
    public function auditLogs(): HasMany
    {
        return $this->hasMany(RiskAuditLog::class, 'risk_id');
    }
}
