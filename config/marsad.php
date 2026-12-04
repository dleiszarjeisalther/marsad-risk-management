<?php

return [

    /*
    |--------------------------------------------------------------------------
    | HTTPS & Reverse Proxy Enforcement
    |--------------------------------------------------------------------------
    */

    'force_https' => (bool) env('FORCE_HTTPS', false),

    'trust_proxies' => env('TRUSTED_PROXIES', '*'),

];
