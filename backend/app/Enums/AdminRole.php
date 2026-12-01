<?php

namespace App\Enums;

enum AdminRole: string
{
    case SUPER_ADMIN = 'SUPER_ADMIN';
    case ADMIN = 'ADMIN';
    case EDITOR = 'EDITOR';
}
