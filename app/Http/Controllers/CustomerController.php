<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CustomerController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Customers/Index', [
            'customers' => User::where('role', 'customer')->orderBy('name')->get(['id', 'name', 'email']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'max:255'],
        ]);
        User::create($data);

        return redirect()->route('admin.customers');
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $customer = User::where('role', 'customer')->findOrFail($id);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users')->ignore($customer->id)],
            'password' => ['nullable', 'string', 'min:8', 'max:255'],
        ]);
        if (empty($data['password'])) {
            unset($data['password']);
        }
        $customer->update($data);

        return redirect()->route('admin.customers');
    }

    public function destroy(int $id): RedirectResponse
    {
        User::where('role', 'customer')->findOrFail($id)->delete();

        return redirect()->route('admin.customers');
    }
}
