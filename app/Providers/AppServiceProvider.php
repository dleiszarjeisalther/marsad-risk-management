<?php

namespace App\Providers;

use App\Models\Risk;
use App\Models\RiskApproval;
use App\Observers\RiskObserver;
use App\Policies\RiskPolicy;
use Carbon\CarbonImmutable;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
        $this->configureRateLimiting();

        Gate::policy(Risk::class, RiskPolicy::class);
        Gate::policy(RiskApproval::class, RiskPolicy::class);
        Risk::observe(RiskObserver::class);
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        Model::preventLazyLoading(! app()->isProduction());
        Model::preventSilentlyDiscardingAttributes(! app()->isProduction());

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        if (app()->isProduction() && (config('marsad.force_https') || str_starts_with((string) config('app.url'), 'https://'))) {
            URL::forceScheme('https');
        }

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }

    protected function configureRateLimiting(): void
    {
        RateLimiter::for('marsad-write', fn (Request $request): Limit => Limit::perMinute(120)->by(
            $request->user()?->id ?: $request->ip(),
        ));

        RateLimiter::for('marsad-heavy', fn (Request $request): Limit => Limit::perMinute(20)->by(
            $request->user()?->id ?: $request->ip(),
        ));
    }
}
