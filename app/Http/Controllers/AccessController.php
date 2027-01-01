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
        return $this->saveWindow($request, $accessRequest, false);
    }

    public function updateAccess(Request $request, AccessRequest $accessRequest)
    {
        return $this->saveWindow($request, $accessRequest, true);
    }

    public function end(AccessRequest $accessRequest)
    {
        DB::transaction(function () use ($accessRequest) {
            Video::whereKey($accessRequest->video_id)->lockForUpdate()->firstOrFail();
            $item = AccessRequest::whereKey($accessRequest->id)->lockForUpdate()->firstOrFail();
            $access = $item->access()->lockForUpdate()->first();
            if ($item->status !== 'approved' || ! $access || $access->expires_at->lessThanOrEqualTo(now())) {
                throw ValidationException::withMessages(['end' => 'This access is no longer active or scheduled']);
            }
            $item->update(['status' => 'ended']);
        }, 3);

        return redirect()->route('admin.requests');
    }

    private function saveWindow(Request $request, AccessRequest $accessRequest, bool $editing)
    {
        $data = $request->validate(\App\Support\AccessWindow::rules(), \App\Support\AccessWindow::messages());
        [$start, $end] = \App\Support\AccessWindow::toUtc($data);
        DB::transaction(function () use ($accessRequest, $start, $end, $editing) {
            Video::whereKey($accessRequest->video_id)->lockForUpdate()->firstOrFail();
            $item = AccessRequest::whereKey($accessRequest->id)->lockForUpdate()->firstOrFail();
            if ($item->status !== ($editing ? 'approved' : 'pending')) throw ValidationException::withMessages(['request' => 'This request cannot be updated']);
            if ($end->lessThanOrEqualTo(now())) throw ValidationException::withMessages(['expires_at' => 'The end must be in the future']);
            $others = AccessRequest::where('user_id', $item->user_id)->where('video_id', $item->video_id)->where('id', '!=', $item->id);
            $pending = (clone $others)->where('status', 'pending')->exists();
            $conflict = (clone $others)->where('status', 'approved')->whereHas('access', fn ($q) => $q->where('expires_at', '>', now())->orWhere(fn ($q) => $q->where('starts_at', '<', $end)->where('expires_at', '>', $start)))->exists();
            if ($pending || $conflict) throw ValidationException::withMessages(['request' => 'Another pending request or conflicting access exists for this customer and video']);
            $window = ['starts_at' => $start, 'expires_at' => $end];
            if ($editing) {
                $access = $item->access()->lockForUpdate()->first();
                if (! $access) throw ValidationException::withMessages(['request' => 'This approved request has no access period']);
                $access->update($window);
            } else {
                $item->access()->create($window);
                $item->update(['status' => 'approved']);
            }
        }, 3);
        return redirect()->route('admin.requests');
    }
}
