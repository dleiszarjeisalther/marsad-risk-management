<?php

namespace App\Http\Requests\Marsad;

use App\Enums\UserRole;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreEmployeeRequest extends FormRequest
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
            'name_ar' => ['required', 'string', 'max:120'],
            'name_en' => ['nullable', 'string', 'max:120'],
            'department_id' => ['nullable', 'uuid', 'exists:departments,id'],
            'new_department_name' => ['nullable', 'string', 'max:100'],
            'role' => ['required', 'string', Rule::in(array_map(fn (UserRole $r) => $r->value, UserRole::cases()))],
            'job_title_ar' => ['nullable', 'string', 'max:120'],
            'duties' => ['nullable', 'string', 'max:500'],
            'can_add_risk' => ['boolean'],
            'can_evaluate' => ['boolean'],
        ];
    }
}
