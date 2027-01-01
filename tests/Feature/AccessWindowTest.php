<?php

namespace Tests\Feature;

use App\Models\AccessRequest;
use App\Models\User;
use App\Models\Video;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AccessWindowTest extends TestCase
{
    use RefreshDatabase;

    public function test_access_edit_authorization_validation_and_conflicts(): void
    {
        $this->travelTo(Carbon::parse('2027-01-01 12:00:00', 'UTC'));
        $customer = User::factory()->create()->fresh();
        $admin = User::factory()->create(['role' => 'admin']);
        $video = Video::create(['title' => 'Training', 'path' => 'private.mp4']);
        $old = AccessRequest::create(['user_id' => $customer->id, 'video_id' => $video->id, 'status' => 'approved']);
        $old->access()->create(['starts_at' => '2026-12-31 10:00:00', 'expires_at' => '2026-12-31 11:00:00']);
        $url = "/admin/requests/{$old->id}/access";
        $valid = ['starts_at' => '2027-01-01T19:00', 'expires_at' => '2027-01-01T20:00'];
        $this->put($url, $valid)->assertRedirect('/login');
        $this->actingAs($customer)->put($url, $valid)->assertForbidden();
        $this->actingAs($admin)->put($url, ['starts_at' => '2027-01-01T18:00', 'expires_at' => '2027-01-01T19:00'])->assertSessionHasErrors('expires_at');
        $this->put($url, ['starts_at' => 'invalid', 'expires_at' => '2027-01-01T20:00'])->assertSessionHasErrors('starts_at');
        $this->put($url, ['starts_at' => '2027-01-01T20:00', 'expires_at' => '2027-01-01T19:00'])->assertSessionHasErrors('expires_at');
        $new = AccessRequest::create(['user_id' => $customer->id, 'video_id' => $video->id, 'status' => 'pending']);
        $this->put($url, $valid)->assertSessionHasErrors('request');
        $this->put("/admin/requests/{$new->id}/access", $valid)->assertSessionHasErrors('request');
        $new->update(['status' => 'approved']);
        $new->access()->create(['starts_at' => '2027-01-01 13:00:00', 'expires_at' => '2027-01-01 14:00:00']);
        $this->put($url, $valid)->assertSessionHasErrors('request');
        $this->assertDatabaseHas('video_accesses', ['access_request_id' => $old->id, 'expires_at' => '2026-12-31 11:00:00']);
    }

    public function test_approval_and_edit_convert_jakarta_to_utc_and_preserve_ownership(): void
    {
        $this->travelTo(Carbon::parse('2027-01-01 12:00:00', 'UTC'));
        $customer = User::factory()->create()->fresh();
        $admin = User::factory()->create(['role' => 'admin']);
        $video = Video::create(['title' => 'Training', 'path' => 'private.mp4']);
        $item = AccessRequest::create(['user_id' => $customer->id, 'video_id' => $video->id, 'status' => 'pending']);
        $this->actingAs($admin)->post("/admin/requests/{$item->id}/approve", ['starts_at' => '2027-01-01T19:01', 'expires_at' => '2027-01-01T20:00'])->assertSessionHasNoErrors();
        $this->assertDatabaseHas('video_accesses', ['access_request_id' => $item->id, 'starts_at' => '2027-01-01 12:01:00', 'expires_at' => '2027-01-01 13:00:00']);
        $this->put("/admin/requests/{$item->id}/access", ['starts_at' => '2027-01-01T19:00', 'expires_at' => '2027-01-01T21:00', 'user_id' => $admin->id])->assertSessionHasNoErrors();
        $this->assertDatabaseHas('video_accesses', ['access_request_id' => $item->id, 'starts_at' => '2027-01-01 12:00:00', 'expires_at' => '2027-01-01 14:00:00']);
        $this->assertDatabaseHas('access_requests', ['id' => $item->id, 'user_id' => $customer->id, 'status' => 'approved']);
        $this->actingAs($customer)->get('/dashboard')->assertInertia(fn ($page) => $page->where('videos.0.state', 'Active'));
        $this->travelTo(Carbon::parse('2027-01-01 14:00:00', 'UTC'));
        $this->get('/dashboard')->assertInertia(fn ($page) => $page->where('videos.0.state', 'Available'));
    }
}
