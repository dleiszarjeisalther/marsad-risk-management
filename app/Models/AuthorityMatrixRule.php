<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $org_id
 * @property string $procedure_key
 * @property string $label_ar
 * @property string $label_en
 * @property int $approval_levels
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Organization|null $organization
 */
class AuthorityMatrixRule extends Model
{
    protected $fillable = [
        'org_id',
        'procedure_key',
        'label_ar',
        'label_en',
        'approval_levels',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'approval_levels' => 'integer',
        ];
    }

    /** @return BelongsTo<Organization, $this> */
    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class, 'org_id');
    }
}
