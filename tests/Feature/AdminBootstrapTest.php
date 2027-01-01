<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminBootstrapTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        if (getenv('VERIFY_TEST_MYSQL') === '1') {
            $this->assertSame('mysql', config('database.default'));
            $this->assertSame('video_access_test', config('database.connections.mysql.database'));
            $this->assertSame('mysql', DB::connection()->getPdo()->getAttribute(\PDO::ATTR_DRIVER_NAME));
        }
    }

    public function test_existing_account_is_not_changed(): void
    {
        $user = User::factory()->create(['email' => 'existing@example.test', 'password' => 'original-password']);
        $this->artisan('admin:create')
            ->expectsQuestion('Name', 'Another Name')
            ->expectsQuestion('Email', 'existing@example.test')
            ->expectsQuestion('Password', 'another-strong-password')
            ->assertFailed();

        $user->refresh();
        $this->assertSame('customer', $user->role);
        $this->assertTrue(Hash::check('original-password', $user->password));
        $this->assertSame(1, User::count());
    }

    public function test_short_password_is_rejected(): void
    {
        $this->artisan('admin:create')
            ->expectsQuestion('Name', 'Example Admin')
            ->expectsQuestion('Email', 'admin@example.test')
            ->expectsQuestion('Password', 'short')
            ->assertFailed();
        $this->assertSame(0, User::count());
    }

    public function test_creates_an_admin_with_a_hashed_password(): void
    {
        $this->artisan('admin:create')
            ->expectsQuestion('Name', 'Example Admin')
            ->expectsQuestion('Email', 'admin@example.test')
            ->expectsQuestion('Password', 'a-strong-test-password')
            ->assertSuccessful();

        $user = User::where('email', 'admin@example.test')->firstOrFail();
        $this->assertSame('admin', $user->role);
        $this->assertTrue(Hash::check('a-strong-test-password', $user->password));
        $this->post('/login', ['email' => $user->email, 'password' => 'a-strong-test-password'])
            ->assertRedirect(route('admin.customers'));
        $this->assertAuthenticatedAs($user);
    }
}
