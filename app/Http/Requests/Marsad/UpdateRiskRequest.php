<?php

namespace App\Http\Requests\Marsad;

use App\Enums\RiskCategory;
use App\Enums\RiskStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateRiskRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'department_id' => ['sometimes', 'uuid', 'exists:departments,id'],
            'category' => ['sometimes', 'string', Rule::in(array_map(fn (RiskCategory $c) => $c->value, RiskCategory::cases()))],
            'title_ar' => ['sometimes', 'string', 'max:255'],
            'title_en' => ['nullable', 'string', 'max:255'],
            'indicator_text' => ['sometimes', 'string', 'max:2000'],
            'consequences_text' => ['sometimes', 'string', 'max:4000'],
            'possibility' => ['sometimes', 'integer', 'min:1', 'max:5'],
            'impact' => ['sometimes', 'integer', 'min:1', 'max:5'],
            'responsible_role_label' => ['sometimes', 'string', 'max:100'],
            'assignee_user_id' => ['nullable', 'integer', 'exists:users,id'],
            'status' => ['sometimes', 'string', Rule::in(array_map(fn (RiskStatus $s) => $s->value, RiskStatus::cases()))],
            'treatment_plan' => ['sometimes', 'string', 'max:4000'],
            'action_note' => ['nullable', 'string', 'max:4000'],
            'closing_date' => ['nullable', 'date'],
            'overdue_justification' => ['nullable', 'string', 'max:2000'],
            'mitigation_cost' => ['nullable', 'numeric', 'min:0'],
        ];
    }
}
