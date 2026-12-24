<?php

namespace App\Models;

use App\Enums\CertificateType;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * A certificate, checked by anyone who has its code (printed as a QR code).
 *
 * @property int $id
 * @property CertificateType $type
 * @property string $name
 * @property string $email
 * @property string|null $paper_title
 * @property string $code
 * @property Carbon|null $sent_at
 * @property Carbon|null $revoked_at
 * @property Carbon|null $created_at
 */
#[Fillable(['type', 'name', 'email', 'submission_id', 'paper_title', 'code', 'sent_at', 'revoked_at'])]
class Certificate extends Model
{
    protected function casts(): array
    {
        return [
            'type' => CertificateType::class,
            'sent_at' => 'datetime',
            'revoked_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Conference, $this> */
    public function conference(): BelongsTo
    {
        return $this->belongsTo(Conference::class);
    }

    public function url(): string
    {
        return route('certificates.show', $this->code);
    }
}
