<?php

namespace App\Http\Controllers;

use App\Models\Registration;
use App\Support\PrivateFile;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** Student letters and member cards: for their owner and the organisers only. */
class RegistrationFileController extends Controller
{
    public function __invoke(Request $request, Registration $registration, string $kind): StreamedResponse
    {
        $user = $request->user();
        abort_unless($registration->user_id === $user->id || $registration->conference->isManagedBy($user), 404);

        $path = $kind === 'student' ? $registration->student_proof_path : $registration->member_proof_path;

        return PrivateFile::show($path, "inscription-{$registration->number}-{$kind}.".pathinfo((string) $path, PATHINFO_EXTENSION));
    }
}
