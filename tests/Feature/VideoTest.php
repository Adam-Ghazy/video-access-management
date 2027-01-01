<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class VideoTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_list_hides_paths(): void
    {
        \App\Models\Video::create(['title' => 'Training', 'path' => 'videos/private.mp4']);
        $admin = User::factory()->create(['role' => 'admin']);
        $this->actingAs($admin)->get('/admin/videos')->assertOk()->assertInertia(fn ($page) => $page
            ->component('Videos/Index')->has('videos', 1)->where('videos.0.title', 'Training')->missing('videos.0.path'));
    }

    public function test_validation_rejects_missing_invalid_and_oversized_files(): void
    {
        Storage::fake('videos');
        $this->actingAs(User::factory()->create(['role' => 'admin']));
        $this->post('/admin/videos', [])->assertSessionHasErrors(['title', 'file']);
        $this->post('/admin/videos', ['title' => str_repeat('a', 256), 'file' => UploadedFile::fake()->create('bad.mp4', 20, 'text/plain')])->assertSessionHasErrors(['title', 'file']);
        Storage::disk('videos')->put('spoof.txt', 'not a video');
        $spoof = new UploadedFile(Storage::disk('videos')->path('spoof.txt'), 'spoof.mp4', 'video/mp4', null, true);
        $this->post('/admin/videos', ['title' => 'Spoofed', 'file' => $spoof])->assertSessionHasErrors('file');
        Storage::disk('videos')->delete('spoof.txt');
        $this->post('/admin/videos', ['title' => 'Large', 'file' => UploadedFile::fake()->create('large.mp4', 102401, 'video/mp4')])->assertSessionHasErrors('file');
        $this->assertDatabaseCount('videos', 0);
        $this->assertSame([], Storage::disk('videos')->allFiles('videos'));
    }

    public function test_admin_can_replace_keep_and_delete_files(): void
    {
        Storage::fake('videos');
        $admin = User::factory()->create(['role' => 'admin']);
        $this->actingAs($admin)->post('/admin/videos', ['title' => 'First', 'file' => UploadedFile::fake()->create('first.mp4', 10, 'video/mp4')])->assertRedirect();
        $video = \App\Models\Video::firstOrFail();
        $old = $video->path;
        Storage::disk('videos')->assertExists($old);
        $this->put("/admin/videos/{$video->id}", ['title' => 'Renamed'])->assertRedirect();
        $this->assertSame($old, $video->fresh()->path);
        $this->put("/admin/videos/{$video->id}", ['title' => 'Replacement', 'file' => UploadedFile::fake()->create('new.webm', 10, 'video/webm')])->assertRedirect();
        $new = $video->fresh()->path;
        $this->assertNotSame($old, $new);
        Storage::disk('videos')->assertMissing($old);
        Storage::disk('videos')->assertExists($new);
        $this->delete("/admin/videos/{$video->id}")->assertRedirect();
        Storage::disk('videos')->assertMissing($new);
        $this->assertDatabaseMissing('videos', ['id' => $video->id]);
    }

    public function test_failed_database_delete_preserves_video_file(): void
    {
        Storage::fake('videos');
        Storage::disk('videos')->put('videos/private.mp4', 'secret');
        $video = \App\Models\Video::create(['title' => 'Private', 'path' => 'videos/private.mp4']);
        \App\Models\Video::deleting(fn () => throw new \RuntimeException('Delete failed'));

        try {
            $this->actingAs(User::factory()->create(['role' => 'admin']))
                ->delete("/admin/videos/{$video->id}")->assertServerError();
            $this->assertDatabaseHas('videos', ['id' => $video->id]);
            Storage::disk('videos')->assertExists('videos/private.mp4');
        } finally {
            \App\Models\Video::flushEventListeners();
        }
    }

    public function test_unauthorized_users_cannot_manage_videos(): void
    {
        $this->assertSame(storage_path('app/videos-private'), config('filesystems.disks.videos.root'));
        $this->assertFalse((bool) config('filesystems.disks.videos.serve', false));
        Storage::fake('videos');
        Storage::disk('videos')->put('videos/private.mp4', 'secret');
        $video = \App\Models\Video::create(['title' => 'Private', 'path' => 'videos/private.mp4']);
        $this->get('/admin/videos')->assertRedirect('/login');
        $this->post('/admin/videos', [])->assertRedirect('/login');
        $this->put("/admin/videos/{$video->id}", [])->assertRedirect('/login');
        $this->delete("/admin/videos/{$video->id}")->assertRedirect('/login');
        $this->actingAs(User::factory()->create())->get('/admin/videos')->assertForbidden();
        $this->post('/admin/videos', [])->assertForbidden();
        $this->put("/admin/videos/{$video->id}", [])->assertForbidden();
        $this->delete("/admin/videos/{$video->id}")->assertForbidden();
        $this->get('/storage/videos/private.mp4')->assertForbidden();
        $this->assertDatabaseHas('videos', ['id' => $video->id, 'title' => 'Private']);
        Storage::disk('videos')->assertExists('videos/private.mp4');
    }

    public function test_admin_can_upload_video(): void
    {
        Storage::fake('videos');
        $admin = User::factory()->create(['role' => 'admin']);
        $this->actingAs($admin)->post('/admin/videos', [
            'title' => 'Training',
            'file' => UploadedFile::fake()->create('clip.mp4', 100, 'video/mp4'),
        ])->assertRedirect('/admin/videos');
        $this->assertDatabaseHas('videos', ['title' => 'Training']);
    }
}
