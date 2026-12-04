<?php

namespace App\Models;

use App\Enums\NotificationTrigger;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property string $org_id
 * @property int $user_id
 * @property string|null $risk_id
 * @property NotificationTrigger $trigger_type
 * @property string $message_ar
 * @property string $message_en
 * @property string|null $target_tab
 * @property bool $is_read
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Organization|null $organization
 * @property-read User|null $user
 * @property-read Risk|null $risk
 */
class Notification extends Model
{
    use HasUuids;

    protected $fillable = [
        'org_id',
        'user_id',
        'risk_id',
        'trigger_type',
        'message_ar',
        'message_en',
        'target_tab',
        'is_read',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'trigger_type' => NotificationTrigger::class,
            'is_read' => 'boolean',
        ];
    }

    /** @return BelongsTo<Organization, $this> */
    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class, 'org_id');
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /** @return BelongsTo<Risk, $this> */
    public function risk(): BelongsTo
    {
        return $this->belongsTo(Risk::class, 'risk_id')->withTrashed();
    }
}
