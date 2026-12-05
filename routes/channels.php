<?php

use App\Models\User;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('organizations.{organizationId}', function (User $user, string $organizationId): bool {
    return $user->is_active && $user->org_id === $organizationId;
});
