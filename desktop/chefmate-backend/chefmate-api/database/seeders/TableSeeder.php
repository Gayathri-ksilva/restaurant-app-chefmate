<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Table;

class TableSeeder extends Seeder
{
    public function run(): void
    {
        $tables = [
            ['number' => '1', 'capacity' => 4, 'location' => 'Window side', 'status' => 'available'],
            ['number' => '2', 'capacity' => 2, 'location' => 'Corner', 'status' => 'available'],
            ['number' => '3', 'capacity' => 6, 'location' => 'Center', 'status' => 'available'],
            ['number' => '4', 'capacity' => 4, 'location' => 'Garden', 'status' => 'available'],
            ['number' => '5', 'capacity' => 4, 'location' => 'Window side', 'status' => 'available'],
            ['number' => '6', 'capacity' => 2, 'location' => 'Corner', 'status' => 'available'],
            ['number' => '7', 'capacity' => 8, 'location' => 'Private room', 'status' => 'available'],
            ['number' => '8', 'capacity' => 4, 'location' => 'Center', 'status' => 'available'],
            ['number' => '9', 'capacity' => 2, 'location' => 'Bar area', 'status' => 'available'],
            ['number' => '10', 'capacity' => 4, 'location' => 'Patio', 'status' => 'available']
        ];

        foreach ($tables as $table) {
            Table::create($table);
        }
    }
}