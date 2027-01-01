<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_is_sent_to_login(): void
    {
        $this->get('/admin/customers')->assertRedirect('/login');
    }

    public function test_admin_can_open_admin_page(): void
    {
        $user = User::factory()->create();
        $user->role = 'admin';
        $user->save();

        $this->actingAs($user)->get('/admin/customers')->assertOk()->assertInertia(fn (\Inertia\Testing\AssertableInertia $page) => $page->component('Customers/Index'));
    }

    public function test_new_users_are_customers(): void
    {
        $this->assertSame('customer', User::factory()->create()->fresh()->role);
    }

    public function test_role_is_not_mass_assignable_on_create(): void
    {
        $user = User::create([
            'name' => 'Test',
            'email' => 'test@example.com',
            'password' => 'password',
            'role' => 'admin',
        ]);

        $this->assertSame('customer', $user->fresh()->role);
    }

    public function test_admin_visiting_home_is_sent_to_admin_page(): void
    {
        $user = User::factory()->create();
        $user->role = 'admin';
        $user->save();

        $this->actingAs($user)->get('/')->assertRedirect('/admin/customers');
    }

    public function test_admin_visiting_login_is_sent_to_admin_page(): void
    {
        $user = User::factory()->create();
        $user->role = 'admin';
        $user->save();

        $this->actingAs($user)->get('/login')->assertRedirect('/admin/customers');
    }

    public function test_role_is_not_mass_assignable(): void
    {
        $user = User::factory()->create();
        $user->fill(['role' => 'admin']);
        $user->save();

        $this->assertSame('customer', $user->fresh()->role);
    }

    public function test_admin_login_redirects_to_admin_page(): void
    {
        $user = User::factory()->create();
        $user->role = 'admin';
        $user->save();

        $this->post('/login', ['email' => $user->email, 'password' => 'password'])->assertRedirect('/admin/customers');
    }

    public function test_customer_login_cannot_redirect_to_admin_page(): void
    {
        $user = User::factory()->create();
        $this->withSession(['url.intended' => url('/admin/customers')])
            ->post('/login', ['email' => $user->email, 'password' => 'password'])
            ->assertRedirect('/dashboard');
    }

    public function test_customers_cannot_open_admin_pages(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->get('/admin/customers')->assertForbidden();
    }
}
