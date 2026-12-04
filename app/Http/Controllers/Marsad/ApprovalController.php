<?php

namespace App\Http\Controllers\Marsad;

use App\Enums\ApprovalDecision;
use App\Http\Controllers\Controller;
use App\Http\Requests\Marsad\DecideApprovalRequest;
use App\Models\AuthorityMatrixRule;
use App\Models\RiskApproval;
use App\Services\MarsadContextService;
use App\Services\RiskGovernanceService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class ApprovalController extends Controller
{
    public function __construct(
        private readonly MarsadContextService $context,
        private readonly RiskGovernanceService $governance,
    ) {}

    public function decide(DecideApprovalRequest $request, string $approvalId): RedirectResponse
    {
        $org = $this->context->resolveOrganization($request);
        $actor = $this->context->resolveActor($request, $org);

        $approval = RiskApproval::query()
            ->where('org_id', $org->id)
            ->with('risk')
            ->findOrFail($approvalId);

        Gate::forUser($actor)->authorize('decideApproval', $approval);

        if ($approval->decision !== ApprovalDecision::Pending) {
            return back()->withErrors(['decision' => 'Approval request has already been decided.']);
        }

        $validated = $request->validated();

        $this->governance->decideApproval(
            $approval,
            $actor,
            ApprovalDecision::from($validated['decision']),
            $validated['reviewer_note'] ?? null,
        );

        return back();
    }

    public function updateMatrix(Request $request, AuthorityMatrixRule $rule): RedirectResponse
    {
        $org = $this->context->resolveOrganization($request);
        $actor = $this->context->resolveActor($request, $org);

        if ($rule->org_id !== $org->id) {
            abort(404);
        }

        if (! $actor->role->isExecutive()) {
            abort(403, 'Only executives can modify the authority matrix.');
        }

        $validated = $request->validate([
            'approval_levels' => ['required', 'integer', 'in:1,2'],
        ]);

        $rule->update(['approval_levels' => $validated['approval_levels']]);

        return back();
    }
}
