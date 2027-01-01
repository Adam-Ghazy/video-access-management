<?php

namespace Tests\Feature;

use App\Models\AccessRequest;
use App\Models\User;
use App\Models\Video;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class PlaybackTest extends TestCase
{
    use RefreshDatabase;

    public function test_authorization_boundaries_and_private_paths(): void
    {
        $this->travelTo(\Carbon\Carbon::parse('2027-01-01 12:00:00 UTC'));
        Storage::fake('videos');
        Storage::disk('videos')->put('videos/private.mp4', '0123456789');
        $user = User::factory()->create()->fresh();
        $other = User::factory()->create()->fresh();
        $video = Video::create(['title' => 'Video', 'path' => 'videos/private.mp4']);
        $url = "/videos/{$video->id}/play";
        $this->get($url)->assertRedirect('/login');
        $this->actingAs($other)->get($url, ['Range' => 'bytes=0-1'])->assertForbidden();
        $this->actingAs($user)->get($url)->assertForbidden();
        $item = AccessRequest::create(['user_id' => $user->id, 'video_id' => $video->id, 'status' => 'pending']);
        $item->access()->create(['starts_at' => now(), 'expires_at' => now()->addHour()]);
        $this->get($url)->assertForbidden();
        $item->update(['status' => 'approved']);
        $another = Video::create(['title' => 'Other', 'path' => 'videos/private.mp4']);
        $this->get("/videos/{$another->id}/play", ['Range' => 'bytes=0-1'])->assertForbidden();
        $item->access->update(['starts_at' => now()->addSecond()]);
        $this->get($url)->assertForbidden();
        $this->travel(1)->seconds();
        $this->get($url)->assertOk();
        $this->travelTo(\Carbon\Carbon::parse('2027-01-01 13:00:00 UTC'));
        $this->get($url, ['Range' => 'bytes=1-2'])->assertForbidden();
        $this->get('/storage/videos/private.mp4')->assertForbidden();
        $this->get('/dashboard')->assertInertia(fn ($page) => $page->missing('videos.0.path')->where('videos.0.state', 'Available'));
    }

    public function test_ranges_and_missing_file(): void
    {
        Storage::fake('videos');
        Storage::disk('videos')->put('videos/private.mp4', '0123456789');
        $user = User::factory()->create()->fresh();
        $video = Video::create(['title' => 'Video', 'path' => 'videos/private.mp4']);
        $item = AccessRequest::create(['user_id' => $user->id, 'video_id' => $video->id, 'status' => 'approved']);
        $item->access()->create(['starts_at' => now()->subMinute(), 'expires_at' => now()->addMinute()]);
        $url = "/videos/{$video->id}/play";
        $this->actingAs($user)->get($url, ['Range' => 'bytes=2-5'])->assertStatus(206)->assertHeader('Content-Range', 'bytes 2-5/10')->assertHeader('Content-Type', 'video/mp4')->assertStreamedContent('2345');
        $this->get($url, ['Range' => 'bytes=-3'])->assertStatus(206)->assertStreamedContent('789');
        $this->get($url, ['Range' => 'bytes=7-'])->assertStatus(206)->assertStreamedContent('789');
        $this->get($url, ['Range' => 'bytes=8-99'])->assertStatus(206)->assertStreamedContent('89');
        $this->get($url, ['Range' => 'bytes=10-'])->assertStatus(416)->assertHeader('Content-Range', 'bytes */10');
        $this->get($url, ['Range' => 'bytes=-0'])->assertStatus(416);
        Storage::disk('videos')->delete('videos/private.mp4');
        $this->get($url)->assertNotFound();
    }

    public function test_customer_can_stream_an_active_video(): void
    {
        Storage::fake('videos');
        Storage::disk('videos')->put('videos/private.mp4', '0123456789');
        $user = User::factory()->create()->fresh();
        $video = Video::create(['title' => 'Video', 'path' => 'videos/private.mp4']);
        $access = AccessRequest::create(['user_id' => $user->id, 'video_id' => $video->id, 'status' => 'approved']);
        $access->access()->create(['starts_at' => now()->subMinute(), 'expires_at' => now()->addMinute()]);

        $this->actingAs($user)->get("/videos/{$video->id}/play")->assertOk()->assertStreamedContent('0123456789');
    }
}
