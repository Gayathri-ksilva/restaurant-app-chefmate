<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Category;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            ['name' => 'Rice & Curry', 'description' => 'Traditional rice and curry dishes'],
            ['name' => 'Fried Rice', 'description' => 'Delicious fried rice varieties'],
            ['name' => 'Kottu', 'description' => 'Spicy kottu roti'],
            ['name' => 'Beverages', 'description' => 'Drinks and refreshments']
        ];

        foreach ($categories as $category) {
            Category::create($category);
        }
    }
}