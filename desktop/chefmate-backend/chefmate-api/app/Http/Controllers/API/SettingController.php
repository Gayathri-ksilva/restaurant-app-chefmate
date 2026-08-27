<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use Illuminate\Http\Request;

class SettingController extends Controller
{
    /**
     * Get system settings (single row).
     */
    public function index()
    {
        return response()->json([
            'success' => true,
            'data'    => Setting::current(),
        ]);
    }

    /**
     * Update system settings.
     * "sometimes" — frontend eke card 4kin ekak witharak save karanakota,
     * ee card eke fields witharak send wenawa, ithin wenat fields
     * required kiyala fail wenne na.
     */
    public function update(Request $request)
    {
        $validated = $request->validate([
            'restaurant_name'      => 'sometimes|required|string|max:255',
            'restaurant_address'   => 'sometimes|nullable|string',
            'restaurant_phone'     => 'sometimes|nullable|string|max:20',

            'tax_rate'             => 'sometimes|required|numeric|min:0|max:100',
            'service_charge'       => 'sometimes|required|numeric|min:0|max:100',
            'currency_symbol'      => 'sometimes|required|string|max:10',

            'receipt_header'       => 'sometimes|required|string|max:255',
            'receipt_footer'       => 'sometimes|nullable|string',
            'print_logo'           => 'sometimes|boolean',

            'notify_low_stock'     => 'sometimes|boolean',
            'notify_new_orders'    => 'sometimes|boolean',
            'notify_reservations'  => 'sometimes|boolean',
        ]);

        $settings = Setting::current();
        $settings->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Settings updated successfully',
            'data'    => $settings,
        ]);
    }
}
