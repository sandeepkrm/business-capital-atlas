<?php

namespace Database\Seeders;

use App\Models\ChatbotKnowledge;
use App\Models\CmsPage;
use App\Models\NavItem;
use App\Models\SiteSetting;
use App\Models\User;
use App\Models\UserRole;
use App\Models\WhatsAppFlowSetting;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        SiteSetting::firstOrCreate(['id'=>1], ['social'=>[
            'linkedin'=>'https://www.linkedin.com/company/fundingcompany','x'=>'https://x.com/fundingcompany',
            'facebook'=>'https://www.facebook.com/fundingcompany','instagram'=>'https://www.instagram.com/fundingcompany',
            'youtube'=>'https://www.youtube.com/@fundingcompany',
        ]]);
        WhatsAppFlowSetting::firstOrCreate(['id'=>1], ['ai_enabled'=>true,'knowledge_kinds'=>['faq','guide','settings'],'handover_message'=>'Continue on WhatsApp with our team','team_message'=>'Thank you. Our team will follow up on your enquiry.']);
        foreach ([
            ['settings','Bot behaviour','You are FundingMate AI. Be friendly, concise and use UK English. Point people to relevant pages and calculators and invite them to send an enquiry.'],
            ['faq','Is FundingCompany a lender?','No. FundingCompany is not a lender. We help businesses explore finance options and may introduce them to finance providers.'],
            ['faq','Does enquiring cost anything?','Enquiring is free and there is no obligation to proceed.'],
        ] as [$kind,$title,$content]) ChatbotKnowledge::firstOrCreate(['kind'=>$kind,'title'=>$title], ['content'=>$content,'active'=>true]);
        CmsPage::firstOrCreate(['kind'=>'post','slug'=>'welcome-to-the-fundingcompany-blog'], [
            'title'=>'Welcome to the FundingCompany blog','seo_title'=>'Welcome to the FundingCompany Blog | Business Finance Insights',
            'seo_description'=>'Practical, plain-English insights on UK business finance, cash flow and growth funding from FundingCompany.',
            'excerpt'=>'Practical, plain-English insights on business finance for UK owners.',
            'body'=>"## Why we started this blog\n\nUK business owners make funding decisions under pressure, often with little time to research. This blog shares practical guidance on loans, cash flow, asset finance and growth funding.\n\n## What you can expect\n\n- Plain-English explainers on finance products\n- Checklists to prepare for lender conversations\n- Updates on government-backed schemes\n\nInformation on this blog is general guidance, not financial advice.",
            'category'=>'News','author'=>'FundingCompany team','published'=>true,'published_at'=>now(),
        ]);
        $items = [
            ['Loans','Business loans','Business Loans','/business-loans'],['Loans','Business loans','Unsecured Business Loans','/unsecured-business-loans'],['Loans','Business loans','Secured Business Loans','/secured-business-loans'],['Loans','Business loans','Working Capital Finance','/working-capital-finance'],['Loans','Business loans','Short-Term Business Loans','/short-term-business-loans'],['Loans','Business loans','Bad Credit Business Loans','/bad-credit-business-loans'],['Loans','Business loans','Limited Company Business Loans','/limited-company-business-loans'],['Loans','Business loans','Business Loans for Women','/business-loans-for-women'],['Loans','Business loans','Business Loans for Sole Traders','/business-loans-for-sole-traders'],['Loans','Business loans','Small Business Loans','/small-business-loans'],['Loans','Business loans','Start-Up Business Loans','/start-up-loans'],
            ['Loans','Asset & property','Asset Finance','/asset-finance'],['Loans','Asset & property','Finance Leasing','/finance-leasing'],['Loans','Asset & property','Alternative Finance','/alternative-finance'],['Loans','Asset & property','Construction Finance','/construction-finance'],['Loans','Asset & property','Growth Guarantee Scheme','/growth-guarantee-scheme'],['Loans','Asset & property','Property Finance','/property-finance'],['Loans','Asset & property','Bridging Loans','/bridging-loans'],['Loans','Asset & property','Business Expansion Finance','/business-expansion-finance'],['Loans','Asset & property','SME Funding','/sme-funding'],
            ['Loans','Cash flow','Cash Flow Solutions','/cash-flow-solutions'],['Loans','Cash flow','Business Credit Cards','/business-credit-cards'],['Loans','Cash flow','Invoice Finance','/invoice-finance'],['Loans','Cash flow','Invoice Discounting','/invoice-discounting'],['Loans','Cash flow','Invoice Factoring','/invoice-factoring'],['Loans','Cash flow','Merchant Cash Advance','/merchant-cash-advance'],['Loans','Cash flow','Revolving Credit Facility','/revolving-credit-facility'],
            ['Calculators',null,'Business loan calculator','/business-loan-calculator'],['Calculators',null,'Invoice finance calculator','/invoice-finance-calculator'],['Calculators',null,'Asset finance calculator','/asset-finance-calculator'],['Resources',null,'Blog','/blog'],['Resources',null,'Funding guides','/guides'],['Resources',null,'AI Funding Advisor','/funding-advisor'],['Resources',null,'Eligibility guide','/eligibility-guide'],['Resources',null,'Finance glossary','/glossary'],['Resources',null,'FAQs','/faqs'],['Company',null,'About us','/about'],['Company',null,'How it works','/how-it-works'],['Company',null,'Become a partner','/partners'],['Company',null,'Contact','/contact'],['Company',null,'Legal & regulatory','/legal'],
        ];
        foreach ($items as $i=>$item) NavItem::firstOrCreate(['href'=>$item[3]], ['menu'=>$item[0],'section'=>$item[1],'label'=>$item[2],'sort_order'=>$i,'visible'=>true,'visible_in_footer'=>true]);

        $adminEmail = strtolower(trim((string) env('ADMIN_SEED_EMAIL', 'admin@digizenehq.com')));
        $adminPassword = env('ADMIN_SEED_PASSWORD');
        if (!is_string($adminPassword) || $adminPassword === '') {
            $this->command?->warn('Admin user not seeded. Set ADMIN_SEED_PASSWORD to enable it.');
            return;
        }

        $admin = User::firstOrCreate(
            ['email' => $adminEmail],
            ['name' => 'Admin', 'password' => $adminPassword],
        );
        UserRole::firstOrCreate(['user_id' => $admin->id, 'role' => 'admin']);
    }
}
