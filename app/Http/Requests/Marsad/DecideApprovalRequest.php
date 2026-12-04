<?php

namespace App\Http\Requests\Marsad;

use App\Enums\ApprovalDecision;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DecideApprovalRequest extends FormRequest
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
            'decision' => ['required', 'string', Rule::in([ApprovalDecision::Approved->value, ApprovalDecision::Rejected->value])],
            'reviewer_note' => ['nullable', 'string', 'max:2000', 'required_if:decision,REJECTED'],
        ];
    }
}
