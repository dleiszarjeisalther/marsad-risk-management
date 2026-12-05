<?php

namespace App\Observers;

use App\Events\RiskWorkspaceChanged;
use App\Models\Risk;

class RiskObserver
{
    public function created(Risk $risk): void
    {
        RiskWorkspaceChanged::dispatch($risk->org_id);
    }

    public function updated(Risk $risk): void
    {
        RiskWorkspaceChanged::dispatch($risk->org_id);
    }

    public function deleted(Risk $risk): void
    {
        RiskWorkspaceChanged::dispatch($risk->org_id);
    }
}
