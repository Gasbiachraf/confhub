<?php

namespace App\Support\Pdf;

use setasign\Fpdi\Tcpdf\Fpdi;
use Throwable;

/**
 * Counts the pages of a PDF without external tools.
 *
 * FPDI reads the page tree properly but not PDF 1.5 compressed structures,
 * which LaTeX writes by default, so those are inflated and searched. When
 * neither works (encrypted or damaged file) the answer is null, never a guess.
 */
class PdfPages
{
    private const MAX_STREAM = 5_000_000;

    private const MAX_TEXT = 60_000_000;

    /** @return int<1, max>|null */
    public static function count(string $path): ?int
    {
        try {
            $pages = (new Fpdi)->setSourceFile($path);

            return $pages > 0 ? $pages : null;
        } catch (Throwable) {
            return self::search((string) @file_get_contents($path));
        }
    }

    /** @return int<1, max>|null */
    private static function search(string $pdf): ?int
    {
        if (! str_starts_with(ltrim($pdf), '%PDF') || str_contains($pdf, '/Encrypt')) {
            return null;
        }

        $text = $pdf;

        // Object streams hold the page tree in compressed files.
        preg_match_all('~/Type\s*/ObjStm\b.*?stream\r?\n(.*?)\r?\nendstream~s', $pdf, $streams);

        foreach ($streams[1] as $stream) {
            // Capped: a small file can be made to inflate to gigabytes.
            $text .= "\n".((string) @gzuncompress($stream, self::MAX_STREAM));

            if (strlen($text) > self::MAX_TEXT) {
                return null;
            }
        }

        // The root of the page tree carries the total, hence the maximum.
        preg_match_all('~/Type\s*/Pages\b[^>]*?/Count\s+(\d+)|/Count\s+(\d+)[^>]*?/Type\s*/Pages\b~s', $text, $counts);
        $totals = array_map('intval', array_filter([...$counts[1], ...$counts[2]]));

        $pages = $totals === [] ? 0 : max($totals);

        return $pages > 0 ? $pages : null;
    }
}
