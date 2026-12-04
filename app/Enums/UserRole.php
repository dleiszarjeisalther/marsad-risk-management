<?php

namespace App\Enums;

enum UserRole: string
{
    case SuperAdmin = 'SUPER_ADMIN';
    case Gm = 'GM';
    case DeptManager = 'DEPT_MANAGER';
    case RiskOwner = 'RISK_OWNER';
    case Auditor = 'AUDITOR';

    public function labelAr(): string
    {
        return match ($this) {
            self::SuperAdmin => 'مسؤول المخاطر',
            self::Gm => 'المدير العام',
            self::DeptManager => 'مدير قسم',
            self::RiskOwner => 'مسؤول خطر / موظف',
            self::Auditor => 'المدقق الداخلي',
        };
    }

    public function labelEn(): string
    {
        return match ($this) {
            self::SuperAdmin => 'Risk Officer / Admin',
            self::Gm => 'General Manager',
            self::DeptManager => 'Department Manager',
            self::RiskOwner => 'Risk Owner',
            self::Auditor => 'Internal Auditor',
        };
    }

    public function isExecutive(): bool
    {
        return in_array($this, [self::SuperAdmin, self::Gm], true);
    }

    public function isLead(): bool
    {
        return in_array($this, [self::SuperAdmin, self::Gm, self::DeptManager], true);
    }
}
