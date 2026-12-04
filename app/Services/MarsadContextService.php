<?php

namespace App\Services;

use App\Models\Organization;
use App\Models\User;
use Illuminate\Http\Request;

class MarsadContextService
{
    public const SESSION_USER_KEY = 'marsad_active_user_id';

    public const SESSION_ORG_KEY = 'marsad_active_org_id';

    public const SESSION_LOCALE_KEY = 'marsad_locale';

    public function resolveOrganization(Request $request): Organization
    {
        $authUser = $request->user();

        if ($authUser instanceof User && $authUser->org_id !== null) {
            $org = Organization::find($authUser->org_id);
            if ($org !== null) {
                return $org;
            }
        }

        abort_unless($authUser instanceof User && $authUser->org_id !== null, 403);
        return Organization::findOrFail($authUser->org_id);
    }

    public function resolveActor(Request $request, Organization $org): User
    {
        $authUser = $request->user();

        if ($authUser instanceof User && $authUser->org_id === $org->id) {
            return $authUser;
        }

        $sessionUserId = $request->session()->get(self::SESSION_USER_KEY);
        if ($sessionUserId !== null) {
            $user = User::query()
                ->where('org_id', $org->id)
                ->where('id', $sessionUserId)
                ->first();

            if ($user !== null) {
                return $user;
            }
        }

        abort(401);
    }

    public function resolveLocale(Request $request, Organization $org): string
    {
        $locale = $request->session()->get(self::SESSION_LOCALE_KEY);
        if (in_array($locale, ['ar', 'en'], true)) {
            return $locale;
        }

        return str_starts_with($org->default_locale, 'en') ? 'en' : 'ar';
    }
}
