<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('sessions', function (Blueprint $table): void {
            $table->string('user_id', 30)->collation('utf8mb4_0900_bin')->nullable()->change();
        });
    }

    public function down(): void
    {
        $nonNumericSessionUsers = DB::table('sessions')
            ->whereNotNull('user_id')
            ->whereRaw("user_id REGEXP '[^0-9]'")
            ->count();

        if ($nonNumericSessionUsers > 0) {
            throw new \RuntimeException('Cannot restore sessions.user_id to an integer while non-numeric user IDs remain.');
        }

        Schema::table('sessions', function (Blueprint $table): void {
            $table->unsignedBigInteger('user_id')->nullable()->change();
        });
    }
};
