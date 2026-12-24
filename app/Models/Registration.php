<?php

namespace App\Models;

use App\Enums\AttendanceMode;
use App\Enums\FeeCategory;
use App\Enums\RegistrationStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * One person's place at a conference. The amounts are the quote of the day
 * they registered; how it is paid is not handled here yet.
 *
 * @property int $id
 * @property int $conference_id
 * @property int $user_id
 * @property int|null $submission_id
 * @property int $number
 * @property string $name
 * @property FeeCategory $category
 * @property AttendanceMode $attendance
 * @property bool $member
 * @property string|null $student_proof_path
 * @property string|null $member_proof_path
 * @property string $currency
 * @property int $total_amount
 * @property RegistrationStatus $status
 * @property string $locale
 * @property Carbon|null $attended_at
 */
#[Fillable([
    'user_id', 'submission_id', 'number', 'name', 'affiliation', 'country', 'category', 'attendance',
    'member', 'student_proof_path', 'member_proof_path', 'currency', 'base_amount', 'discount_amount',
    'extra_amount', 'total_amount', 'status', 'message', 'locale', 'attended_at',
])]
class Registration extends Model
{
    protected function casts(): array
    {
        return [
            'category' => FeeCategory::class,
            'attendance' => AttendanceMode::class,
            'status' => RegistrationStatus::class,
            'member' => 'boolean',
            'attended_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Conference, $this> */
    public function conference(): BelongsTo
    {
        return $this->belongsTo(Conference::class);
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * The accepted paper this registration covers, if any.
     *
     * @return BelongsTo<Submission, $this>
     */
    public function submission(): BelongsTo
    {
        return $this->belongsTo(Submission::class);
    }
}
