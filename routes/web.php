<?php

use App\Http\Controllers\SessionController;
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
    Route::get('/dashboard', fn () => Inertia::render('Dashboard'))->name('dashboard');
    Route::get('/admin/customers', function () {
        abort_unless(auth()->user()->role === 'admin', 403);

        return response('Customer management is not available yet');
    })->name('admin.customers');
    Route::post('/logout', [SessionController::class, 'destroy'])->name('logout');
});
