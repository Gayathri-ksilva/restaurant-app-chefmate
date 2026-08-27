<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('settings', function (Blueprint $table) {
            $table->id();

            // Restaurant Information
            $table->string('restaurant_name')->default('CHEFMATE POS');
            $table->text('restaurant_address')->nullable();
            $table->string('restaurant_phone')->nullable();

            // Tax & Pricing
            $table->decimal('tax_rate', 5, 2)->default(0);
            $table->decimal('service_charge', 5, 2)->default(0);
            $table->string('currency_symbol', 10)->default('Rs.');

            // Receipt Settings
            $table->string('receipt_header')->default('CHEFMATE POS');
            $table->text('receipt_footer')->nullable();
            $table->boolean('print_logo')->default(true);

            // Notifications
            $table->boolean('notify_low_stock')->default(true);
            $table->boolean('notify_new_orders')->default(true);
            $table->boolean('notify_reservations')->default(true);

            $table->timestamps();
        });

        // ✅ Single settings row eka insert karanawa (id = 1) — app eka
        // hamadama meම row eka use karanawa (multi-tenant nemme nisa).
        DB::table('settings')->insert([
            'restaurant_name'    => 'Lemonjo Restaurant',
            'restaurant_address' => '123 Main Street, Colombo',
            'restaurant_phone'   => '0112345678',
            'tax_rate'           => 5,
            'service_charge'     => 10,
            'currency_symbol'    => 'Rs.',
            'receipt_header'     => 'CHEFMATE POS',
            'receipt_footer'     => 'Thank you for your visit!',
            'print_logo'         => true,
            'notify_low_stock'       => true,
            'notify_new_orders'      => true,
            'notify_reservations'    => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('settings');
    }
};
