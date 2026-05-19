<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder 
{
    
    public function run(): void
    {
        // Admin User
        User::create([
            'name' => 'Admin User',
            'email' => 'admin@lemonjo.com',
            'password' => 'admin123',
            'role' => 'admin',
            'status' => 'active',
            'phone' => '0771234567'
        ]);

        // Cashier Users
        User::create([
            'name' => 'John Silva',
            'email' => 'john@lemonjo.com',
            'password' => 'cashier123',
            'role' => 'cashier',
            'status' => 'active',
            'phone' => '0777654321'
        ]);

        User::create([
            'name' => 'Sarah Perera',
            'email' => 'sarah@lemonjo.com',
            'password' => 'cashier123',
            'role' => 'cashier',
            'status' => 'active',
            'phone' => '0761234567'
        ]);
    }
}