<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\API\AuthController;
use App\Http\Controllers\API\CategoryController;
use App\Http\Controllers\API\ProductController;
use App\Http\Controllers\API\TableController;
use App\Http\Controllers\API\OrderController;
use App\Http\Controllers\API\UserController;

// Public routes
Route::post('/login', [AuthController::class, 'login']);

// Protected routes
Route::middleware('auth:sanctum')->group(function () {
    // Auth
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user', [AuthController::class, 'user']);
    
    // Categories
    Route::apiResource('categories', CategoryController::class);
    
    // Products
    Route::apiResource('products', ProductController::class);
    
    // Tables
    Route::apiResource('tables', TableController::class);
    Route::put('tables/{table}/status', [TableController::class, 'updateStatus']);
    
    // Orders
    Route::apiResource('orders', OrderController::class);
    Route::get('orders/{order}/items', [OrderController::class, 'items']);
    
    // Users (Admin only)
    Route::middleware('admin')->group(function () {
        Route::apiResource('users', UserController::class);
    });
    
    // Reports
    Route::get('reports/daily', [OrderController::class, 'dailyReport']);
    Route::get('reports/monthly', [OrderController::class, 'monthlyReport']);
});