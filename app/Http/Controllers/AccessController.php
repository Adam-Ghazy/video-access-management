<?php

namespace App\Http\Controllers;

use App\Models\AccessRequest;
use App\Models\Video;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class AccessController extends Controller
{
    public function catalog(Request $request)
    {
        abort_unless($request->user()->role === 'customer', 403);
        $requests = AccessRequest::with('access')->where('user_id', $request->user()->id)->latest('id')->get()->groupBy('video_id');
        $videos = Video::orderBy('title')->get(['id', 'title'])->map(function ($video) use ($requests) {
            $items = $requests->get($video->id, collect());
            $pending = $items->firstWhere('status', 'pending');
            $approved = $items->first(fn ($item) => $item->status === 'approved' && $item->access && $item->access->expires_at->isFuture());
            $video->state = $pending ? 'Pending' : ($approved ? ($approved->access->starts_at->isFuture() ? 'Scheduled' : 'Active') : 'Available');
            $video->expires_at = $approved?->access?->expires_at?->toIso8601String();
            return $video;
        });
        return Inertia::render('Dashboard', ['videos' => $videos]);
    }

    public function store(Request $request, Video $video)
    {
        abort_unless($request->user()->role === 'customer', 403);
        DB::transaction(function () use ($request, $video) {
            Video::whereKey($video->id)->lockForUpdate()->firstOrFail();
            $items = AccessRequest::where('user_id', $request->user()->id)->where('video_id', $video->id);
            $blocked = (clone $items)->where('status', 'pending')->exists() || (clone $items)->where('status', 'approved')->whereHas('access', fn ($q) => $q->where('expires_at', '>', now()))->exists();
            if ($blocked) throw ValidationException::withMessages(['request' => 'A pending request or current access already exists']);
            AccessRequest::create(['user_id' => $request->user()->id, 'video_id' => $video->id, 'status' => 'pending']);
        }, 3);
        return redirect()->route('dashboard');
    }

    public function index()
    {
        return Inertia::render('Requests/Index', ['requests' => AccessRequest::with(['user:id,name,email', 'video:id,title', 'access'])->latest('id')->get()]);
    }

    public function approve(Request $request, AccessRequest $accessRequest)
    {
        $data = $request->validate([
            'starts_at' => ['required', 'date_format:Y-m-d\TH:i'],
            'expires_at' => ['required', 'date_format:Y-m-d\TH:i', 'after:starts_at', 'after:now'],
        ]);
        DB::transaction(function () use ($accessRequest, $data) {
            Video::whereKey($accessRequest->video_id)->lockForUpdate()->firstOrFail();
            $item = AccessRequest::whereKey($accessRequest->id)->lockForUpdate()->firstOrFail();
            if ($item->status !== 'pending') throw ValidationException::withMessages(['request' => 'This request has already been reviewed']);
            if (\Carbon\Carbon::createFromFormat('Y-m-d\TH:i', $data['expires_at'], 'UTC')->lessThanOrEqualTo(now())) throw ValidationException::withMessages(['expires_at' => 'The expiry must be in the future']);
            $exists = AccessRequest::where('user_id', $item->user_id)->where('video_id', $item->video_id)->where('status', 'approved')->whereHas('access', fn ($q) => $q->where('expires_at', '>', now()))->exists();
            if ($exists) throw ValidationException::withMessages(['request' => 'This customer already has access']);
            $item->access()->create($data);
            $item->update(['status' => 'approved']);
        }, 3);
        return redirect()->route('admin.requests');
    }
}
