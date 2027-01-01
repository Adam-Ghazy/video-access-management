<?php

namespace App\Http\Controllers;

use App\Models\Video;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;
use Throwable;

class VideoController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Videos/Index', [
            'videos' => Video::orderBy('title')->get(['id', 'title']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'file' => ['required', 'file', 'mimes:mp4,mov,webm', 'max:102400'],
        ]);
        $path = $data['file']->store('videos', 'videos');
        if ($path === false) {
            throw new RuntimeException('Video upload failed');
        }
        try {
            Video::create(['title' => $data['title'], 'path' => $path]);
        } catch (Throwable $error) {
            Storage::disk('videos')->delete($path);
            throw $error;
        }

        return redirect()->route('admin.videos');
    }

    public function update(Request $request, Video $video): RedirectResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'file' => ['nullable', 'file', 'mimes:mp4,mov,webm', 'max:102400'],
        ]);
        $newPath = null;
        if (isset($data['file'])) {
            $newPath = $data['file']->store('videos', 'videos');
            if ($newPath === false) {
                throw new RuntimeException('Video upload failed');
            }
        }
        try {
            $oldPath = DB::transaction(function () use ($video, $data, $newPath) {
                $current = Video::whereKey($video->id)->lockForUpdate()->firstOrFail();
                $oldPath = $current->path;
                $current->update(['title' => $data['title'], 'path' => $newPath ?? $oldPath]);
                return $oldPath;
            });
        } catch (Throwable $error) {
            if ($newPath !== null) {
                Storage::disk('videos')->delete($newPath);
            }
            throw $error;
        }
        if ($newPath !== null && ! Storage::disk('videos')->delete($oldPath)) {
            throw new RuntimeException('Old video could not be removed');
        }

        return redirect()->route('admin.videos');
    }

    public function destroy(Video $video): RedirectResponse
    {
        DB::transaction(function () use ($video) {
            $video = Video::whereKey($video->id)->lockForUpdate()->firstOrFail();
            $video->delete();
            if (! Storage::disk('videos')->delete($video->path)) {
                throw new RuntimeException('Video file could not be removed');
            }
        });

        return redirect()->route('admin.videos');
    }
}
