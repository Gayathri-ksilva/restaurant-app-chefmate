<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder 
{
    public function run(): void
    {
        // Admin
        User::create([
            'name' => 'Admin User',
            'email' => 'admin@lemonjo.com',
            'password' => 'admin123',
            'role' => 'admin',
            'status' => 'active',
            'phone' => '0771234567'
        ]);

        // Cashier
        User::create([
            'name' => 'John Silva',
            'email' => 'john@lemonjo.com',
            'password' => 'cashier123',
            'role' => 'cashier',
            'status' => 'active',
            'phone' => '0777654321'
        ]);

        // Kitchen Staff
        User::create([
            'name' => 'Kamal Fernando',
            'email' => 'kamal@lemonjo.com',
            'password' => 'kitchen123',
            'role' => 'kitchen_staff',
            'status' => 'active',
            'phone' => '0751234567'
        ]);

        // Waiter
        User::create([
            'name' => 'Nimal Perera',
            'email' => 'nimal@lemonjo.com',
            'password' => 'waiter123',
            'role' => 'waiter',
            'status' => 'active',
            'phone' => '0781234567'
        ]);
    }
}