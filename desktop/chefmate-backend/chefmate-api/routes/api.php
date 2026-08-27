<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\API\AuthController;
use App\Http\Controllers\API\CategoryController;
use App\Http\Controllers\API\ProductController;
use App\Http\Controllers\API\TableController;
use App\Http\Controllers\API\OrderController;
use App\Http\Controllers\API\UserController;
use App\Http\Controllers\API\ReportController;
use App\Http\Controllers\API\SettingController;

// Public
Route::post('/login', [AuthController::class, 'login']);

// Protected
Route::middleware('auth:sanctum')->group(function () {

    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user',    [AuthController::class, 'user']);

    Route::apiResource('categories', CategoryController::class);
    Route::apiResource('products',   ProductController::class);
    Route::apiResource('tables',     TableController::class);
    Route::put('tables/{table}/status', [TableController::class, 'updateStatus']);
    Route::apiResource('orders', OrderController::class);
    Route::get('orders/{order}/items', [OrderController::class, 'items']);

    // ── Reports (Admin only) ───────────────────────────────
    Route::middleware('admin')->prefix('reports')->group(function () {
        Route::get('summary',    [ReportController::class, 'summary']);
        Route::get('daily',      [ReportController::class, 'daily']);
        Route::get('monthly',    [ReportController::class, 'monthly']);
        Route::get('all-orders', [ReportController::class, 'allOrders']);
    });

    // Users (Admin only)
    Route::middleware('admin')->group(function () {
        Route::apiResource('users', UserController::class);
    });

    // System Settings — GET eka ohomම logged-in user kenekuta (cashier
    // wagē kenekuwath receipt print karanakota settings load karanna one),
    // PUT eka witharak Admin ta.
    Route::get('settings', [SettingController::class, 'index']);

    Route::middleware('admin')->group(function () {
        Route::put('settings', [SettingController::class, 'update']);
    });
});
