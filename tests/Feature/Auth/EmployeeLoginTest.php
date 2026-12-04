<?php

use App\Models\User;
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
});
