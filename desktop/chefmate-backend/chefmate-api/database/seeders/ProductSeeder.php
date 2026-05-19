<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Product;

class ProductSeeder extends Seeder
{
    public function run(): void
    {
        $products = [
            // Rice & Curry
            ['category_id' => 1, 'name' => 'Chicken Rice', 'icon' => '🍛', 'price' => 350.00, 'description' => 'Delicious chicken rice with curry', 'available' => true],
            ['category_id' => 1, 'name' => 'Fish Rice', 'icon' => '🍚', 'price' => 400.00, 'description' => 'Fresh fish with rice', 'available' => true],
            ['category_id' => 1, 'name' => 'Veg Rice', 'icon' => '🥗', 'price' => 300.00, 'description' => 'Healthy vegetable rice', 'available' => true],
            
            // Fried Rice
            ['category_id' => 2, 'name' => 'Chicken Fried Rice', 'icon' => '🍳', 'price' => 450.00, 'description' => 'Special fried rice with chicken', 'available' => true],
            ['category_id' => 2, 'name' => 'Seafood Fried Rice', 'icon' => '🦐', 'price' => 550.00, 'description' => 'Mixed seafood fried rice', 'available' => true],
            ['category_id' => 2, 'name' => 'Egg Fried Rice', 'icon' => '🥚', 'price' => 350.00, 'description' => 'Simple egg fried rice', 'available' => true],
            
            // Kottu
            ['category_id' => 3, 'name' => 'Chicken Kottu', 'icon' => '🍜', 'price' => 400.00, 'description' => 'Spicy chicken kottu', 'available' => true],
            ['category_id' => 3, 'name' => 'Cheese Kottu', 'icon' => '🧀', 'price' => 500.00, 'description' => 'Kottu with melted cheese', 'available' => true],
            
            // Beverages
            ['category_id' => 4, 'name' => 'Coke', 'icon' => '🥤', 'price' => 150.00, 'description' => 'Cold Coca-Cola', 'available' => true],
            ['category_id' => 4, 'name' => 'Fresh Juice', 'icon' => '🧃', 'price' => 200.00, 'description' => 'Freshly squeezed juice', 'available' => true],
            ['category_id' => 4, 'name' => 'Ice Cream', 'icon' => '🍨', 'price' => 180.00, 'description' => 'Vanilla ice cream', 'available' => false]
        ];

        foreach ($products as $product) {
            Product::create($product);
        }
    }
}