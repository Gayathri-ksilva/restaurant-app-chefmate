<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Setting;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;

class OrderController extends Controller
{
    /**
     * Get all orders
     */
    public function index(Request $request)
    {
        $query = Order::with(['user', 'table', 'orderItems.product']);

        if ($request->has('status'))     $query->where('status', $request->status);
        if ($request->has('from_date'))  $query->whereDate('created_at', '>=', $request->from_date);
        if ($request->has('to_date'))    $query->whereDate('created_at', '<=', $request->to_date);
        if ($request->has('order_type')) $query->where('order_type', $request->order_type);

        return response()->json([
            'success' => true,
            'data'    => $query->orderBy('created_at', 'desc')->get()
        ]);
    }

    /**
     * Create order
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'table_id'           => 'nullable|exists:tables,id',
            'order_type'         => 'required|in:dine-in,takeaway',
            'customer_name'      => 'required|string|max:255',
            'items'              => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity'   => 'required|integer|min:1',
            'items.*.unit_price' => 'required|numeric|min:0',
        ]);

        $subtotal = collect($validated['items'])->sum(fn($i) => $i['quantity'] * $i['unit_price']);

        // ✅ Settings eke thiyena Tax Rate + Service Charge ekathu karala
        // dine-in orders walata witharak apply karanawa (hardcoded 5% wenuwata).
        $settings       = Setting::current();
        $chargeRate     = $validated['order_type'] === 'dine-in'
                            ? ((float) $settings->tax_rate + (float) $settings->service_charge)
                            : 0;
        $service_charge = round($subtotal * ($chargeRate / 100), 2);
        $total          = $subtotal + $service_charge;

        $order = Order::create([
            'order_number'   => 'ORD-' . strtoupper(Str::random(8)),
            'user_id'        => $request->user()->id,
            'table_id'       => $validated['table_id'] ?? null,
            'order_type'     => $validated['order_type'],
            'customer_name'  => $validated['customer_name'],
            'subtotal'       => $subtotal,
            'service_charge' => $service_charge,
            'total'          => $total,
            'status'         => 'pending',
        ]);

        foreach ($validated['items'] as $item) {
            OrderItem::create([
                'order_id'   => $order->id,
                'product_id' => $item['product_id'],
                'quantity'   => $item['quantity'],
                'unit_price' => $item['unit_price'],
                'subtotal'   => $item['quantity'] * $item['unit_price'],
            ]);
        }

        if ($validated['order_type'] === 'dine-in' && $validated['table_id']) {
            \App\Models\Table::find($validated['table_id'])->update(['status' => 'occupied']);
        }

        $order->load(['user', 'table', 'orderItems.product']);

        return response()->json([
            'success' => true,
            'message' => 'Order created successfully',
            'data'    => $order,
        ], 201);
    }

    /**
     * Get single order
     */
    public function show(Order $order)
    {
        $order->load(['user', 'table', 'orderItems.product']);
        return response()->json(['success' => true, 'data' => $order]);
    }

    /**
     * Update order — handles BOTH status-only AND full item update
     */
    public function update(Request $request, Order $order)
    {
        // ── Full update (items + totals + status) ──────────────
        if ($request->has('items')) {

            $validated = $request->validate([
                'status'             => 'sometimes|in:pending,ready,completed,cancelled',
                'items'              => 'required|array|min:1',
                'items.*.product_id' => 'required|exists:products,id',
                'items.*.quantity'   => 'required|integer|min:1',
                'items.*.unit_price' => 'required|numeric|min:0',
            ]);

            // Recalculate totals — Settings eke Tax Rate + Service Charge eken
            $settings       = Setting::current();
            $subtotal       = collect($validated['items'])->sum(fn($i) => $i['quantity'] * $i['unit_price']);
            $chargeRate     = $order->order_type === 'dine-in'
                                ? ((float) $settings->tax_rate + (float) $settings->service_charge)
                                : 0;
            $service_charge = round($subtotal * ($chargeRate / 100), 2);
            $total          = $subtotal + $service_charge;

            // Update order totals (+ optional status)
            $order->update(array_filter([
                'subtotal'       => $subtotal,
                'service_charge' => $service_charge,
                'total'          => $total,
                'status'         => $validated['status'] ?? $order->status,
            ]));

            // Replace order items — delete old, insert new
            $order->orderItems()->delete();

            foreach ($validated['items'] as $item) {
                OrderItem::create([
                    'order_id'   => $order->id,
                    'product_id' => $item['product_id'],
                    'quantity'   => $item['quantity'],
                    'unit_price' => $item['unit_price'],
                    'subtotal'   => $item['quantity'] * $item['unit_price'],
                ]);
            }

        // ── Status-only update ──────────────────────────────────
        } else {

            $validated = $request->validate([
                'status' => 'required|in:pending,ready,completed,cancelled',
            ]);

            $order->update($validated);
        }

        // If completed (paid) + has table → make table available
        $finalStatus = $order->fresh()->status;
        if ($finalStatus === 'completed' && $order->table_id) {
            \App\Models\Table::find($order->table_id)->update(['status' => 'available']);
        }

        $order->load(['user', 'table', 'orderItems.product']);

        return response()->json([
            'success' => true,
            'message' => 'Order updated successfully',
            'data'    => $order,
        ]);
    }

    /**
     * Delete order
     */
    public function destroy(Order $order)
    {
        $order->orderItems()->delete();
        $order->delete();

        return response()->json([
            'success' => true,
            'message' => 'Order deleted successfully',
        ]);
    }

    /**
     * Get order items
     */
    public function items(Order $order)
    {
        return response()->json([
            'success' => true,
            'data'    => $order->orderItems()->with('product')->get(),
        ]);
    }

    /**
     * Daily report
     */
    public function dailyReport(Request $request)
    {
        $date   = $request->get('date', now()->toDateString());
        $orders = Order::whereDate('created_at', $date)->get();

        $popularItem = OrderItem::whereHas('order', fn($q) => $q->whereDate('created_at', $date))
            ->select('product_id', DB::raw('SUM(quantity) as total_qty'))
            ->groupBy('product_id')
            ->orderByDesc('total_qty')
            ->with('product')
            ->first();

        return response()->json([
            'success' => true,
            'data'    => [
                'date'                => $date,
                'total_revenue'       => $orders->sum('total'),
                'total_orders'        => $orders->count(),
                'completed_orders'    => $orders->where('status', 'completed')->count(),
                'ready_orders'        => $orders->where('status', 'ready')->count(),
                'pending_orders'      => $orders->where('status', 'pending')->count(),
                'cancelled_orders'    => $orders->where('status', 'cancelled')->count(),
                'average_order_value' => $orders->count() > 0 ? $orders->sum('total') / $orders->count() : 0,
                'popular_item'        => $popularItem?->product?->name ?? 'N/A',
            ],
        ]);
    }

    /**
     * Monthly report
     */
    public function monthlyReport(Request $request)
    {
        $month  = $request->get('month', now()->format('Y-m'));
        $orders = Order::whereYear('created_at', substr($month, 0, 4))
                       ->whereMonth('created_at', substr($month, 5, 2))
                       ->get();

        return response()->json([
            'success' => true,
            'data'    => [
                'month'               => $month,
                'total_revenue'       => $orders->sum('total'),
                'total_orders'        => $orders->count(),
                'completed_orders'    => $orders->where('status', 'completed')->count(),
                'average_order_value' => $orders->count() > 0 ? $orders->sum('total') / $orders->count() : 0,
            ],
        ]);
    }
}
