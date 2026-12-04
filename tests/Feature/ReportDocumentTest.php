<?php

use App\Enums\UserRole;
use App\Models\Department;
use App\Models\Organization;
use App\Models\ReportDocument;
use App\Models\User;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function (): void {
    $this->withoutMiddleware(PreventRequestForgery::class);
});

test('a management report is saved, updated, and loaded for its organization and locale', function (): void {
    $organization = Organization::factory()->create();
    $department = Department::factory()->create(['org_id' => $organization->id]);
    $generalManager = User::factory()->gm()->create([
        'org_id' => $organization->id,
        'department_id' => $department->id,
    ]);

    $this->actingAs($generalManager)
        ->post(route('marsad.reports.store'), [
            'report_type' => 'management',
            'locale' => 'ar',
            'content' => 'نسخة الإدارة الأولى',
        ])
        ->assertRedirect();

    $this->actingAs($generalManager)
        ->post(route('marsad.reports.store'), [
            'report_type' => 'management',
            'locale' => 'ar',
            'content' => 'نسخة الإدارة المحدثة',
        ])
        ->assertRedirect();

    expect(ReportDocument::query()->where('org_id', $organization->id)->count())->toBe(1)
        ->and(ReportDocument::query()->where('org_id', $organization->id)->value('content'))->toBe('نسخة الإدارة المحدثة');

    $this->actingAs($generalManager)
        ->get(route('marsad.pages.management-report'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('reportDocuments.management', 'نسخة الإدارة المحدثة')
            ->where('reportDocuments.audit', null));

    $this->actingAs($generalManager)
        ->withSession(['marsad_locale' => 'en'])
        ->get(route('marsad.pages.management-report'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('reportDocuments.management', null));
});

test('report documents remain isolated between organizations', function (): void {
    $organizationA = Organization::factory()->create();
    $departmentA = Department::factory()->create(['org_id' => $organizationA->id]);
    $managerA = User::factory()->gm()->create([
        'org_id' => $organizationA->id,
        'department_id' => $departmentA->id,
    ]);

    $organizationB = Organization::factory()->create();
    $departmentB = Department::factory()->create(['org_id' => $organizationB->id]);
    $managerB = User::factory()->gm()->create([
        'org_id' => $organizationB->id,
        'department_id' => $departmentB->id,
    ]);

    $this->actingAs($managerA)->post(route('marsad.reports.store'), [
        'report_type' => 'management',
        'locale' => 'en',
        'content' => 'Confidential organization A report',
    ])->assertRedirect();

    $this->actingAs($managerB)
        ->get(route('marsad.pages.management-report'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('reportDocuments.management', null));

    $this->actingAs($managerB)->post(route('marsad.reports.store'), [
        'report_type' => 'management',
        'locale' => 'en',
        'content' => 'Organization B report',
    ])->assertRedirect();

    expect(ReportDocument::query()->count())->toBe(2);
});

test('auditors can save internal audit reports while unauthorized roles are denied', function (): void {
    $organization = Organization::factory()->create();
    $department = Department::factory()->create(['org_id' => $organization->id]);
    $auditor = User::factory()->create([
        'org_id' => $organization->id,
        'department_id' => $department->id,
        'role' => UserRole::Auditor,
    ]);
    $manager = User::factory()->create([
        'org_id' => $organization->id,
        'department_id' => $department->id,
        'role' => UserRole::DeptManager,
    ]);
    $riskOwner = User::factory()->create([
        'org_id' => $organization->id,
        'department_id' => $department->id,
        'role' => UserRole::RiskOwner,
    ]);

    $this->actingAs($auditor)->post(route('marsad.reports.store'), [
        'report_type' => 'audit',
        'locale' => 'en',
        'content' => 'Auditor-approved observation draft',
    ])->assertRedirect();

    $this->actingAs($auditor)
        ->withSession(['marsad_locale' => 'en'])
        ->get(route('marsad.pages.internal-audit'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('reportDocuments.audit', 'Auditor-approved observation draft'));

    $this->actingAs($manager)->post(route('marsad.reports.store'), [
        'report_type' => 'audit',
        'locale' => 'en',
        'content' => 'Unauthorized audit edit',
    ])->assertForbidden();

    $this->actingAs($riskOwner)->post(route('marsad.reports.store'), [
        'report_type' => 'management',
        'locale' => 'en',
        'content' => 'Unauthorized management edit',
    ])->assertForbidden();

    expect(ReportDocument::query()->count())->toBe(1);
});

test('report saves validate the document type, locale, and content length', function (): void {
    $organization = Organization::factory()->create();
    $department = Department::factory()->create(['org_id' => $organization->id]);
    $generalManager = User::factory()->gm()->create([
        'org_id' => $organization->id,
        'department_id' => $department->id,
    ]);

    $this->actingAs($generalManager)
        ->post(route('marsad.reports.store'), [])
        ->assertSessionHasErrors(['report_type', 'locale', 'content']);

    $this->actingAs($generalManager)
        ->post(route('marsad.reports.store'), [
            'report_type' => 'management',
            'locale' => 'xx',
            'content' => str_repeat('x', 50001),
        ])
        ->assertSessionHasErrors(['locale', 'content']);

    expect(ReportDocument::query()->count())->toBe(0);
});
