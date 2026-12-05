<?php

use App\Enums\ApprovalDecision;
use App\Enums\NotificationTrigger;
use App\Enums\RiskCategory;
use App\Enums\RiskStatus;
use App\Enums\SeverityLevel;
use App\Events\RiskWorkspaceChanged;
use App\Models\Department;
use App\Models\Notification;
use App\Models\Organization;
use App\Models\Risk;
use App\Models\RiskApproval;
use App\Models\RiskAuditLog;
use App\Models\User;
use Database\Seeders\MarsadSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Event;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('TC-01: 5x5 scoring boundary calculation maps deterministically to severity tiers', function (
    int $possibility,
    int $impact,
    int $expectedScore,
    SeverityLevel $expectedSeverity,
): void {
    $org = Organization::factory()->create();
    $dept = Department::factory()->create(['org_id' => $org->id]);
    $user = User::factory()->gm()->create(['org_id' => $org->id, 'department_id' => $dept->id]);

    $risk = Risk::factory()->create([
        'org_id' => $org->id,
        'department_id' => $dept->id,
        'possibility' => $possibility,
        'impact' => $impact,
        'created_by' => $user->id,
    ]);

    expect($risk->risk_score)->toBe($expectedScore)
        ->and($risk->severity_level)->toBe($expectedSeverity);
})->with([
    '(1,1)=1 LOW' => [1, 1, 1, SeverityLevel::Low],
    '(2,3)=6 AVERAGE' => [2, 3, 6, SeverityLevel::Average],
    '(3,3)=9 AVERAGE' => [3, 3, 9, SeverityLevel::Average],
    '(2,5)=10 HIGH' => [2, 5, 10, SeverityLevel::High],
    '(4,4)=16 HIGH' => [4, 4, 16, SeverityLevel::High],
    '(4,5)=20 CRITICAL' => [4, 5, 20, SeverityLevel::Critical],
    '(5,5)=25 CRITICAL' => [5, 5, 25, SeverityLevel::Critical],
]);

test('TC-02: risk owner cannot bypass closure approval via direct PATCH and must use request-closure', function (): void {
    $org = Organization::factory()->create();
    $dept = Department::factory()->create(['org_id' => $org->id]);
    $owner = User::factory()->create(['org_id' => $org->id, 'department_id' => $dept->id]);

    $risk = Risk::factory()->create([
        'org_id' => $org->id,
        'department_id' => $dept->id,
        'assignee_user_id' => $owner->id,
        'status' => RiskStatus::UnderProcessing,
        'created_by' => $owner->id,
    ]);

    $this->actingAs($owner)
        ->patchJson(route('api.risks.update', $risk->id), ['status' => RiskStatus::Closed->value])
        ->assertForbidden();

    expect($risk->fresh()->status)->toBe(RiskStatus::UnderProcessing);

    $this->actingAs($owner)
        ->post(route('marsad.risks.request-closure', $risk->id), [
            'evidence' => 'All engineering licenses renewed and verified.',
        ])
        ->assertRedirect();

    expect($risk->fresh()->status)->toBe(RiskStatus::PendingClosure);
    expect(RiskApproval::where('risk_id', $risk->id)->where('decision', ApprovalDecision::Pending->value)->exists())->toBeTrue();
});

test('TC-03: end-to-end closure approval lifecycle transitions status and logs immutable audit trail', function (): void {
    $org = Organization::factory()->create();
    $dept = Department::factory()->create(['org_id' => $org->id]);
    $owner = User::factory()->create(['org_id' => $org->id, 'department_id' => $dept->id]);
    $gm = User::factory()->gm()->create(['org_id' => $org->id, 'department_id' => $dept->id]);

    $risk = Risk::factory()->create([
        'org_id' => $org->id,
        'department_id' => $dept->id,
        'assignee_user_id' => $owner->id,
        'possibility' => 4,
        'impact' => 5,
        'status' => RiskStatus::UnderProcessing,
        'created_by' => $gm->id,
    ]);

    $this->actingAs($owner)
        ->post(route('marsad.risks.request-closure', $risk->id), [
            'evidence' => 'Final payment received and documented.',
        ])
        ->assertRedirect();

    $approval = RiskApproval::where('risk_id', $risk->id)->firstOrFail();

    $this->actingAs($gm)
        ->post(route('marsad.approvals.decide', $approval->id), [
            'decision' => ApprovalDecision::Approved->value,
            'reviewer_note' => 'Verified and approved.',
        ])
        ->assertRedirect();

    expect($risk->fresh()->status)->toBe(RiskStatus::Closed)
        ->and($approval->fresh()->decision)->toBe(ApprovalDecision::Approved);

    $actions = RiskAuditLog::where('risk_id', $risk->id)->pluck('action_type')->all();
    expect($actions)->toContain('CLOSURE_REQUESTED', 'APPROVED');
});

test('TC-04 & TC-05: seeded workspace matches reference KPIs, cell (3,5) count, and vacant dept managers', function (): void {
    $this->seed(MarsadSeeder::class);

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('marsad/index')
            ->where('kpis.total', 20)
            ->where('kpis.critical', 1)
            ->where('kpis.high', 14)
            ->where('kpis.average_score', 12.6)
            ->has('departmentMatrix', 7)
            ->where('departmentMatrix.0.manager_name_ar', null)
            ->where('departmentMatrix.0.unassigned_count', 5)
        );

    expect(Risk::where('possibility', 3)->where('impact', 5)->count())->toBe(5);
});

test('Marsad page routes open the matching workspace tab', function (): void {
    $this->seed(MarsadSeeder::class);

    $pages = [
        'risk-panel' => 'dash',
        'my-tasks' => 'mine',
        'team' => 'team',
        'analyze-risk' => 'ai',
        'risk-record' => 'reg',
        'closure-monitoring' => 'close',
        'approvals' => 'appr',
        'upload-data' => 'data',
        'priorities' => 'prio',
        'management-report' => 'rep',
        'internal-audit' => 'audit',
        'new-setup' => 'setup',
    ];

    foreach ($pages as $slug => $tab) {
        $this->get(route("marsad.pages.{$slug}"))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('marsad/index')
                ->where('initialTab', $tab));
    }
});

test('TC-06: 60-day regulatory expiration command dispatches EXPIRY_60_DAYS notification', function (): void {
    $org = Organization::factory()->create();
    $dept = Department::factory()->create(['org_id' => $org->id, 'code' => 'HR']);
    $hrUser = User::factory()->create(['org_id' => $org->id, 'department_id' => $dept->id]);

    $risk = Risk::factory()->create([
        'org_id' => $org->id,
        'department_id' => $dept->id,
        'category' => RiskCategory::Compliance,
        'title_ar' => 'تجديد عضوية الهيئة السعودية للمهندسين',
        'assignee_user_id' => $hrUser->id,
        'status' => RiskStatus::Open,
        'closing_date' => now()->addDays(59)->toDateString(),
        'created_by' => $hrUser->id,
    ]);

    $this->artisan('marsad:check-compliance-alerts')->assertSuccessful();

    expect(
        Notification::where('user_id', $hrUser->id)
            ->where('risk_id', $risk->id)
            ->where('trigger_type', NotificationTrigger::Expiry60Days->value)
            ->exists(),
    )->toBeTrue();
});

test('TC-07 & TC-08: empty workspace renders zero-safe KPIs and locale switches RTL/LTR', function (): void {
    $org = Organization::factory()->create(['is_demo' => false]);
    $dept = Department::factory()->create(['org_id' => $org->id]);
    $gm = User::factory()->gm()->create(['org_id' => $org->id, 'department_id' => $dept->id]);

    $this->actingAs($gm)
        ->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('locale', 'ar')
            ->where('kpis.total', 0)
            ->where('kpis.critical', 0)
            ->where('kpis.high', 0)
            ->where('kpis.average_score', 0)
        );

    $this->actingAs($gm)
        ->post(route('marsad.switch-locale'), ['locale' => 'en'])
        ->assertRedirect();

    $this->actingAs($gm)
        ->get(route('home'))
        ->assertOk()
        ->assertSee('dir="ltr"', false);
});

test('TC-09: malformed bulk CSV halts atomically with row validation errors and valid CSV imports', function (): void {
    $org = Organization::factory()->create();
    $dept = Department::factory()->create(['org_id' => $org->id, 'code' => 'FIN']);
    $admin = User::factory()->superAdmin()->create(['org_id' => $org->id, 'department_id' => $dept->id]);

    $badCsv = "title_ar,department_code,category,possibility,impact\n"
        ."Valid Row,FIN,financial,3,4\n"
        ."Bad Possibility,FIN,financial,0,4\n"
        ."Bad Dept,XYZ,financial,2,3\n";

    $badFile = UploadedFile::fake()->createWithContent('bad.csv', $badCsv);

    $this->actingAs($admin)
        ->post(route('marsad.import'), ['file' => $badFile])
        ->assertSessionHasErrors('import_errors');

    expect(Risk::where('org_id', $org->id)->count())->toBe(0);

    $goodCsv = "title_ar,department_code,category,possibility,impact\n"
        ."Delayed Fee Collection,FIN,financial,4,5\n";

    $goodFile = UploadedFile::fake()->createWithContent('good.csv', $goodCsv);

    $this->actingAs($admin)
        ->post(route('marsad.import'), ['file' => $goodFile])
        ->assertSessionHasNoErrors();

    expect(Risk::where('org_id', $org->id)->count())->toBe(1);
});

test('TC-10 & TC-11: soft delete preserves audit history and cross-tenant reads return 404', function (): void {
    $orgA = Organization::factory()->create();
    $deptA = Department::factory()->create(['org_id' => $orgA->id]);
    $gmA = User::factory()->gm()->create(['org_id' => $orgA->id, 'department_id' => $deptA->id]);

    $orgB = Organization::factory()->create();
    $deptB = Department::factory()->create(['org_id' => $orgB->id]);
    $gmB = User::factory()->gm()->create(['org_id' => $orgB->id, 'department_id' => $deptB->id]);

    $riskA = Risk::factory()->create(['org_id' => $orgA->id, 'department_id' => $deptA->id, 'created_by' => $gmA->id]);
    $riskB = Risk::factory()->create(['org_id' => $orgB->id, 'department_id' => $deptB->id, 'created_by' => $gmB->id]);

    // Cross-tenant isolation returns 404 Not Found
    $this->actingAs($gmA)
        ->getJson(route('api.risks.show', $riskB->id))
        ->assertNotFound();

    // Soft deletion decrements active risks and preserves audit record
    $this->actingAs($gmA)
        ->delete(route('marsad.risks.destroy', $riskA->id))
        ->assertRedirect();

    expect(Risk::where('org_id', $orgA->id)->count())->toBe(0)
        ->and(RiskAuditLog::where('risk_id', $riskA->id)->where('action_type', 'SOFT_DELETED')->exists())->toBeTrue();
});

test('TC-12: risk analyzer evaluates Saudi engineering scenarios', function (): void {
    $this->postJson(route('marsad.analyze'), [
        'description' => 'العميل ما سدد دفعة الأتعاب الثانية من ثلاث شهور',
    ])
        ->assertOk()
        ->assertJsonPath('analysis.category', 'financial')
        ->assertJsonPath('analysis.possibility', 4)
        ->assertJsonPath('analysis.impact', 5);
});

test('risk create update and soft delete broadcast an empty tenant workspace invalidation', function (): void {
    $org = Organization::factory()->create();
    $department = Department::factory()->create(['org_id' => $org->id]);
    $user = User::factory()->gm()->create([
        'org_id' => $org->id,
        'department_id' => $department->id,
    ]);

    Event::fake([RiskWorkspaceChanged::class]);

    $risk = Risk::factory()->create([
        'org_id' => $org->id,
        'department_id' => $department->id,
        'created_by' => $user->id,
    ]);
    $risk->update(['title_ar' => 'Updated risk']);
    $risk->delete();

    Event::assertDispatchedTimes(RiskWorkspaceChanged::class, 3);
    Event::assertDispatched(
        RiskWorkspaceChanged::class,
        fn (RiskWorkspaceChanged $event): bool => $event->broadcastOn()[0]->name === "private-organizations.{$org->id}"
            && $event->broadcastWith() === [],
    );
});

test('only active users in the organization can authorize its private risk channel', function (): void {
    $orgA = Organization::factory()->create();
    $orgB = Organization::factory()->create();
    $userA = User::factory()->gm()->create(['org_id' => $orgA->id]);
    $userB = User::factory()->gm()->create(['org_id' => $orgB->id]);
    $inactiveUser = User::factory()->gm()->create([
        'org_id' => $orgA->id,
        'is_active' => false,
    ]);

    Config::set('broadcasting.default', 'pusher');
    Config::set('broadcasting.connections.pusher.app_id', 'test-app');
    Config::set('broadcasting.connections.pusher.key', 'test-key');
    Config::set('broadcasting.connections.pusher.secret', 'test-secret');
    Config::set('broadcasting.connections.pusher.options.cluster', 'ap1');
    Broadcast::forgetDrivers();
    require base_path('routes/channels.php');

    $this->actingAs($userA)
        ->postJson('/broadcasting/auth', [
            'socket_id' => '1234.1234',
            'channel_name' => "private-organizations.{$orgA->id}",
        ])
        ->assertOk();

    $this->actingAs($userB)
        ->postJson('/broadcasting/auth', [
            'socket_id' => '1234.1234',
            'channel_name' => "private-organizations.{$orgA->id}",
        ])
        ->assertForbidden();

    $this->actingAs($inactiveUser)
        ->postJson('/broadcasting/auth', [
            'socket_id' => '1234.1234',
            'channel_name' => "private-organizations.{$orgA->id}",
        ])
        ->assertForbidden();
});
