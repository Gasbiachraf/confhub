import { useForm } from '@inertiajs/react';
import { Mail } from 'lucide-react';
import { TextField } from '@/components/admin/field';
import { Button } from '@/components/ui/button';

/** Invites one person by email, as a reviewer or a co-organiser. */
export default function InviteForm({ url }: { url: string }) {
    const form = useForm({ email: '' });

    return (
        <form
            noValidate
            className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start"
            onSubmit={(event) => {
                event.preventDefault();
                form.post(url, {
                    preserveScroll: true,
                    onSuccess: () => form.reset(),
                });
            }}
        >
            <TextField
                id="invite-email"
                label="Adresse e-mail"
                type="email"
                autoComplete="off"
                placeholder="prenom.nom@universite.ma"
                value={form.data.email}
                error={form.errors.email}
                onChange={(event) => form.setData('email', event.target.value)}
            />
            <Button
                type="submit"
                className="sm:mt-[1.375rem]"
                disabled={form.processing}
            >
                <Mail className="size-4" aria-hidden="true" />
                Inviter
            </Button>
        </form>
    );
}
