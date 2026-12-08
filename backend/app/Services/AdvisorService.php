<?php
namespace App\Services;

use Illuminate\Support\Facades\Http;
use RuntimeException;

class AdvisorService
{
    private array $catalogue = [
        'business-loans'=>'Business Loans','small-business-loans'=>'Small Business Loans','sme-funding'=>'SME Funding',
        'working-capital-finance'=>'Working Capital Finance','business-expansion-finance'=>'Business Expansion Finance',
        'invoice-finance'=>'Invoice Finance','asset-finance'=>'Asset Finance','property-finance'=>'Property Finance',
    ];
    public function recommend(array $input): array
    {
        $key=config('services.lovable.api_key'); if(!$key) throw new RuntimeException('AI is not configured.');
        $catalogue=collect($this->catalogue)->map(fn($name,$slug)=>"- {$slug}: {$name}")->implode("\n");
        $instructions="You are the FundingCompany funding guide for UK business owners. FundingCompany is not a lender and does not give regulated financial advice.\nGiven the user's description, amount and situation return a JSON object with these fields: summary (2-3 plain-English sentences); recommendations (2-4 objects with slug and one-sentence reason, chosen ONLY from the catalogue); lender_factors (4-6 objects with factor and tailored explanation); questions_to_ask (5-7 practical questions about total cost, fees, early repayment, guarantees, security or timescales). Never promise approval, rates or outcomes. Never invent lender names, rates or figures. Keep wording clear, fair and not misleading.\nCatalogue:\n{$catalogue}";
        $response=Http::timeout(55)->withHeaders(['Lovable-API-Key'=>$key,'Authorization'=>'Bearer '.$key,'X-Lovable-AIG-SDK'=>'tanstack-ai'])->post('https://ai.gateway.lovable.dev/v1/responses',[
            'model'=>config('services.lovable.model','openai/gpt-6-astra'),
            'input'=>[['role'=>'system','content'=>$instructions],['role'=>'user','content'=>"Funding needs: {$input['needs']}\nDesired amount: ".($input['amount']?:'not stated')."\nBusiness situation: ".($input['situation']?:'not stated')]],
            'text'=>['format'=>['type'=>'json_object']], 'max_output_tokens'=>1800,
        ]);
        if($response->status()===429) throw new RuntimeException('Lots of people are using the advisor right now — please try again shortly.',429);
        if($response->status()===402) throw new RuntimeException('The AI advisor is temporarily unavailable. Please contact us instead.',402);
        $response->throw();
        $text=$response->json('output_text') ?? collect($response->json('output', []))->flatMap(fn($item)=>$item['content'] ?? [])->first(fn($part)=>isset($part['text']))['text'] ?? '';
        $result=json_decode((string)$text,true,512,JSON_THROW_ON_ERROR);
        $recommendations=array_values(array_filter($result['recommendations']??[],fn($r)=>isset($this->catalogue[$r['slug']??''])));
        return ['summary'=>(string)($result['summary']??''),'recommendations'=>array_slice($recommendations,0,4),'lender_factors'=>array_slice($result['lender_factors']??[],0,6),'questions_to_ask'=>array_slice($result['questions_to_ask']??[],0,7)];
    }
}
