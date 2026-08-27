<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Setting extends Model
{
    protected $fillable = [
        'restaurant_name',
        'restaurant_address',
        'restaurant_phone',
        'tax_rate',
        'service_charge',
        'currency_symbol',
        'receipt_header',
        'receipt_footer',
        'print_logo',
        'notify_low_stock',
        'notify_new_orders',
        'notify_reservations',
    ];

    protected $casts = [
        'tax_rate'             => 'decimal:2',
        'service_charge'       => 'decimal:2',
        'print_logo'           => 'boolean',
        'notify_low_stock'     => 'boolean',
        'notify_new_orders'    => 'boolean',
        'notify_reservations'  => 'boolean',
    ];

    /**
     * ✅ App eke settings row eka thiyenne ekakma (id = 1).
     * Meka nathnam default values ekka අලුතින් හදනවා.
     */
    public static function current(): self
    {
        return self::firstOrCreate(['id' => 1]);
    }
}
