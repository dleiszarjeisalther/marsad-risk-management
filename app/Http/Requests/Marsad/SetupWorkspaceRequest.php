<?php

namespace App\Http\Requests\Marsad;

use Illuminate\Foundation\Http\FormRequest;

class SetupWorkspaceRequest extends FormRequest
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
            'name_ar' => ['required', 'string', 'max:255'],
            'name_en' => ['nullable', 'string', 'max:255'],
            'specialty_tags' => ['required', 'array', 'min:1'],
            'specialty_tags.*' => ['string', 'in:common,arch,str,mep,sup,lic,pm'],
        ];
    }
}
