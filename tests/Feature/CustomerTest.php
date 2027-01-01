<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class CustomerTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        $admin = User::factory()->create();
        $admin->role = 'admin';
        $admin->save();

        return $admin;
    }

    public function test_admin_lists_only_customer_fields(): void
    {
        $admin = $this->admin();
        $customer = User::factory()->create();
        $this->actingAs($admin)->get('/admin/customers')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('Customers/Index')->has('customers', 1)
            ->where('customers.0.id', $customer->id)->where('customers.0.email', $customer->email)
            ->missing('customers.0.password')->missing('customers.0.remember_token')->missing('customers.0.role'));
    }

    public function test_admin_can_create_customer_with_hashed_password(): void
    {
        $this->actingAs($this->admin())->post('/admin/customers', ['name' => 'Jane', 'email' => 'jane@example.com', 'password' => 'password123', 'role' => 'admin'])->assertRedirect('/admin/customers');
        $user = User::where('email', 'jane@example.com')->firstOrFail();
        $this->assertSame('customer', $user->role);
        $this->assertTrue(Hash::check('password123', $user->password));
    }

    public function test_create_requires_valid_unique_data(): void
    {
        $existing = User::factory()->create();
        $this->actingAs($this->admin())->post('/admin/customers', ['name' => '', 'email' => $existing->email, 'password' => 'short'])->assertSessionHasErrors(['name', 'email', 'password']);
    }

    public function test_admin_can_update_customer_and_keep_or_change_password(): void
    {
        $customer = User::factory()->create();
        $original = $customer->password;
        $this->actingAs($this->admin())->put("/admin/customers/{$customer->id}", ['name' => 'New name', 'email' => $customer->email, 'password' => ''])->assertRedirect('/admin/customers');
        $this->assertSame($original, $customer->fresh()->password);
        $this->assertSame('New name', $customer->fresh()->name);
        $this->put("/admin/customers/{$customer->id}", ['name' => 'New name', 'email' => $customer->email, 'password' => 'newpassword'])->assertRedirect('/admin/customers');
        $this->assertTrue(Hash::check('newpassword', $customer->fresh()->password));
    }

    public function test_update_rejects_duplicate_email(): void
    {
        $customer = User::factory()->create();
        $other = User::factory()->create();
        $this->actingAs($this->admin())->put("/admin/customers/{$customer->id}", ['name' => 'Test', 'email' => $other->email])->assertSessionHasErrors('email');
    }

    public function test_admin_can_delete_customer(): void
    {
        $customer = User::factory()->create();
        $this->actingAs($this->admin())->delete("/admin/customers/{$customer->id}")->assertRedirect('/admin/customers');
        $this->assertDatabaseMissing('users', ['id' => $customer->id]);
    }

    public function test_admin_records_cannot_be_updated_or_deleted(): void
    {
        $admin = $this->admin();
        $target = $this->admin();
        $this->actingAs($admin)->put("/admin/customers/{$target->id}", ['name' => 'Bad', 'email' => $target->email])->assertNotFound();
        $this->delete("/admin/customers/{$target->id}")->assertNotFound();
        $this->assertDatabaseHas('users', ['id' => $target->id, 'name' => $target->name, 'role' => 'admin']);
    }

    public function test_customer_cannot_use_any_customer_route(): void
    {
        $customer = User::factory()->create();
        $this->actingAs($customer)->get('/admin/customers')->assertForbidden();
        $this->post('/admin/customers', [])->assertForbidden();
        $this->put("/admin/customers/{$customer->id}", [])->assertForbidden();
        $this->delete("/admin/customers/{$customer->id}")->assertForbidden();
    }

    public function test_guest_cannot_use_any_customer_route(): void
    {
        $this->get('/admin/customers')->assertRedirect('/login');
        $this->post('/admin/customers', [])->assertRedirect('/login');
        $this->put('/admin/customers/1', [])->assertRedirect('/login');
        $this->delete('/admin/customers/1')->assertRedirect('/login');
    }
}
