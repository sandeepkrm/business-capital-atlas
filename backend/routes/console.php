<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use App\Models\User;
use App\Models\UserRole;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Hash;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('staff:grant {email} {role=admin}', function () {
    $email = strtolower(trim((string) $this->argument('email')));
    $role = (string) $this->argument('role');
    $validator = Validator::make(['email' => $email, 'role' => $role], [
        'email' => ['required', 'email'],
        'role' => ['required', 'in:admin,editor'],
    ]);
    if ($validator->fails()) {
        $this->error($validator->errors()->first());
        return self::FAILURE;
    }

    $user = User::where('email', $email)->first();
    if (!$user) {
        $this->error("No account found for {$email}. Create the account first, then grant its role.");
        return self::FAILURE;
    }

    UserRole::firstOrCreate(['user_id' => $user->id, 'role' => $role]);
    $this->info("Granted {$role} access to {$email}.");
    return self::SUCCESS;
})->purpose('Manually grant an existing account the admin or editor role');

Artisan::command('staff:password {email}', function () {
    $email = strtolower(trim((string) $this->argument('email')));
    $validator = Validator::make(['email' => $email], ['email' => ['required', 'email']]);
    if ($validator->fails()) {
        $this->error($validator->errors()->first());
        return self::FAILURE;
    }

    $user = User::where('email', $email)->first();
    if (!$user) {
        $this->error("No account found for {$email}.");
        return self::FAILURE;
    }

    $password = (string) $this->secret('New password');
    $confirmation = (string) $this->secret('Confirm password');
    if (strlen($password) < 8 || !hash_equals($password, $confirmation)) {
        $this->error('Passwords must match and contain at least 8 characters.');
        return self::FAILURE;
    }

    $user->password = Hash::make($password);
    $user->save();
    $this->info("Password updated for {$email}.");
    return self::SUCCESS;
})->purpose('Interactively reset the password for an existing account');
