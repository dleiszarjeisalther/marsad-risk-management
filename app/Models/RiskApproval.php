<?php

namespace App\Models;

use App\Enums\ApprovalDecision;
use App\Enums\ApprovalType;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property string $org_id
 * @property string $risk_id
 * @property ApprovalType $approval_type
 * @property int $requested_by
 * @property int|null $reviewed_by
 * @property ApprovalDecision $decision
 * @property array<string, mixed>|null $payload
 * @property string|null $submission_note
 * @property string|null $reviewer_note
 * @property Carbon|null $requested_at
 * @property Carbon|null $decided_at
 * @property-read Organization|null $organization
 * @property-read Risk|null $risk
 * @property-read User|null $requester
 * @property-read User|null $reviewer
 */
class RiskApproval extends Model
{
    use HasUuids;

    protected $fillable = [
        'org_id',
        'risk_id',
        'approval_type',
        'requested_by',
        'reviewed_by',
        'decision',
        'payload',
        'submission_note',
        'reviewer_note',
        'requested_at',
        'decided_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'approval_type' => ApprovalType::class,
            'decision' => ApprovalDecision::class,
            'payload' => 'array',
            'requested_at' => 'datetime',
            'decided_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Organization, $this> */
    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class, 'org_id');
    }

    /** @return BelongsTo<Risk, $this> */
    public function risk(): BelongsTo
    {
        return $this->belongsTo(Risk::class, 'risk_id')->withTrashed();
    }

    /** @return BelongsTo<User, $this> */
    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requested_by');
    }

    /** @return BelongsTo<User, $this> */
    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }
}
