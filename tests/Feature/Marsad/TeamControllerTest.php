<?php

use App\Enums\UserRole;
use App\Models\Department;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

it('creates an employee when optional English fields are omitted', function (): void {
    $organization = Organization::factory()->create();
    $department = Department::factory()->create(['org_id' => $organization->id]);
    $manager = User::factory()->gm()->create([
        'org_id' => $organization->id,
        'department_id' => $department->id,
        'employee_code' => '1000',
    ]);

    $this->withoutMiddleware(PreventRequestForgery::class);

    $response = $this->withSession(['marsad_locale' => 'en'])
        ->actingAs($manager)
        ->post(route('marsad.employees.store'), [
            'name_ar' => 'موظف الاختبار',
            'role' => UserRole::RiskOwner->value,
            'department_id' => $department->id,
        ]);

    $response->assertRedirect();

    $employee = User::query()->where('name_ar', 'موظف الاختبار')->firstOrFail();

    expect($employee->name)->toBe('موظف الاختبار')
        ->and($employee->job_title_ar)->toBe(UserRole::RiskOwner->labelAr())
        ->and($employee->employee_code)->toBe('1100');

    $response->assertSessionHas('inertia.flash_data.toast.message', 'Employee added. Their login code is 1100. Share it privately.');
});

it('allows executives to update an employee in their organization', function (): void {
    $organization = Organization::factory()->create();
    $department = Department::factory()->create(['org_id' => $organization->id]);
    $executive = User::factory()->gm()->create([
        'org_id' => $organization->id,
        'department_id' => $department->id,
        'employee_code' => '1010',
    ]);
    $employee = User::factory()->create([
        'org_id' => $organization->id,
        'department_id' => $department->id,
        'employee_code' => '1100',
        'name_ar' => 'الموظف القديم',
    ]);

    $this->withoutMiddleware(PreventRequestForgery::class);

    $response = $this->actingAs($executive)->patch(route('marsad.employees.update', $employee), [
        'name_ar' => 'الموظف المحدث',
        'name_en' => 'Updated Employee',
        'department_id' => $department->id,
        'role' => UserRole::DeptManager->value,
        'job_title_ar' => 'مدير القسم المحدث',
        'job_title_en' => 'Updated Department Manager',
        'duties' => 'متابعة مخاطر القسم',
        'can_add_risk' => true,
        'can_evaluate' => true,
        'can_manage_employees' => false,
    ]);

    $response->assertRedirect();

    $employee->refresh();

    expect($employee->name_ar)->toBe('الموظف المحدث')
        ->and($employee->name)->toBe('Updated Employee')
        ->and($employee->role)->toBe(UserRole::DeptManager)
        ->and($employee->department_id)->toBe($department->id)
        ->and($employee->can_add_risk)->toBeTrue()
        ->and($employee->can_evaluate)->toBeTrue();
});

it('denies employee updates from a non-executive user', function (): void {
    $organization = Organization::factory()->create();
    $department = Department::factory()->create(['org_id' => $organization->id]);
    $owner = User::factory()->create([
        'org_id' => $organization->id,
        'department_id' => $department->id,
    ]);
    $employee = User::factory()->create([
        'org_id' => $organization->id,
        'department_id' => $department->id,
    ]);

    $this->withoutMiddleware(PreventRequestForgery::class);

    $this->actingAs($owner)
        ->patch(route('marsad.employees.update', $employee), [
            'name_ar' => 'مرفوض',
            'role' => UserRole::RiskOwner->value,
            'department_id' => $department->id,
            'can_add_risk' => true,
            'can_evaluate' => false,
            'can_manage_employees' => false,
        ])
        ->assertForbidden();
});

it('prevents an executive from removing their own role or employee management access', function (): void {
    $organization = Organization::factory()->create();
    $department = Department::factory()->create(['org_id' => $organization->id]);
    $executive = User::factory()->gm()->create([
        'org_id' => $organization->id,
        'department_id' => $department->id,
        'can_manage_employees' => true,
    ]);

    $this->withoutMiddleware(PreventRequestForgery::class);

    $this->actingAs($executive)
        ->patch(route('marsad.employees.update', $executive), [
            'name_ar' => $executive->name_ar,
            'department_id' => $department->id,
            'role' => UserRole::RiskOwner->value,
            'can_add_risk' => true,
            'can_evaluate' => true,
            'can_manage_employees' => false,
        ])
        ->assertSessionHasErrors(['role', 'can_manage_employees']);

    $executive->refresh();

    expect($executive->role)->toBe(UserRole::Gm)
        ->and($executive->can_manage_employees)->toBeTrue();
});

it('does not allow an executive to update an employee in another organization', function (): void {
    $organization = Organization::factory()->create();
    $otherOrganization = Organization::factory()->create();
    $department = Department::factory()->create(['org_id' => $organization->id]);
    $otherDepartment = Department::factory()->create(['org_id' => $otherOrganization->id]);
    $executive = User::factory()->gm()->create([
        'org_id' => $organization->id,
        'department_id' => $department->id,
    ]);
    $otherEmployee = User::factory()->create([
        'org_id' => $otherOrganization->id,
        'department_id' => $otherDepartment->id,
    ]);

    $this->withoutMiddleware(PreventRequestForgery::class);

    $this->actingAs($executive)
        ->patch(route('marsad.employees.update', $otherEmployee), [
            'name_ar' => 'موظف خارجي',
            'role' => UserRole::RiskOwner->value,
            'department_id' => $department->id,
            'can_add_risk' => true,
            'can_evaluate' => false,
            'can_manage_employees' => false,
        ])
        ->assertNotFound();
});

it('shows employee codes to executives and to each employee for themselves', function (): void {
    $organization = Organization::factory()->create();
    $department = Department::factory()->create(['org_id' => $organization->id]);
    $executive = User::factory()->gm()->create([
        'org_id' => $organization->id,
        'department_id' => $department->id,
        'employee_code' => '1010',
    ]);
    $employee = User::factory()->create([
        'org_id' => $organization->id,
        'department_id' => $department->id,
        'employee_code' => '1100',
    ]);

    $this->actingAs($executive)
        ->get(route('marsad.pages.team'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('marsad/index')
            ->where('users.0.employee_code', fn ($code) => $code === '1010' || $code === '1100')
            ->where('users.1.employee_code', fn ($code) => $code === '1010' || $code === '1100'));

    $this->actingAs($employee)
        ->get(route('marsad.pages.team'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('marsad/index')
            ->where('activeUser.employee_code', '1100'));
});
