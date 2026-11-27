<?php

namespace App\Http\Controllers;

use App\Models\CareEntry;
use App\Models\CareRecipient;
use App\Modules\Care\Services\AccessControl;
use App\Modules\Care\Services\CareRecords;
use App\Modules\Expenses\Services\ExpensePayments;
use Illuminate\Http\Request;

class RecipientEntriesController extends Controller
{
    public function __invoke(Request $request, CareRecipient $recipient, AccessControl $access, CareRecords $records, ExpensePayments $payments)
    {
        $user = $request->user();
        $access->authorize($user, $recipient);

        return $recipient->entries()
            ->with('shares.user:id,name', 'author:id,name', 'proposals.decisions.user:id,name')
            ->latest()
            ->get()
            ->filter(fn (CareEntry $entry) => $access->allowed($user, $recipient, $access->area($entry->kind)))
            ->map(fn (CareEntry $entry) => $payments->decorate($user, $recipient, $records->decorate($entry)))
            ->values();
    }
}
