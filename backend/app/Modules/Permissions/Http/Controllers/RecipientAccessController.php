<?php

namespace App\Modules\Permissions\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\CareRecipient;
use App\Modules\Permissions\Services\RecipientAccesses;
use Illuminate\Http\Request;

class RecipientAccessController extends Controller
{
    public function __construct(private RecipientAccesses $accesses) {}

    public function index(Request $request, CareRecipient $recipient)
    {
        return $this->accesses->list($request->user(), $recipient);
    }

    public function grant(Request $request, CareRecipient $recipient)
    {
        return $this->accesses->grant($request->user(), $recipient, $request->all());
    }

    public function revoke(Request $request, CareRecipient $recipient, int $user)
    {
        $this->accesses->revoke($request->user(), $recipient, $user);

        return response()->noContent();
    }
}
