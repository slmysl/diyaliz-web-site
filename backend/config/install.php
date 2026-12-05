<?php

return [
    'code_path' => env('INSTALL_CODE_PATH', storage_path('app/kurulum.json')),
    'env_path' => base_path('.env'),
    'cache_after_install' => true,
    'max_attempts' => 10,
    'ttl_hours' => 24,
];
