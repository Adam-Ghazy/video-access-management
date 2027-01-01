<?php

namespace App\Http\Controllers;

use App\Models\AccessRequest;
use App\Models\Video;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class PlaybackController extends Controller
{
    public function show(Request $request, Video $video)
    {
        abort_unless($request->user()->role === 'customer', 403);
        $now = now();
        $allowed = AccessRequest::where('user_id', $request->user()->id)
            ->where('video_id', $video->id)->where('status', 'approved')
            ->whereHas('access', fn ($query) => $query->where('starts_at', '<=', $now)->where('expires_at', '>', $now))
            ->exists();
        abort_unless($allowed, 403);

        return $this->stream($request, $video);
    }

    public function preview(Request $request, Video $video)
    {
        abort_unless($request->user()->role === 'admin', 403);

        return $this->stream($request, $video);
    }

    private function stream(Request $request, Video $video)
    {
        $disk = Storage::disk('videos');
        abort_unless($disk->exists($video->path), 404);
        $size = $disk->size($video->path);
        $mime = match (strtolower(pathinfo($video->path, PATHINFO_EXTENSION))) {
            'mp4' => 'video/mp4', 'webm' => 'video/webm', 'mov' => 'video/quicktime',
            default => 'application/octet-stream',
        };
        $headers = ['Accept-Ranges' => 'bytes', 'Content-Type' => $mime, 'Cache-Control' => 'private, no-store'];
        $start = 0;
        $end = $size - 1;
        $status = 200;
        $range = $request->header('Range');
        if ($range && preg_match('/^bytes=(\d*)-(\d*)$/', trim($range), $matches)) {
            if ($matches[1] === '' && $matches[2] === '') {
                return response('', 416, $headers + ['Content-Range' => "bytes */$size"]);
            }
            if ($matches[1] === '') {
                $length = (int) $matches[2];
                $start = max(0, $size - $length);
                if ($length === 0) $start = $size;
            } else {
                $start = (int) $matches[1];
                if ($matches[2] !== '') $end = min($end, (int) $matches[2]);
            }
            if ($start >= $size || $start > $end) {
                return response('', 416, $headers + ['Content-Range' => "bytes */$size"]);
            }
            $status = 206;
            $headers['Content-Range'] = "bytes $start-$end/$size";
        }
        $headers['Content-Length'] = (string) max(0, $end - $start + 1);
        return response()->stream(function () use ($disk, $video, $start, $end) {
            $stream = $disk->readStream($video->path);
            if (! is_resource($stream)) return;
            fseek($stream, $start);
            $remaining = $end - $start + 1;
            while ($remaining > 0 && ! feof($stream)) {
                $chunk = fread($stream, min(65536, $remaining));
                if ($chunk === false || $chunk === '') break;
                echo $chunk;
                $remaining -= strlen($chunk);
            }
            fclose($stream);
        }, $status, $headers);
    }
}
