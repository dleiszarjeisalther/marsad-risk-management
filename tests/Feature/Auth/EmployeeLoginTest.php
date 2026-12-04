<?php

use App\Models\User;
use App\Services\MarsadContextService;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

it('shares a csrf token with the employee login page', function (): void {
    $response = $this->get(route('login'));

    $response->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('auth/employee-login')
            ->where('csrfToken', fn (mixed $token): bool => is_string($token) && $token !== '')
        );
});

it('authenticates an active employee with their code', function (): void {
    $employee = User::factory()->create([
        'employee_code' => '1234',
        'is_active' => true,
    ]);

    $this->withoutMiddleware(PreventRequestForgery::class);
    $this->withSession(['url.intended' => route('home')]);

    $response = $this->post(route('employee-login.store'), [
        'employee_code' => '1234',
    ]);

    $response->assertRedirect(route('marsad.pages.risk-panel'));
    $this->assertAuthenticatedAs($employee);
    $this->assertSame($employee->id, session(MarsadContextService::SESSION_USER_KEY));
    $this->assertSame($employee->org_id, session(MarsadContextService::SESSION_ORG_KEY));
});

it('rejects an inactive employee code', function (): void {
    User::factory()->create([
        'employee_code' => '5678',
        'is_active' => false,
    ]);

    $this->withoutMiddleware(PreventRequestForgery::class);

    $response = $this->from(route('login'))->post(route('employee-login.store'), [
        'employee_code' => '5678',
    ]);

    $response->assertRedirect(route('login'));
    $response->assertSessionHasErrors('employee_code');
    $this->assertGuest();
});
