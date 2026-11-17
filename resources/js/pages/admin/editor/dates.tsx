import { Head, useForm } from '@inertiajs/react';
import DatesController from '@/actions/App/Http/Controllers/Admin/Editor/DatesController';
import DateFields from '@/components/admin/date-fields';
import type { ConferenceDates } from '@/components/admin/date-fields';
import EditorForm from '@/components/admin/editor-form';
import type { EditorSummary, FormErrors } from '@/types/admin';

function DatesForm({
    editor,
    initial,
}: {
    editor: EditorSummary;
    initial: ConferenceDates;
}) {
    const form = useForm<ConferenceDates>(initial);
    const errors = form.errors as FormErrors;

    return (
        <EditorForm
            title="Dates"
            description="Les dates s’enchaînent dans cet ordre : soumission, notification, version finale, puis la conférence. Le site affiche un compte à rebours vers la prochaine échéance."
            isDirty={form.isDirty}
            processing={form.processing}
            errors={errors}
            onReset={() => form.reset()}
            onSubmit={() =>
                form.put(DatesController.update.url(editor.id), {
                    preserveScroll: true,
                })
            }
        >
            <DateFields
                data={form.data}
                errors={errors}
                onChange={(field, value) => form.setData(field, value)}
            />
        </EditorForm>
    );
}

export default function Dates({
    editor,
    dates,
}: {
    editor: EditorSummary;
    dates: ConferenceDates;
}) {
    return (
        <>
            <Head title={`Dates - ${editor.acronym}`} />
            <DatesForm
                key={JSON.stringify(dates)}
                editor={editor}
                initial={dates}
            />
        </>
    );
}
