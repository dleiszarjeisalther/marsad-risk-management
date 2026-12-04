<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\MarsadContextService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter as RateLimiterFacade;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class EmployeeLoginController extends Controller
{
    public function login(Request $request): Response
    {
        return Inertia::render('auth/employee-login', [
            'locale' => $request->session()->get('marsad_locale', 'ar'),
            'csrfToken' => csrf_token(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate(['employee_code' => ['required', 'string', 'regex:/^\d{4,20}$/']]);
        $code = trim($validated['employee_code']);
        $key = 'employee-login|'.$code.'|'.$request->ip();
        if (RateLimiterFacade::tooManyAttempts($key, 5)) {
            throw ValidationException::withMessages(['employee_code' => 'محاولات كثيرة. حاول مرة أخرى بعد قليل.']);
        }
        $user = User::where('employee_code', $code)->where('is_active', true)->first();
        if ($user === null) {
            RateLimiterFacade::hit($key, 60);
            throw ValidationException::withMessages(['employee_code' => 'رمز الموظف غير صحيح.']);
        }
        RateLimiterFacade::clear($key);
        Auth::login($user);
        $request->session()->put(MarsadContextService::SESSION_USER_KEY, $user->id);
        $request->session()->put(MarsadContextService::SESSION_ORG_KEY, $user->org_id);

        if ($user->organization !== null) {
            $request->session()->put(
                MarsadContextService::SESSION_LOCALE_KEY,
                str_starts_with($user->organization->default_locale, 'en') ? 'en' : 'ar',
            );
        }

        $request->session()->regenerate();

        return redirect()->route('marsad.pages.risk-panel');
    }

    public function destroy(Request $request): RedirectResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login');
    }
}
