<?php

return [
    // Root Next.js public/uploads; Laravel writes only new upload files here.
    'root' => env('MEDIA_ROOT', base_path('../public/uploads')),
];
