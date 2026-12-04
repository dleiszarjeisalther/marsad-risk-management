<?php

namespace App\Http\Controllers\Marsad;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\ReportDocument;
use App\Services\MarsadContextService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ReportDocumentController extends Controller
{
    public function __construct(
        private readonly MarsadContextService $context,
    ) {}

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'report_type' => ['required', 'string', Rule::in(['management', 'audit'])],
            'locale' => ['required', 'string', Rule::in(['ar', 'en'])],
            'content' => ['required', 'string', 'max:50000'],
        ]);

        $organization = $this->context->resolveOrganization($request);
        $actor = $this->context->resolveActor($request, $organization);
        $reportType = $request->string('report_type')->toString();
        $canEdit = $reportType === 'management'
            ? in_array($actor->role, [
                UserRole::SuperAdmin,
                UserRole::Gm,
                UserRole::DeptManager,
                UserRole::Auditor,
            ], true)
            : in_array($actor->role, [
                UserRole::SuperAdmin,
                UserRole::Gm,
                UserRole::Auditor,
            ], true);

        abort_unless($canEdit, 403);

        ReportDocument::query()->updateOrCreate(
            [
                'org_id' => $organization->id,
                'report_type' => $reportType,
                'locale' => $validated['locale'],
            ],
            [
                'content' => $validated['content'],
                'updated_by' => $actor->id,
            ],
        );

        return back();
    }
}
