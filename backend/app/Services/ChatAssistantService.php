<?php
namespace App\Services;

use App\Models\{ChatConversation,ChatbotKnowledge,WhatsAppFlowSetting};
use Illuminate\Support\Facades\Http;
use RuntimeException;

class ChatAssistantService
{
    public function reply(ChatConversation $conversation, string $handoverLabel): ?string
    {
        $flow=WhatsAppFlowSetting::find(1);
        if ($conversation->status === 'agent') return null;
        if ($conversation->status !== 'open' || !($flow?->ai_enabled ?? true)) {
            $ack=$flow?->team_message ?: 'Thank you. Our team will follow up on your enquiry.';
            $conversation->messages()->create(['role'=>'system','content'=>$ack]);
            return $ack;
        }
        $kinds=$flow?->knowledge_kinds ?? ['faq','guide','settings'];
        $knowledge=ChatbotKnowledge::where('active',true)->whereIn('kind',$kinds)->get(['kind','title','content']);
        $settings=$knowledge->where('kind','settings')->pluck('content')->implode("\n");
        $facts=$knowledge->where('kind','!=','settings')->map(fn($k)=>"### {$k->title}\n{$k->content}")->implode("\n\n");
        $instructions="You are FundingMate AI, the website assistant for FundingCompany (UK business funding).\nFundingCompany is NOT a lender and does not give regulated financial advice. Never promise approval, rates or outcomes, never call anything an approved offer, never invent lenders, figures or statistics. Use UK English, short paragraphs and markdown links to site pages.\nUseful pages: /business-loan-calculator, /invoice-finance-calculator, /asset-finance-calculator, /eligibility-guide, /funding-advisor, /lenders, /blog, /contact.\nOwner instructions:\n{$settings}\nApproved knowledge (prefer this over general knowledge):\n".($facts ?: '(none)')."\nAnswer from approved knowledge first. When the visitor seems interested or asks to speak to a person, tell them to use \"{$handoverLabel}\" or send an enquiry via /contact.";
        $key=config('services.lovable.api_key');
        if (!$key) throw new RuntimeException('AI is not configured');
        $history=$conversation->messages()->whereIn('role',['user','assistant','agent'])->orderBy('created_at')->limit(40)->get(['role','content'])->map(fn($m)=>['role'=>$m->role==='user'?'user':'assistant','content'=>$m->content])->all();
        $response=Http::timeout(50)->withHeaders(['Lovable-API-Key'=>$key,'Authorization'=>'Bearer '.$key,'X-Lovable-AIG-SDK'=>'tanstack-ai'])->post('https://ai.gateway.lovable.dev/v1/responses',[
            'model'=>config('services.lovable.model','openai/gpt-6-astra'),
            'input'=>array_merge([['role'=>'system','content'=>$instructions]],$history),
            'max_output_tokens'=>1200,
        ]);
        if($response->status()===429) throw new RuntimeException('Lots of people are using FundingMate right now — please try again shortly.',429);
        if($response->status()===402) throw new RuntimeException('FundingMate is temporarily unavailable. Please contact us instead.',402);
        $response->throw();
        $text=trim((string)($response->json('output_text') ?? collect($response->json('output', []))->flatMap(fn($item)=>$item['content'] ?? [])->first(fn($part)=>isset($part['text']))['text'] ?? ''));
        if($text==='') throw new RuntimeException('FundingMate is unavailable right now.');
        $conversation->messages()->create(['role'=>'assistant','content'=>$text]);
        return $text;
    }
}
