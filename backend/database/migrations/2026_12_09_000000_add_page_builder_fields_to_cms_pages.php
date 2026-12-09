<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('cms_pages', function (Blueprint $table) {
            // Optional per-page builder configuration. Keeping these as JSON lets
            // editors add any number of FAQs and extra content sections without
            // changing the table again, while older rows simply stay null and
            // render the standard CMS layout.
            $table->json('hero')->nullable()->after('hero_image_url');
            $table->json('cta')->nullable()->after('hero');
            $table->json('faqs')->nullable()->after('cta');
            $table->json('sections')->nullable()->after('faqs');
        });
    }

    public function down(): void
    {
        Schema::table('cms_pages', function (Blueprint $table) {
            $table->dropColumn(['hero', 'cta', 'faqs', 'sections']);
        });
    }
};
