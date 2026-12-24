<?php

namespace App\Models;

use App\Enums\RevisionKind;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Changes asked of the author after one round of review, and their answer.
 *
 * @property int $id
 * @property int $submission_id
 * @property int $round
 * @property RevisionKind $kind
 * @property string|null $message
 * @property Carbon $due_on
 * @property int $reminders
 * @property string|null $previous_file_path
 * @property string|null $response
 * @property Carbon|null $submitted_at
 */
#[Fillable(['round', 'kind', 'message', 'due_on', 'reminders', 'previous_file_path', 'response', 'submitted_at'])]
class Revision extends Model
{
    protected function casts(): array
    {
        return [
            'kind' => RevisionKind::class,
            'due_on' => 'date',
            'submitted_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Submission, $this> */
    public function submission(): BelongsTo
    {
        return $this->belongsTo(Submission::class);
    }

    public function isLate(): bool
    {
        return today()->gt($this->due_on);
    }
}
