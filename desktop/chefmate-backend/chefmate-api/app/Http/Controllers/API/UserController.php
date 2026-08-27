<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    /**
     * Get all users (Admin only)
     */
    public function index()
    {
        $users = User::all();
        
        return response()->json([
            'success' => true,
            'data' => $users
        ]);
    }

    /**
     * Create user (Admin only)
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:6',
            'role' => 'required|in:admin,cashier,kitchen_staff,waiter',
            'status' => 'in:active,inactive',
            'phone' => 'nullable|string|max:20'
        ]);

        // ✅ Model mutator (setPasswordAttribute) automatically handles hashing
        $user = User::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'User created successfully',
            'data' => $user
        ], 201);
    }

    /**
     * Get single user
     */
    public function show(User $user)
    {
        return response()->json([
            'success' => true,
            'data' => $user
        ]);
    }

    /**
     * Update user
     */
    public function update(Request $request, User $user)
    {
        // ✅ "sometimes" — meke wenne field eka request eke thiyenawanam witharak
        // validate karanawa. Password witharak send karana requests walata
        // (self service change-password wagē) name/email/role force karanne na,
        // ehema nathnam existing role eka enum eken pitin thiyennama (kitchen_staff/waiter)
        // whole update eka fail wela thibba.
        $validated = $request->validate([
            'name'   => 'sometimes|required|string|max:255',
            'email'  => 'sometimes|required|email|unique:users,email,' . $user->id,
            'role'   => 'sometimes|required|in:admin,cashier,kitchen_staff,waiter',
            'status' => 'sometimes|in:active,inactive',
            'phone'  => 'nullable|string|max:20'
        ]);

        // If password is provided
        if ($request->filled('password')) {

            // ✅ User tama own password eka change karanakota, current_password eka
            // correct da kiyala backend eken verify karanawa (frontend eken witharak
            // check kalath, eka bypass karanna puluwan nisa).
            if ($request->user()->id === $user->id) {
                if (!$request->filled('current_password') ||
                    !Hash::check($request->current_password, $user->password)) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Current password is incorrect',
                        'errors'  => ['current_password' => ['Current password is incorrect']]
                    ], 422);
                }
            }

            $validated['password'] = $request->password;
        }

        $user->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'User updated successfully',
            'data' => $user
        ]);
    }

    /**
     * Delete user
     */
    public function destroy(User $user)
    {
        // Prevent deleting yourself
        if ($user->id === auth()->id()) {
            return response()->json([
                'success' => false,
                'message' => 'You cannot delete your own account'
            ], 400);
        }

        $user->delete();

        return response()->json([
            'success' => true,
            'message' => 'User deleted successfully'
        ]);
    }
}