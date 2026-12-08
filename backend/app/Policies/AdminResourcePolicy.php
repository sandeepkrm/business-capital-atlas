<?php
namespace App\Policies;
use App\Models\User;
class AdminResourcePolicy {
 public function viewAny(User $user): bool { return $user->isStaff(); }
 public function view(User $user): bool { return $user->isStaff(); }
 public function create(User $user): bool { return $user->isStaff(); }
 public function update(User $user): bool { return $user->isStaff(); }
 public function delete(User $user, mixed $model): bool { return $user->isStaff() && (!in_array(class_basename($model),['Enquiry','PartnerApplication'],true) || $user->hasRole('admin')); }
}
