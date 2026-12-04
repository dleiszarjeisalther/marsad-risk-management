<?php

namespace App\Http\Requests\Marsad;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateEmployeeRequest extends FormRequest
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
            'role' => ['required', 'string', Rule::in(array_map(fn (UserRole $r) => $r->value, UserRole::cases()))],
            'job_title_ar' => ['nullable', 'string', 'max:120'],
            'job_title_en' => ['nullable', 'string', 'max:120'],
            'duties' => ['nullable', 'string', 'max:500'],
            'can_add_risk' => ['required', 'boolean'],
            'can_evaluate' => ['required', 'boolean'],
            'can_manage_employees' => ['required', 'boolean'],
        ];
    }

    /**
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function ($validator): void {
                $actor = $this->user();
                $employee = $this->route('user');

                if (! $actor instanceof User || ! $employee instanceof User || $actor->id !== $employee->id) {
                    return;
                }

                if ((string) $this->input('role') !== $employee->role->value) {
                    $validator->errors()->add('role', 'You cannot change your own role.');
                }

                if (! $this->boolean('can_manage_employees')) {
                    $validator->errors()->add('can_manage_employees', 'You cannot remove your own admin access.');
                }
            },
        ];
    }
}
