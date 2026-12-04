<?php

namespace App\Http\Controllers\Marsad;

use App\Http\Controllers\Controller;
use App\Http\Requests\Marsad\StoreRiskRequest;
use App\Http\Requests\Marsad\UpdateRiskRequest;
use App\Models\Department;
use App\Models\Risk;
use App\Services\MarsadContextService;
use App\Services\RiskAnalyzerService;
use App\Services\RiskGovernanceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class RiskController extends Controller
{
    public function __construct(
        private readonly MarsadContextService $context,
        private readonly RiskGovernanceService $governance,
        private readonly RiskAnalyzerService $analyzer,
    ) {}

    public function show(Request $request, string $riskId): JsonResponse
    {
        $org = $this->context->resolveOrganization($request);

        // Enforce multi-tenant isolation: cross-tenant IDs return 404 Not Found
        $risk = Risk::forOrganization($org->id)
            ->with(['department', 'assignee'])
            ->findOrFail($riskId);

        return response()->json([
            'data' => $risk,
        ]);
    }

    public function store(StoreRiskRequest $request): RedirectResponse
    {
        $org = $this->context->resolveOrganization($request);
        $actor = $this->context->resolveActor($request, $org);

        Gate::forUser($actor)->authorize('create', Risk::class);

        $validated = $request->validated();

        // Ensure department belongs to active organization
        Department::query()
            ->where('org_id', $org->id)
            ->findOrFail($validated['department_id']);

        $this->governance->createRisk($org, $actor, $validated);

        return back();
    }

    public function update(UpdateRiskRequest $request, string $riskId): RedirectResponse|JsonResponse
    {
        $org = $this->context->resolveOrganization($request);
        $actor = $this->context->resolveActor($request, $org);

        $risk = Risk::forOrganization($org->id)->findOrFail($riskId);
        Gate::forUser($actor)->authorize('update', $risk);

        $updated = $this->governance->updateRisk($risk, $actor, $request->validated());

        if ($request->wantsJson() && ! $request->inertia()) {
            return response()->json(['data' => $updated]);
        }

        return back();
    }

    public function requestClosure(Request $request, string $riskId): RedirectResponse
    {
        $org = $this->context->resolveOrganization($request);
        $actor = $this->context->resolveActor($request, $org);

        $risk = Risk::forOrganization($org->id)->findOrFail($riskId);
        Gate::forUser($actor)->authorize('requestClosure', $risk);

        $validated = $request->validate([
            'evidence' => ['required', 'string', 'min:3', 'max:4000'],
        ]);

        $this->governance->requestClosure($risk, $actor, $validated['evidence']);

        return back();
    }

    public function requestExtension(Request $request, string $riskId): RedirectResponse
    {
        $org = $this->context->resolveOrganization($request);
        $actor = $this->context->resolveActor($request, $org);

        $risk = Risk::forOrganization($org->id)->findOrFail($riskId);
        Gate::forUser($actor)->authorize('update', $risk);

        $validated = $request->validate([
            'new_closing_date' => ['required', 'date', 'after_or_equal:today'],
            'justification' => ['required', 'string', 'min:3', 'max:2000'],
        ]);

        $this->governance->requestDeadlineExtension(
            $risk,
            $actor,
            $validated['new_closing_date'],
            $validated['justification'],
        );

        return back();
    }

    public function destroy(Request $request, string $riskId): RedirectResponse
    {
        $org = $this->context->resolveOrganization($request);
        $actor = $this->context->resolveActor($request, $org);

        $risk = Risk::forOrganization($org->id)->findOrFail($riskId);
        Gate::forUser($actor)->authorize('delete', $risk);

        $this->governance->softDeleteRisk($risk, $actor);

        return back();
    }

    public function analyze(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'description' => ['required', 'string', 'min:6', 'max:2000'],
        ]);

        return response()->json([
            'analysis' => $this->analyzer->analyze($validated['description']),
        ]);
    }
}
