<?php

namespace App\Modules\Care\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\CareProfileProposal;
use App\Models\CareRecipient;
use App\Models\Organization;
use App\Modules\Care\Http\Requests\CareRecipientRequest;
use App\Modules\Care\Services\AccessControl;
use App\Modules\Care\Services\CareAvailability;
use App\Modules\Care\Services\ProposalGuard;
use App\Modules\Care\Services\RecipientProfile;
use App\Support\Tenancy\CurrentOrganization;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CareRecipientController extends Controller
{
    public function __construct(private AccessControl $access) {}

    public function index(Request $r)
    {
        return $this->access->visible($r->user())->orderBy('name')->get()->map(fn ($p) => [...app(RecipientProfile::class)->present($r->user(), $p), 'capabilities' => $this->access->capabilities($r->user(), $p), 'can_manage_profile' => $this->access->canManageProfile($r->user(), $p), 'profile_version' => (int) CareProfileProposal::where('care_recipient_id', $p->id)->max('version')]);
    }

    public function store(CareRecipientRequest $r)
    {
        abort_unless($r->user()->can('recipients.create'), 403);
        $recipient = DB::transaction(function () use ($r) {
            $group = Organization::whereKey(app(CurrentOrganization::class)->id())->lockForUpdate()->firstOrFail();
            abort_if($group->recipients()->exists(), 409, 'Este grupo já possui um assistido, mesmo que arquivado. Crie outro grupo para cuidar de outra pessoa ou pet.');
            $p = CareRecipient::create([...$r->validated(), 'created_by' => $r->user()->id]);
            $p->accesses()->create(['user_id' => $r->user()->id, 'areas' => AccessControl::AREAS, 'can_edit' => true]);

            return $p;
        });

        return response()->json($recipient, 201);
    }

    public function show(Request $r, CareRecipient $recipient)
    {
        $this->access->authorize($r->user(), $recipient);

        return [...app(RecipientProfile::class)->present($r->user(), $recipient), 'capabilities' => $this->access->capabilities($r->user(), $recipient), 'can_manage_unavailability' => app(CareAvailability::class)->canManage($r->user(), $recipient), 'can_manage_access' => $this->access->responsible($r->user(), $recipient), 'can_manage_profile' => $this->access->canManageProfile($r->user(), $recipient)];
    }

    public function update(CareRecipientRequest $r, CareRecipient $recipient)
    {
        return DB::transaction(function () use ($r, $recipient) {
            $recipient = app(ProposalGuard::class)->lock($recipient);
            $r->user()->unsetRelation('roles')->unsetRelation('permissions');
            $this->access->authorize($r->user(), $recipient, 'routine', true);
            abort_unless($this->access->canManageProfile($r->user(), $recipient), 403, 'Somente responsáveis com acesso vigente podem alterar este cadastro.');
            abort_if(count($this->access->responsibleIds($recipient)) > 1, 409, 'O cadastro compartilhado não pode ser alterado unilateralmente.');
            abort_if(CareProfileProposal::where('care_recipient_id', $recipient->id)->where('status', 'pending')->exists(), 409, 'Existe uma revisão cadastral pendente.');
            app(RecipientProfile::class)->authorizeChanges($r->user(), $recipient, $r->validated());
            $recipient->update($r->validated());

            return $recipient;
        });
    }

    public function destroy(Request $r, CareRecipient $recipient)
    {
        return DB::transaction(function () use ($r, $recipient) {
            $recipient = app(ProposalGuard::class)->lock($recipient);
            $r->user()->unsetRelation('roles')->unsetRelation('permissions');
            abort_unless($this->access->responsible($r->user(), $recipient), 403);
            abort_unless($this->access->canManageProfile($r->user(), $recipient), 403);
            abort_if(count($this->access->responsibleIds($recipient)) > 1, 409, 'Não é permitido arquivar unilateralmente um assistido compartilhado.');
            abort_if(CareProfileProposal::where('care_recipient_id', $recipient->id)->where('status', 'pending')->exists(), 409, 'Existe uma revisão cadastral pendente.');
            $recipient->update(['status' => 'archived']);

            return response()->noContent();
        });
    }
}
