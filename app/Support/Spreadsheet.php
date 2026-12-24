<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;
use OpenSpout\Common\Entity\Cell\EmptyCell;
use OpenSpout\Common\Entity\Cell\NumericCell;
use OpenSpout\Common\Entity\Cell\StringCell;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Common\Entity\Style\Style;
use OpenSpout\Reader\CSV\Options as CsvOptions;
use OpenSpout\Reader\CSV\Reader as CsvReader;
use OpenSpout\Reader\XLSX\Reader as XlsxReader;
use OpenSpout\Writer\XLSX\Writer;
use RuntimeException;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use ZipArchive;

/** Reading and writing the Excel files organisers work with. */
class Spreadsheet
{
    /** A list of 500 people is far below this once unpacked. */
    private const MAX_UNPACKED = 20_000_000;

    /**
     * The rows of the first sheet, as trimmed strings keyed by column: a blank
     * cell may be missing, so the positions must not be renumbered.
     *
     * @return list<array<int, string>>
     */
    public static function read(UploadedFile $file, int $limit): array
    {
        $path = (string) $file->getRealPath();

        if (in_array(strtolower($file->getClientOriginalExtension()), ['csv', 'txt'], true)) {
            $head = (string) file_get_contents($path, length: 2000);
            $reader = new CsvReader(new CsvOptions(
                // French Excel saves CSV files with semicolons.
                FIELD_DELIMITER: substr_count($head, ';') > substr_count($head, ',') ? ';' : ',',
                ENCODING: mb_check_encoding((string) file_get_contents($path), 'UTF-8') ? 'UTF-8' : 'Windows-1252',
            ));
        } else {
            self::refuseOversized($path);
            $reader = new XlsxReader;
        }

        $reader->open($path);
        $rows = [];

        foreach ($reader->getSheetIterator() as $sheet) {
            foreach ($sheet->getRowIterator() as $row) {
                $cells = array_map(fn ($value) => is_scalar($value) ? trim((string) $value) : '', $row->toArray());

                if (array_filter($cells, fn ($cell) => $cell !== '') !== []) {
                    $rows[] = $cells;
                }

                if (count($rows) >= $limit) {
                    break;
                }
            }

            break;
        }

        $reader->close();

        return $rows;
    }

    /**
     * An .xlsx is a ZIP: a tiny one can unpack to gigabytes and exhaust the
     * memory of the server (openspout GHSA-84qc-g7hh-cwgg).
     */
    private static function refuseOversized(string $path): void
    {
        $zip = new ZipArchive;

        if ($zip->open($path, ZipArchive::RDONLY) !== true) {
            throw new RuntimeException('Not an .xlsx file.');
        }

        $size = 0;

        for ($index = 0; $index < $zip->numFiles; $index++) {
            $size += $zip->statIndex($index)['size'] ?? 0;
        }

        $zip->close();

        if ($size > self::MAX_UNPACKED) {
            throw new RuntimeException('This .xlsx file unpacks to too much data.');
        }
    }

    /**
     * @param  list<string>  $headings
     * @param  iterable<list<string|int|float|null>>  $rows
     */
    public static function download(string $name, array $headings, iterable $rows): BinaryFileResponse
    {
        $path = (string) tempnam(sys_get_temp_dir(), 'export');
        $writer = new Writer;
        $writer->openToFile($path);
        $bold = new Style(fontBold: true);
        $writer->addRow(new Row(array_map(fn ($text) => new StringCell($text, $bold), $headings)));

        foreach ($rows as $row) {
            // Texts are written as texts: a title starting with "=" must
            // never become a formula on the organiser's computer.
            $writer->addRow(new Row(array_map(fn ($value) => match (true) {
                $value === null || $value === '' => new EmptyCell(null, null),
                is_string($value) => new StringCell($value, null),
                default => new NumericCell($value, null),
            }, $row)));
        }

        $writer->close();

        return response()->download($path, $name.'.xlsx', [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ])->deleteFileAfterSend();
    }
}
