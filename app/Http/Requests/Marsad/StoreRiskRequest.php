<?php

namespace App\Http\Requests\Marsad;

use App\Enums\RiskCategory;
use App\Enums\RiskStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreRiskRequest extends FormRequest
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
            'department_id' => ['required', 'uuid', 'exists:departments,id'],
            'category' => ['required', 'string', Rule::in(array_map(fn (RiskCategory $c) => $c->value, RiskCategory::cases()))],
            'title_ar' => ['required', 'string', 'max:255'],
            'title_en' => ['nullable', 'string', 'max:255'],
            'cause_ar' => ['nullable', 'string', 'max:2000'],
            'indicator_text' => ['required', 'string', 'max:2000'],
            'consequences_text' => ['required', 'string', 'max:4000'],
            'possibility' => ['required', 'integer', 'min:1', 'max:5'],
            'impact' => ['required', 'integer', 'min:1', 'max:5'],
            'responsible_role_label' => ['required', 'string', 'max:100'],
            'assignee_user_id' => ['nullable', 'integer', 'exists:users,id'],
            'status' => ['nullable', 'string', Rule::in([RiskStatus::Open->value, RiskStatus::UnderProcessing->value])],
            'treatment_plan' => ['required', 'string', 'max:4000'],
            'closing_date' => ['nullable', 'date'],
            'mitigation_cost' => ['nullable', 'numeric', 'min:0'],
            'source_type' => ['nullable', 'string', 'max:32'],
        ];
    }
}
