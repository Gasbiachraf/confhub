<?php

namespace App\Console\Commands;

use App\Enums\SubmissionStatus;
use App\Models\Review;
use App\Models\Revision;
use App\Models\Submission;
use App\Notifications\ConferenceMail;
use Carbon\CarbonInterface;
use Illuminate\Console\Command;
use Illuminate\Database\Eloquent\Builder;

/**
 * Daily reminders. Each row counts the reminders it has had, so a day the
 * server was off is caught up the next morning, and running the command
 * twice sends nothing twice.
 */
class SendReminders extends Command
{
    protected $signature = 'conferences:remind';

    protected $description = 'Remind reviewers and authors of what they still have to send';

    /** Days before (negative) or after the due date at which each reminder goes out. */
    private const REVIEW = [-3, 1, 7];

    private const FINAL = [-7, -1];

    private const REVISION = [-3];

    public function handle(): int
    {
        $sent = $this->reviews() + $this->finalVersions() + $this->revisions();
        $this->info("{$sent} reminders sent.");

        return self::SUCCESS;
    }

    /**
     * Which reminder is due today: the number of milestones already passed.
     *
     * @param  list<int>  $milestones
     */
    private function stage(CarbonInterface $due, array $milestones): int
    {
        return count(array_filter($milestones, fn (int $days) => today()->gte($due->addDays($days))));
    }

    private function reviews(): int
    {
        $sent = 0;

        Review::query()
            ->whereNull('submitted_at')
            ->whereNull('declined_at')
            ->where('reminders', '<', count(self::REVIEW))
            ->whereDate('due_on', '<=', today()->addDays(3))
            ->whereHas('submission', fn (Builder $query) => $query->where('status', SubmissionStatus::UnderReview))
            ->with(['user', 'submission.conference'])
            ->eachById(function (Review $review) use (&$sent) {
                $stage = $this->stage($review->due_on, self::REVIEW);

                if ($stage <= $review->reminders || ! $review->isOpen()) {
                    return;
                }

                $review->update(['reminders' => $stage]);
                $review->user->notify(ConferenceMail::forReviewer($stage === 1 ? 'review_due_soon' : 'review_overdue', $review));
                $sent++;
            });

        return $sent;
    }

    private function finalVersions(): int
    {
        $sent = 0;

        Submission::query()
            ->where('status', SubmissionStatus::Accepted)
            ->whereNull('final_file_path')
            ->where('final_reminders', '<', count(self::FINAL))
            ->whereHas('conference', fn (Builder $query) => $query
                ->whereDate('final_version_deadline', '>=', today())
                ->whereDate('final_version_deadline', '<=', today()->addDays(7)))
            ->with(['user', 'conference'])
            ->eachById(function (Submission $submission) use (&$sent) {
                $deadline = $submission->conference->final_version_deadline;
                $stage = $this->stage($deadline, self::FINAL);

                if ($stage <= $submission->final_reminders) {
                    return;
                }

                $submission->update(['final_reminders' => $stage]);
                $submission->user->notify(ConferenceMail::forAuthor('final_reminder', $submission, $deadline));
                $sent++;
            });

        return $sent;
    }

    private function revisions(): int
    {
        $sent = 0;

        Revision::query()
            ->whereNull('submitted_at')
            ->where('reminders', '<', count(self::REVISION))
            ->whereDate('due_on', '>=', today())
            ->whereDate('due_on', '<=', today()->addDays(3))
            ->whereHas('submission', fn (Builder $query) => $query->where('status', SubmissionStatus::RevisionRequested))
            ->with(['submission.user', 'submission.conference'])
            ->eachById(function (Revision $revision) use (&$sent) {
                $revision->update(['reminders' => $this->stage($revision->due_on, self::REVISION)]);
                $revision->submission->user->notify(ConferenceMail::forAuthor('revision_reminder', $revision->submission, $revision->due_on));
                $sent++;
            });

        return $sent;
    }
}
