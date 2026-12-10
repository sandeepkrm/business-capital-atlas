<?php

namespace Tests\Feature;

use App\Models\{ChatConversation,CmsPage,Enquiry,Lender,NavItem,User,UserRole,WhatsAppFlowSetting};
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Http\UploadedFile;
use Tests\TestCase;

class ApiMigrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_ssr_apis_only_return_published_content_and_visible_lenders(): void
    {
        CmsPage::create(['kind'=>'page','slug'=>'published','title'=>'Published','body'=>'Content','published'=>true]);
        CmsPage::create(['kind'=>'page','slug'=>'draft','title'=>'Draft','body'=>'Hidden','published'=>false]);
        Lender::create(['name'=>'Visible lender','products'=>['business-loans'],'visible'=>true]);
        Lender::create(['name'=>'Hidden lender','products'=>['business-loans'],'visible'=>false]);

        $this->getJson('/api/v1/pages/page/published')->assertOk()->assertJsonPath('data.slug','published');
        $this->getJson('/api/v1/pages/page/draft')->assertJsonPath('data',null);
        $this->getJson('/api/v1/lenders?product=business-loans')->assertOk()->assertJsonCount(1,'data')->assertJsonPath('data.0.name','Visible lender');
    }

    public function test_page_builder_json_is_returned_publicly_and_saved_from_admin(): void
    {
        $page = CmsPage::create([
            'kind' => 'page', 'slug' => 'builder', 'title' => 'Builder page', 'body' => 'Body copy',
            'published' => true,
            'hero' => ['primary_label' => 'Start now', 'primary_url' => '/contact', 'highlights' => ['No obligation']],
            'cta' => ['heading' => 'Ready to talk?', 'button_label' => 'Enquire', 'button_url' => '/contact'],
            'faqs' => [['question' => 'Is it free?', 'answer' => 'Yes, enquiring is free.']],
            'sections' => [['heading' => 'More detail', 'content' => 'Section copy', 'background_color' => '#FFFFFF', 'image_position' => 'left']],
        ]);

        $this->getJson('/api/v1/pages/page/builder')
            ->assertOk()
            ->assertJsonPath('data.hero.primary_label', 'Start now')
            ->assertJsonPath('data.faqs.0.question', 'Is it free?')
            ->assertJsonPath('data.sections.0.image_position', 'left');

        $admin = User::create(['name' => 'Page Admin', 'email' => 'pages@example.com', 'password' => 'a-secure-password']);
        UserRole::create(['user_id' => $admin->id, 'role' => 'admin']);

        $this->actingAs($admin)->putJson('/api/v1/admin/pages/'.$page->id, [
            'kind' => 'page', 'slug' => 'builder', 'title' => 'Builder page', 'body' => 'Body copy',
            'hero' => ['primary_label' => 'Apply', 'primary_url' => '/contact', 'highlights' => ['Free to enquire']],
            'cta' => ['heading' => 'Ready now?', 'button_label' => 'Talk to us', 'button_url' => '/contact'],
            'faqs' => [['question' => 'Can I apply?', 'answer' => 'Yes, online.']],
            'sections' => [['heading' => 'Updated section', 'content' => 'Updated copy', 'background_color' => '#101D35', 'image_position' => 'right']],
        ])->assertOk()
            ->assertJsonPath('data.hero.primary_label', 'Apply')
            ->assertJsonPath('data.cta.heading', 'Ready now?')
            ->assertJsonPath('data.sections.0.background_color', '#101D35');

        $fresh = $page->fresh();
        $this->assertSame('Can I apply?', $fresh->faqs[0]['question']);
        $this->assertSame('Updated section', $fresh->sections[0]['heading']);
    }

    public function test_navigation_footer_visibility_is_public_and_saved_from_admin(): void
    {
        NavItem::create(['menu' => 'Loans', 'section' => 'Business loans', 'label' => 'Business loans', 'href' => '/business-loans', 'sort_order' => 1, 'visible' => true, 'visible_in_footer' => true]);
        NavItem::create(['menu' => 'Resources', 'section' => null, 'label' => 'Blog', 'href' => '/blog', 'sort_order' => 2, 'visible' => true, 'visible_in_footer' => false]);
        NavItem::create(['menu' => 'Company', 'section' => null, 'label' => 'Hidden page', 'href' => '/hidden', 'sort_order' => 3, 'visible' => false, 'visible_in_footer' => true]);

        $this->getJson('/api/v1/site')
            ->assertOk()
            ->assertJsonCount(3, 'nav')
            ->assertJsonPath('nav.0.visible', true)
            ->assertJsonPath('nav.0.visible_in_footer', true)
            ->assertJsonPath('nav.1.visible', true)
            ->assertJsonPath('nav.1.visible_in_footer', false)
            ->assertJsonPath('nav.2.visible', false)
            ->assertJsonPath('nav.2.visible_in_footer', true);

        $admin = User::create(['name' => 'Nav Admin', 'email' => 'nav@example.com', 'password' => 'a-secure-password']);
        UserRole::create(['user_id' => $admin->id, 'role' => 'admin']);
        $id = NavItem::where('href', '/blog')->firstOrFail()->id;

        $this->actingAs($admin)->putJson('/api/v1/admin/navigation/'.$id, [
            'menu' => 'Resources',
            'section' => null,
            'label' => 'Blog',
            'href' => '/blog',
            'sort_order' => 2,
            'visible' => true,
            'visible_in_footer' => true,
        ])->assertOk()->assertJsonPath('data.visible_in_footer', 1);

        $this->assertTrue((bool) NavItem::where('href', '/blog')->firstOrFail()->visible_in_footer);
    }

    public function test_public_form_creates_record_only_after_validation(): void
    {
        $this->postJson('/api/v1/enquiries',['full_name'=>'A Business Owner','email'=>'owner@example.com','consent'=>true])
            ->assertCreated()->assertJsonStructure(['reference']);
        $this->assertDatabaseCount('enquiries',1);
        $this->postJson('/api/v1/enquiries',['full_name'=>'A','email'=>'bad','consent'=>false])->assertUnprocessable();
        $this->assertDatabaseCount('enquiries',1);
    }

    public function test_admin_endpoints_reject_users_without_the_admin_role(): void
    {
        $user=User::create(['name'=>'Staff','email'=>'staff@example.com','password'=>'a-secure-password']);
        $this->getJson('/api/v1/admin/enquiries')->assertUnauthorized();
        $this->actingAs($user)->getJson('/api/v1/admin/enquiries')->assertForbidden();
        UserRole::create(['user_id'=>$user->id,'role'=>'editor']);
        Enquiry::create(['full_name'=>'Visitor','email'=>'visitor@example.com','consent'=>true]);
        $this->actingAs($user)->getJson('/api/v1/admin/enquiries')->assertForbidden();
        UserRole::create(['user_id'=>$user->id,'role'=>'admin']);
        $this->actingAs($user)->getJson('/api/v1/admin/enquiries')->assertOk()->assertJsonCount(1,'data');
        $id=Enquiry::firstOrFail()->id;
        $this->deleteJson('/api/v1/admin/enquiries/'.$id)->assertOk();
        $this->assertDatabaseCount('enquiries',0);
    }

    public function test_admin_media_upload_list_and_delete_routes_are_reachable(): void
    {
        Storage::fake('local');
        $admin = User::create(['name' => 'Admin', 'email' => 'media-admin@example.com', 'password' => 'a-secure-password']);
        UserRole::create(['user_id' => $admin->id, 'role' => 'admin']);
        $this->actingAs($admin);

        $upload = $this->post('/api/v1/admin/media', ['file' => UploadedFile::fake()->image('hero.png')]);
        $upload->assertCreated()->assertJsonStructure(['path', 'url']);

        $name = basename($upload->json('path'));
        $this->getJson('/api/v1/admin/media')->assertOk()->assertJsonCount(1, 'data');
        $this->deleteJson('/api/v1/admin/media/'.$name)->assertOk()->assertJson(['ok' => true]);
        $this->getJson('/api/v1/admin/media')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_visitor_chat_is_token_scoped_and_paused_ai_saves_the_staff_acknowledgement(): void
    {
        WhatsAppFlowSetting::create(['id'=>1,'ai_enabled'=>false,'knowledge_kinds'=>['faq'],'handover_message'=>'Continue on WhatsApp','team_message'=>'Our team will follow up.']);
        $token=str_repeat('v',40);
        $response=$this->postJson('/api/v1/chat',['token'=>$token,'message'=>'I need help with finance','page'=>'/contact']);
        $response->assertCreated()->assertJsonPath('assistantMessage','Our team will follow up.');
        $id=$response->json('conversationId');
        $this->getJson('/api/v1/chat?id='.$id.'&token='.$token)->assertOk()->assertJsonPath('messages.1.content','Our team will follow up.');
        $this->getJson('/api/v1/chat?id='.$id.'&token='.str_repeat('x',40))->assertNotFound();
    }

    public function test_registration_does_not_grant_staff_roles(): void
    {
        $this->withHeaders(['Origin'=>'http://localhost:3000'])->postJson('/api/v1/auth/register',['email'=>'new@example.com','password'=>'a-secure-password'])
            ->assertCreated()->assertJsonPath('user.roles',[]);
        $this->getJson('/api/v1/auth/me')->assertOk()->assertJsonPath('user.email','new@example.com');
        $this->assertDatabaseCount('user_roles',0);
    }

    public function test_staff_can_log_in_and_keep_their_sanctum_session(): void
    {
        $user = User::create(['name' => 'Staff User', 'email' => 'staff@example.com', 'password' => 'a-secure-password']);
        UserRole::create(['user_id' => $user->id, 'role' => 'admin']);

        $this->withHeaders(['Origin' => 'http://localhost:3000'])
            ->postJson('/api/v1/auth/login', ['email' => 'staff@example.com', 'password' => 'a-secure-password'])
            ->assertOk()
            ->assertJsonPath('user.email', 'staff@example.com')
            ->assertJsonPath('user.roles.0.role', 'admin');

        $this->getJson('/api/v1/auth/me')->assertOk()->assertJsonPath('user.email', 'staff@example.com');
        $this->getJson('/api/v1/admin/enquiries')->assertOk();
    }

    public function test_legacy_argon_password_is_verified_and_upgraded_after_login(): void
    {
        config(['hashing.bcrypt.verify' => false]);
        app('hash')->forgetDrivers();
        $userId = (string) \Illuminate\Support\Str::uuid();
        DB::table('users')->insert([
            'id' => $userId,
            'name' => 'Legacy Admin',
            'email' => 'legacy-admin@example.com',
            'password' => password_hash('legacy-password', PASSWORD_ARGON2ID),
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        UserRole::create(['user_id' => $userId, 'role' => 'admin']);

        $this->withHeaders(['Origin' => 'http://localhost:8080'])
            ->postJson('/api/v1/auth/login', ['email' => 'legacy-admin@example.com', 'password' => 'legacy-password'])
            ->assertOk()
            ->assertJsonPath('user.roles.0.role', 'admin');

        $upgradedHash = DB::table('users')->where('id', $userId)->value('password');
        $this->assertStringStartsWith('$2y$', $upgradedHash);
        $this->assertTrue(Hash::check('legacy-password', $upgradedHash));
    }

    public function test_staff_role_must_be_granted_manually_from_the_console(): void
    {
        $user = User::create(['name' => 'Staff User', 'email' => 'staff@example.com', 'password' => 'a-secure-password']);

        $this->artisan('staff:grant', ['email' => 'STAFF@example.com', 'role' => 'admin'])->assertExitCode(0);
        $this->assertDatabaseHas('user_roles', ['user_id' => $user->id, 'role' => 'admin']);
    }

    public function test_staff_password_can_be_reset_interactively(): void
    {
        $user = User::create(['name' => 'Staff User', 'email' => 'staff@example.com', 'password' => 'old-password']);

        $this->artisan('staff:password', ['email' => 'staff@example.com'])
            ->expectsQuestion('New password', 'new-secure-password')
            ->expectsQuestion('Confirm password', 'new-secure-password')
            ->assertExitCode(0);

        $this->assertTrue(Hash::check('new-secure-password', $user->fresh()->password));
        $this->withHeaders(['Origin' => 'http://localhost:3000'])
            ->postJson('/api/v1/auth/login', ['email' => 'staff@example.com', 'password' => 'new-secure-password'])
            ->assertOk();
    }

    public function test_database_seeder_creates_configured_admin_account(): void
    {
        putenv('ADMIN_SEED_PASSWORD=seed-test-password');
        $_ENV['ADMIN_SEED_PASSWORD'] = 'seed-test-password';
        $_SERVER['ADMIN_SEED_PASSWORD'] = 'seed-test-password';

        try {
            $this->seed(DatabaseSeeder::class);
        } finally {
            putenv('ADMIN_SEED_PASSWORD');
            unset($_ENV['ADMIN_SEED_PASSWORD'], $_SERVER['ADMIN_SEED_PASSWORD']);
        }

        $admin = User::where('email', 'admin@digizenehq.com')->firstOrFail();
        $this->assertTrue(Hash::check('seed-test-password', $admin->password));
        $this->assertDatabaseHas('user_roles', ['user_id' => $admin->id, 'role' => 'admin']);
    }

    public function test_unauthenticated_api_requests_without_json_accept_header_receive_401(): void
    {
        $this->get('/api/v1/auth/me')
            ->assertUnauthorized()
            ->assertJson(['message'=>'Unauthenticated.']);
    }
}
