<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Video;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RequestTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_can_request_video(): void
    {
        $customer = User::factory()->create()->fresh();
        $video = Video::create(['title' => 'Training', 'path' => 'private.mp4']);
        $this->actingAs($customer)->post("/videos/{$video->id}/requests")->assertRedirect('/dashboard');
        $this->assertDatabaseHas('access_requests', ['user_id' => $customer->id, 'video_id' => $video->id, 'status' => 'pending']);
        $this->assertDatabaseCount('video_accesses', 0);
    }

    public function test_roles_and_customer_ownership(): void
    {
        $video = Video::create(['title' => 'Private', 'path' => 'secret.mp4']);
        $this->post("/videos/{$video->id}/requests")->assertRedirect('/login');
        $admin = User::factory()->create(['role' => 'admin']);
        $this->actingAs($admin)->post("/videos/{$video->id}/requests")->assertForbidden();
        $first = User::factory()->create()->fresh();
        $second = User::factory()->create()->fresh();
        $this->actingAs($first)->post("/videos/{$video->id}/requests", ['user_id' => $second->id]);
        $this->assertDatabaseHas('access_requests', ['user_id' => $first->id, 'video_id' => $video->id]);
        $this->actingAs($second)->get('/admin/requests')->assertForbidden();
        $id = \App\Models\AccessRequest::firstOrFail()->id;
        $this->post("/admin/requests/{$id}/approve", [])->assertForbidden();
        $this->get('/dashboard')->assertOk()->assertInertia(fn ($page) => $page->component('Dashboard')->where('videos.0.state', 'Available')->missing('videos.0.path'));
    }

    public function test_approval_validation_duplicate_and_expiry_boundary(): void
    {
        $this->travelTo(\Carbon\Carbon::parse('2027-01-01 12:00:00', 'UTC'));
        $customer = User::factory()->create()->fresh();
        $admin = User::factory()->create(['role' => 'admin']);
        $video = Video::create(['title' => 'Training', 'path' => 'private.mp4']);
        $this->actingAs($customer)->post("/videos/{$video->id}/requests")->assertRedirect();
        $this->post("/videos/{$video->id}/requests")->assertSessionHasErrors('request');
        $item = \App\Models\AccessRequest::firstOrFail();
        $this->actingAs($admin)->post("/admin/requests/{$item->id}/approve", ['starts_at' => '2027-01-01T19:00', 'expires_at' => '2027-01-01T19:00'])->assertSessionHasErrors('expires_at');
        $this->assertDatabaseCount('video_accesses', 0);
        $this->post("/admin/requests/{$item->id}/approve", ['starts_at' => '2027-01-01T19:01', 'expires_at' => '2027-01-01T20:00'])->assertRedirect('/admin/requests');
        $this->post("/admin/requests/{$item->id}/approve", ['starts_at' => '2027-01-01T12:00', 'expires_at' => '2027-01-01T14:00'])->assertSessionHasErrors('request');
        $this->assertDatabaseCount('video_accesses', 1);
        $this->actingAs($customer)->get('/dashboard')->assertInertia(fn ($page) => $page->where('videos.0.state', 'Scheduled'));
        $this->post("/videos/{$video->id}/requests")->assertSessionHasErrors('request');
        $this->travelTo(\Carbon\Carbon::parse('2027-01-01 12:01:00', 'UTC'));
        $this->get('/dashboard')->assertInertia(fn ($page) => $page->where('videos.0.state', 'Active'));
        $this->travelTo(\Carbon\Carbon::parse('2027-01-01 13:00:00', 'UTC'));
        $this->get('/dashboard')->assertInertia(fn ($page) => $page->where('videos.0.state', 'Available'));
        $this->post("/videos/{$video->id}/requests")->assertRedirect('/dashboard');
        $this->assertDatabaseCount('access_requests', 2);
    }
}
