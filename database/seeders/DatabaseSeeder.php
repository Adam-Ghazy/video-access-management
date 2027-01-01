<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        foreach ([
            ['Admin Demo', 'admin@example.com', 'admin'],
            ['Customer One', 'customer1@example.com', 'customer'],
            ['Customer Two', 'customer2@example.com', 'customer'],
        ] as [$name, $email, $role]) {
            User::unguarded(fn () => User::firstOrCreate(
                ['email' => $email],
                ['name' => $name, 'role' => $role, 'password' => 'DemoPassword123!'],
            ));
        }
    }
}
