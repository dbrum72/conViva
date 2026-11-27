<?php

namespace App\Modules\Permissions\Services;

use App\Models\CareRecipient;
use App\Models\User;
use App\Modules\Care\Services\AccessControl;
use App\Modules\Care\Services\ProposalGuard;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class RecipientAccesses
{
    public function __construct(private AccessControl $access, private ProposalGuard $guard) {}

    public function list(User $actor, CareRecipient $recipient)
    {
        abort_unless($this->access->responsible($actor, $recipient), 403);

        return $recipient->accesses()->with('user:id,name,email')->get();
    }

    public function grant(User $actor, CareRecipient $recipient, array $input)
    {
        return DB::transaction(function () use ($actor, $recipient, $input) {
            $recipient = $this->guard->lock($recipient);
            $actor->unsetRelation('roles')->unsetRelation('permissions');
            abort_unless($this->access->responsible($actor, $recipient), 403);
            $data = Validator::make($input, [
                'user_id' => 'required|integer',
                'areas' => 'required|array|min:1',
                'areas.*' => ['required', Rule::in(AccessControl::AREAS)],
                'can_edit' => 'required|boolean',
                'expires_at' => 'nullable|date|after:now',
            ])->validate();
            abort_unless($recipient->organization->users()->whereKey($data['user_id'])->wherePivot('status', 'active')->exists(), 422, 'Membro não pertence ao grupo.');
            $target = $recipient->organization->users()->whereKey($data['user_id'])->firstOrFail();
            abort_if($this->access->responsible($target, $recipient) || ($target->hasRole('responsavel') && (int) $target->id !== (int) $actor->id), 409, 'Os acessos de outro responsável não podem ser reduzidos ou substituídos unilateralmente.');
            if ($target->hasRole('responsavel')) {
                $data['areas'] = AccessControl::AREAS;
                $data['can_edit'] = true;
                $data['expires_at'] = null;
            }
            if ($target->hasRole('observador')) {
                $data['can_edit'] = false;
            }
            $data['areas'] = array_values(array_unique($data['areas']));

            return $recipient->accesses()->updateOrCreate(['user_id' => $data['user_id']], $data);
        });
    }

    public function revoke(User $actor, CareRecipient $recipient, int $user): void
    {
        DB::transaction(function () use ($actor, $recipient, $user) {
            $recipient = $this->guard->lock($recipient);
            $actor->unsetRelation('roles')->unsetRelation('permissions');
            abort_unless($this->access->responsible($actor, $recipient), 403);
            $target = $recipient->organization->users()->whereKey($user)->firstOrFail();
            abort_if($this->access->responsible($target, $recipient) || ($target->hasRole('responsavel') && (int) $target->id !== (int) $actor->id), 409, 'Um responsável não pode ser removido unilateralmente.');
            $recipient->accesses()->where('user_id', $user)->delete();
        });
    }
}
