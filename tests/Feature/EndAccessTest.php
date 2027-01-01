<?php

namespace Tests\Feature;

use App\Models\AccessRequest;
use App\Models\User;
use App\Models\Video;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class EndAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_ends_active_access_and_customer_can_request_again(): void
    {
        $this->travelTo(Carbon::parse('2027-01-01 12:00:00 UTC'));
        Storage::fake('videos');
        Storage::disk('videos')->put('private.mp4', '0123456789');
        $customer = User::factory()->create(['role' => 'customer']);
        $admin = User::factory()->create(['role' => 'admin']);
        $video = Video::create(['title' => 'Private', 'path' => 'private.mp4']);
        $item = AccessRequest::create(['user_id' => $customer->id, 'video_id' => $video->id, 'status' => 'approved']);
        $item->access()->create(['starts_at' => now()->subHour(), 'expires_at' => now()->addHour()]);
        $url = "/admin/requests/{$item->id}/end";
        $this->post($url)->assertRedirect('/login');
        $this->actingAs($customer)->post($url)->assertForbidden();
        $this->get("/videos/{$video->id}/play", ['Range' => 'bytes=0-1'])->assertStatus(206);
        $this->actingAs($admin)->post($url)->assertRedirect('/admin/requests')->assertSessionHasNoErrors();
        $this->assertDatabaseHas('access_requests', ['id' => $item->id, 'status' => 'ended', 'updated_at' => '2027-01-01 12:00:00']);
        $this->assertDatabaseHas('video_accesses', ['access_request_id' => $item->id, 'starts_at' => '2027-01-01 11:00:00', 'expires_at' => '2027-01-01 13:00:00']);
        $this->post($url)->assertSessionHasErrors('end');
        $this->actingAs($customer)->get("/videos/{$video->id}/play", ['Range' => 'bytes=0-1'])->assertForbidden();
        $this->post("/videos/{$video->id}/requests")->assertRedirect('/dashboard');
        $this->assertDatabaseHas('access_requests', ['user_id' => $customer->id, 'video_id' => $video->id, 'status' => 'pending']);
    }

    public function test_scheduled_can_end_but_expired_pending_and_missing_access_cannot(): void
    {
        $this->travelTo(Carbon::parse('2027-01-01 12:00:00 UTC'));
        $admin = User::factory()->create(['role' => 'admin']);
        $customer = User::factory()->create(['role' => 'customer']);
        $video = Video::create(['title' => 'Private', 'path' => 'private.mp4']);
        $scheduled = AccessRequest::create(['user_id' => $customer->id, 'video_id' => $video->id, 'status' => 'approved']);
        $scheduled->access()->create(['starts_at' => now()->addHour(), 'expires_at' => now()->addHours(2)]);
        $expired = AccessRequest::create(['user_id' => $customer->id, 'video_id' => $video->id, 'status' => 'approved']);
        $expired->access()->create(['starts_at' => now()->subHour(), 'expires_at' => now()]);
        $pending = AccessRequest::create(['user_id' => $customer->id, 'video_id' => $video->id, 'status' => 'pending']);
        $missing = AccessRequest::create(['user_id' => $customer->id, 'video_id' => $video->id, 'status' => 'approved']);
        $this->actingAs($admin)->post("/admin/requests/{$scheduled->id}/end")->assertSessionHasNoErrors();
        foreach ([$expired, $pending, $missing] as $item) {
            $this->post("/admin/requests/{$item->id}/end")->assertSessionHasErrors('end');
        }
        $this->assertDatabaseHas('access_requests', ['id' => $scheduled->id, 'status' => 'ended']);
    }
}
