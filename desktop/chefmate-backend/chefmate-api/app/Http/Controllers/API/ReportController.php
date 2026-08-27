<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class ReportController extends Controller
{
    // ============================================================
    //  MAIN REPORT — summary + charts + tables in ONE request
    //  GET /api/reports/summary?from_date=&to_date=
    // ============================================================
    public function summary(Request $request)
    {
        $request->validate([
            'from_date' => 'required|date',
            'to_date'   => 'required|date|after_or_equal:from_date',
        ]);

        $from = Carbon::parse($request->from_date)->startOfDay();
        $to   = Carbon::parse($request->to_date)->endOfDay();

        // ── Base query ────────────────────────────────────────────
        $orders = Order::whereBetween('created_at', [$from, $to])->get();

        $completedOrders = $orders->where('status', 'completed');
        $totalRevenue    = $completedOrders->sum('total');
        $totalOrders     = $orders->count();
        $avgOrderValue   = $totalOrders > 0 ? $totalRevenue / max($completedOrders->count(), 1) : 0;

        // Total items sold
        $totalItems = OrderItem::whereHas('order', function ($q) use ($from, $to) {
            $q->whereBetween('created_at', [$from, $to])
              ->where('status', 'completed');
        })->sum('quantity');

        // ── Revenue trend (daily within range) ───────────────────
        $revenueTrend = Order::where('status', 'completed')
            ->whereBetween('created_at', [$from, $to])
            ->select(
                DB::raw('DATE(created_at) as date'),
                DB::raw('SUM(total) as revenue'),
                DB::raw('COUNT(*) as order_count')
            )
            ->groupBy('date')
            ->orderBy('date')
            ->get();

        // ── Order type split (dine-in vs takeaway) ────────────────
        $orderTypes = Order::whereBetween('created_at', [$from, $to])
            ->select('order_type', DB::raw('COUNT(*) as count'))
            ->groupBy('order_type')
            ->get()
            ->pluck('count', 'order_type');

        $dineIn   = $orderTypes['dine-in']  ?? 0;
        $takeaway = $orderTypes['takeaway'] ?? 0;

        // ── Top 5 products ────────────────────────────────────────
        $topProducts = OrderItem::whereHas('order', function ($q) use ($from, $to) {
                $q->whereBetween('created_at', [$from, $to])
                  ->where('status', 'completed');
            })
            ->select(
                'product_id',
                DB::raw('SUM(quantity) as total_sold'),
                DB::raw('SUM(subtotal) as total_revenue')
            )
            ->groupBy('product_id')
            ->orderByDesc('total_sold')
            ->limit(5)
            ->with('product:id,name')
            ->get()
            ->map(function ($item, $index) {
                return [
                    'rank'          => $index + 1,
                    'name'          => $item->product->name ?? 'Unknown',
                    'sales'         => (int) $item->total_sold,
                    'revenue'       => (float) $item->total_revenue,
                ];
            });

        // ── Sales by category ─────────────────────────────────────
        $categoryRevenue = OrderItem::whereHas('order', function ($q) use ($from, $to) {
                $q->whereBetween('created_at', [$from, $to])
                  ->where('status', 'completed');
            })
            ->join('products', 'order_items.product_id', '=', 'products.id')
            ->join('categories', 'products.category_id', '=', 'categories.id')
            ->select(
                'categories.name as category',
                DB::raw('SUM(order_items.quantity) as items_sold'),
                DB::raw('SUM(order_items.subtotal) as revenue')
            )
            ->groupBy('categories.name')
            ->orderByDesc('revenue')
            ->get();

        $grandCatRevenue = $categoryRevenue->sum('revenue') ?: 1;
        $salesByCategory = $categoryRevenue->map(function ($row) use ($grandCatRevenue) {
            return [
                'name'       => $row->category,
                'items'      => (int) $row->items_sold,
                'revenue'    => (float) $row->revenue,
                'percentage' => round(($row->revenue / $grandCatRevenue) * 100, 1),
            ];
        });

        // ── Sales by time of day ──────────────────────────────────
        $timeSlots = [
            'Breakfast (7AM-11AM)'  => [7,  11],
            'Lunch (11AM-3PM)'      => [11, 15],
            'Afternoon (3PM-6PM)'   => [15, 18],
            'Dinner (6PM-11PM)'     => [18, 23],
        ];

        $salesByTime = [];
        foreach ($timeSlots as $label => [$startH, $endH]) {
            $slotOrders = Order::where('status', 'completed')
                ->whereBetween('created_at', [$from, $to])
                ->whereRaw('HOUR(created_at) >= ?', [$startH])
                ->whereRaw('HOUR(created_at) < ?',  [$endH])
                ->get();

            $slotCount   = $slotOrders->count();
            $slotRevenue = $slotOrders->sum('total');
            $salesByTime[] = [
                'period'  => $label,
                'orders'  => $slotCount,
                'revenue' => (float) $slotRevenue,
                'avg'     => $slotCount > 0 ? round($slotRevenue / $slotCount, 2) : 0,
            ];
        }

        // ── Performance metrics ───────────────────────────────────
        // Peak hour
        $peakHourRow = Order::where('status', 'completed')
            ->whereBetween('created_at', [$from, $to])
            ->select(DB::raw('HOUR(created_at) as hr'), DB::raw('COUNT(*) as cnt'))
            ->groupBy('hr')
            ->orderByDesc('cnt')
            ->first();

        $peakHour = $peakHourRow
            ? sprintf('%02d:00 - %02d:00', $peakHourRow->hr, $peakHourRow->hr + 1)
            : 'N/A';

        // Most popular day
        $popularDayRow = Order::where('status', 'completed')
            ->whereBetween('created_at', [$from, $to])
            ->select(DB::raw('DAYNAME(created_at) as day_name'), DB::raw('COUNT(*) as cnt'))
            ->groupBy('day_name')
            ->orderByDesc('cnt')
            ->first();

        $popularDay = $popularDayRow?->day_name ?? 'N/A';

        // Avg items per order
        $avgItems = $completedOrders->count() > 0
            ? round($totalItems / $completedOrders->count(), 1)
            : 0;

        // Status breakdown
        $statusBreakdown = [
            'completed' => $orders->where('status', 'completed')->count(),
            'pending'   => $orders->where('status', 'pending')->count(),
            'ready'     => $orders->where('status', 'ready')->count(),
            'cancelled' => $orders->where('status', 'cancelled')->count(),
        ];

        return response()->json([
            'success' => true,
            'data'    => [
                // Summary cards
                'summary' => [
                    'total_revenue'         => round($totalRevenue, 2),
                    'total_orders'          => $totalOrders,
                    'avg_order_value'       => round($avgOrderValue, 2),
                    'total_items_sold'      => (int) $totalItems,
                    'total_service_charges' => round($completedOrders->sum('service_charge'), 2),
                    'subtotal_sum'          => round($completedOrders->sum('subtotal'), 2),
                    'dine_in_orders'        => $dineIn,
                    'takeaway_orders'       => $takeaway,
                    'status_breakdown'      => $statusBreakdown,
                ],

                // Chart data
                'revenue_trend' => [
                    'labels' => $revenueTrend->pluck('date')->map(fn($d) => Carbon::parse($d)->format('D d/M')),
                    'data'   => $revenueTrend->pluck('revenue')->map(fn($v) => round($v, 2)),
                    'orders' => $revenueTrend->pluck('order_count'),
                ],
                'order_types' => [
                    'labels' => ['Dine-In', 'Takeaway'],
                    'data'   => [$dineIn, $takeaway],
                ],

                // Table data
                'top_products'    => $topProducts,
                'sales_by_category' => $salesByCategory,
                'sales_by_time'   => $salesByTime,

                // Performance metrics
                'metrics' => [
                    'peak_hour'    => $peakHour,
                    'popular_day'  => $popularDay,
                    'avg_items'    => $avgItems,
                ],
            ],
        ]);
    }

    // ============================================================
    //  ALL ORDERS — detailed list for Excel "All Orders" sheet
    //  GET /api/reports/all-orders?from_date=&to_date=
    // ============================================================
    public function allOrders(Request $request)
    {
        $request->validate([
            'from_date' => 'required|date',
            'to_date'   => 'required|date|after_or_equal:from_date',
        ]);

        $from = Carbon::parse($request->from_date)->startOfDay();
        $to   = Carbon::parse($request->to_date)->endOfDay();

        $orders = Order::whereBetween('created_at', [$from, $to])
            ->with(['orderItems.product:id,name'])
            ->orderBy('created_at', 'desc')
            ->get();

        $data = $orders->map(function ($order) {
            $items = $order->orderItems->map(function ($item) {
                return [
                    'name'     => $item->product->name ?? 'Unknown',
                    'quantity' => (int) $item->quantity,
                    'price'    => (float) $item->price,
                    'subtotal' => (float) $item->subtotal,
                ];
            });

            return [
                'order_id'       => $order->id,
                'order_date'     => $order->created_at->format('Y-m-d H:i:s'),
                'order_type'     => $order->order_type ?? 'N/A',
                'status'         => $order->status,
                'items'          => $items,
                'subtotal'       => (float) ($order->subtotal ?? 0),
                'service_charge' => (float) ($order->service_charge ?? 0),
                'total'          => (float) ($order->total ?? 0),
            ];
        });

        return response()->json([
            'success' => true,
            'data'    => $data,
        ]);
    }

    // ============================================================
    //  DAILY REPORT
    //  GET /api/reports/daily?date=YYYY-MM-DD
    // ============================================================
    public function daily(Request $request)
    {
        $date = $request->get('date', now()->toDateString());
        $from = Carbon::parse($date)->startOfDay();
        $to   = Carbon::parse($date)->endOfDay();

        $orders = Order::whereBetween('created_at', [$from, $to])->get();

        $popularItem = OrderItem::whereHas('order', fn($q) => $q->whereBetween('created_at', [$from, $to]))
            ->select('product_id', DB::raw('SUM(quantity) as total_qty'))
            ->groupBy('product_id')
            ->orderByDesc('total_qty')
            ->with('product:id,name')
            ->first();

        return response()->json([
            'success' => true,
            'data'    => [
                'date'                => $date,
                'total_revenue'       => round($orders->where('status', 'completed')->sum('total'), 2),
                'total_orders'        => $orders->count(),
                'completed_orders'    => $orders->where('status', 'completed')->count(),
                'ready_orders'        => $orders->where('status', 'ready')->count(),
                'pending_orders'      => $orders->where('status', 'pending')->count(),
                'cancelled_orders'    => $orders->where('status', 'cancelled')->count(),
                'average_order_value' => $orders->count() > 0
                    ? round($orders->where('status', 'completed')->sum('total') / max($orders->where('status', 'completed')->count(), 1), 2)
                    : 0,
                'popular_item'        => $popularItem?->product?->name ?? 'N/A',
            ],
        ]);
    }

    // ============================================================
    //  MONTHLY REPORT
    //  GET /api/reports/monthly?month=YYYY-MM
    // ============================================================
    public function monthly(Request $request)
    {
        $month  = $request->get('month', now()->format('Y-m'));
        $year   = substr($month, 0, 4);
        $mon    = substr($month, 5, 2);

        $orders = Order::whereYear('created_at', $year)
                       ->whereMonth('created_at', $mon)
                       ->get();

        $completed = $orders->where('status', 'completed');

        // Daily breakdown within the month
        $dailyBreakdown = Order::where('status', 'completed')
            ->whereYear('created_at', $year)
            ->whereMonth('created_at', $mon)
            ->select(DB::raw('DAY(created_at) as day'), DB::raw('SUM(total) as revenue'), DB::raw('COUNT(*) as orders'))
            ->groupBy('day')
            ->orderBy('day')
            ->get();

        return response()->json([
            'success' => true,
            'data'    => [
                'month'               => $month,
                'total_revenue'       => round($completed->sum('total'), 2),
                'total_orders'        => $orders->count(),
                'completed_orders'    => $completed->count(),
                'cancelled_orders'    => $orders->where('status', 'cancelled')->count(),
                'average_order_value' => $completed->count() > 0
                    ? round($completed->sum('total') / $completed->count(), 2)
                    : 0,
                'daily_breakdown'     => $dailyBreakdown,
            ],
        ]);
    }
}
