<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class DemoSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_creates_three_demo_accounts_with_hashed_passwords(): void
    {
        $this->seed();

        $this->assertDatabaseCount('users', 3);
        foreach ([
            'admin@example.com' => 'admin',
            'customer1@example.com' => 'customer',
            'customer2@example.com' => 'customer',
        ] as $email => $role) {
            $user = User::where('email', $email)->firstOrFail();
            $this->assertSame($role, $user->role);
            $this->assertNotSame('DemoPassword123!', $user->password);
            $this->assertTrue(Hash::check('DemoPassword123!', $user->password));
        }
    }

    public function test_repeated_seeding_preserves_existing_accounts_and_collisions(): void
    {
        $existing = User::factory()->create([
            'name' => 'Existing User',
            'email' => 'admin@example.com',
            'password' => 'ExistingPassword123!',
        ]);
        $before = $existing->fresh()->getAttributes();

        $this->seed();
        $seeded = User::orderBy('id')->get()->map->getAttributes()->all();
        $this->seed();

        $this->assertDatabaseCount('users', 3);
        $this->assertSame($seeded, User::orderBy('id')->get()->map->getAttributes()->all());
        $this->assertSame($before, $existing->fresh()->getAttributes());
        $this->assertSame('customer', $existing->fresh()->role);
        $this->assertTrue(Hash::check('ExistingPassword123!', $existing->fresh()->password));
        $this->assertFalse(Hash::check('DemoPassword123!', $existing->fresh()->password));
    }
}
