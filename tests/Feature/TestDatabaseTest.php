<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class TestDatabaseTest extends TestCase
{
    public function test_database_matches_requested_test_connection(): void
    {
        if (getenv('VERIFY_TEST_MYSQL') !== '1') {
            $this->markTestSkipped('MySQL verification not requested');
        }
        $this->assertSame('mysql', DB::connection()->getDriverName());
        $this->assertSame('video_access_test', DB::connection()->getDatabaseName());
        $this->assertSame('mysql-test', config('database.connections.mysql.host'));
    }
}
