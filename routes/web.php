<?php

use App\Http\Controllers\SessionController;
use App\Http\Controllers\AccessController;
use App\Http\Controllers\CustomerController;
use App\Http\Controllers\VideoController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', fn (\Illuminate\Http\Request $request) => redirect()->route(
    $request->user()?->role === 'admin' ? 'admin.customers' : 'dashboard'
));
Route::middleware('guest')->group(function () {
    Route::get('/login', [SessionController::class, 'create'])->name('login');
    Route::post('/login', [SessionController::class, 'store'])->middleware('throttle:5,1');
});
Route::middleware('auth')->group(function () {
    Route::get('/dashboard', [AccessController::class, 'catalog'])->name('dashboard');
    Route::get('/videos/{video}/play', [\App\Http\Controllers\PlaybackController::class, 'show']);
    Route::post('/videos/{video}/requests', [AccessController::class, 'store']);
    Route::middleware(\App\Http\Middleware\RequireAdmin::class)->group(function () {
        Route::get('/admin/customers', [CustomerController::class, 'index'])->name('admin.customers');
        Route::post('/admin/customers', [CustomerController::class, 'store']);
        Route::put('/admin/customers/{id}', [CustomerController::class, 'update']);
        Route::delete('/admin/customers/{id}', [CustomerController::class, 'destroy']);
        Route::get('/admin/requests', [AccessController::class, 'index'])->name('admin.requests');
        Route::post('/admin/requests/{accessRequest}/approve', [AccessController::class, 'approve']);
        Route::put('/admin/requests/{accessRequest}/access', [AccessController::class, 'updateAccess']);
        Route::post('/admin/requests/{accessRequest}/end', [AccessController::class, 'end']);
        Route::get('/admin/videos/{video}/preview', [\App\Http\Controllers\PlaybackController::class, 'preview']);
        Route::get('/admin/videos', [VideoController::class, 'index'])->name('admin.videos');
        Route::post('/admin/videos', [VideoController::class, 'store']);
        Route::put('/admin/videos/{video}', [VideoController::class, 'update']);
        Route::delete('/admin/videos/{video}', [VideoController::class, 'destroy']);
    });
    Route::post('/logout', [SessionController::class, 'destroy'])->name('logout');
});
