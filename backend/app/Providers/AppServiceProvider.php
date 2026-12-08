<?php

namespace App\Providers;

use App\Models\{ChatbotKnowledge,CmsPage,Enquiry,Lender,NavItem,PartnerApplication,SeoOverride,SiteSetting,WhatsAppFlowSetting};
use App\Policies\AdminResourcePolicy;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        foreach ([Enquiry::class,PartnerApplication::class,CmsPage::class,NavItem::class,SeoOverride::class,Lender::class,SiteSetting::class,ChatbotKnowledge::class,WhatsAppFlowSetting::class] as $model) Gate::policy($model,AdminResourcePolicy::class);
    }
}
