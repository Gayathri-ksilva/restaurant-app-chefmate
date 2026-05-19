<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Table;
use Illuminate\Http\Request;

class TableController extends Controller
{
    /**
     * Get all tables
     */
    public function index()
    {
        $tables = Table::all();
        
        return response()->json([
            'success' => true,
            'data' => $tables
        ]);
    }

    /**
     * Create table
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'number' => 'required|string|max:10',
            'capacity' => 'required|integer|min:1',
            'location' => 'nullable|string|max:255',
            'status' => 'in:available,occupied,reserved'
        ]);

        $table = Table::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Table created successfully',
            'data' => $table
        ], 201);
    }

    /**
     * Get single table
     */
    public function show(Table $table)
    {
        return response()->json([
            'success' => true,
            'data' => $table
        ]);
    }

    /**
     * Update table
     */
    public function update(Request $request, Table $table)
    {
        $validated = $request->validate([
            'number' => 'required|string|max:10',
            'capacity' => 'required|integer|min:1',
            'location' => 'nullable|string|max:255',
            'status' => 'in:available,occupied,reserved'
        ]);

        $table->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Table updated successfully',
            'data' => $table
        ]);
    }

    /**
     * Delete table
     */
    public function destroy(Table $table)
    {
        // Check if table is occupied
        if ($table->status === 'occupied') {
            return response()->json([
                'success' => false,
                'message' => 'Cannot delete occupied table'
            ], 400);
        }

        $table->delete();

        return response()->json([
            'success' => true,
            'message' => 'Table deleted successfully'
        ]);
    }

    /**
     * Update table status
     */
    public function updateStatus(Request $request, Table $table)
    {
        $validated = $request->validate([
            'status' => 'required|in:available,occupied,reserved'
        ]);

        $table->update(['status' => $validated['status']]);

        return response()->json([
            'success' => true,
            'message' => 'Table status updated successfully',
            'data' => $table
        ]);
    }
}