<?php

namespace Tests\Feature;

use App\Models\AccessRequest;
use App\Models\User;
use App\Models\Video;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminPreviewTest extends TestCase
{
    use RefreshDatabase;

    public function test_only_admin_can_preview_even_with_customer_access(): void
    {
        Storage::fake('videos');
        Storage::disk('videos')->put('private.mp4', '0123456789');
        $video = Video::create(['title' => 'Private', 'path' => 'private.mp4']);
        $customer = User::factory()->create(['role' => 'customer']);
        $admin = User::factory()->create(['role' => 'admin']);
        $item = AccessRequest::create(['user_id' => $customer->id, 'video_id' => $video->id, 'status' => 'approved']);
        $item->access()->create(['starts_at' => now()->subMinute(), 'expires_at' => now()->addMinute()]);
        $url = "/admin/videos/{$video->id}/preview";

        $this->get($url)->assertRedirect('/login');
        $this->actingAs($customer)->get($url)->assertForbidden();
        $this->get($url, ['Range' => 'bytes=0-1'])->assertForbidden();
        $this->actingAs($admin)->get("/videos/{$video->id}/play")->assertForbidden();
        $this->get($url)->assertOk()->assertHeader('Cache-Control', 'no-store, private')->assertStreamedContent('0123456789');
        $this->get($url, ['Range' => 'bytes=2-5'])->assertStatus(206)->assertHeader('Content-Range', 'bytes 2-5/10')->assertStreamedContent('2345');
        $this->get($url, ['Range' => 'bytes=-3'])->assertStatus(206)->assertStreamedContent('789');
        $this->get($url, ['Range' => 'bytes=10-'])->assertStatus(416)->assertHeader('Content-Range', 'bytes */10');
        Storage::disk('videos')->delete('private.mp4');
        $this->get($url)->assertNotFound();
    }
}
