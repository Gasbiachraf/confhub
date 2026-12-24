import { createInertiaApp } from '@inertiajs/react';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import ConferenceEditorLayout from '@/layouts/conference-editor-layout';
import ConferenceLayout from '@/layouts/conference-layout';
import SettingsLayout from '@/layouts/settings/layout';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name) => {
        switch (true) {
            // Platform pages wrap themselves in PlatformLayout (the landing
            // page needs its header over the hero image).
            // They also hold the pages guests reach from an email or a QR code.
            case name === 'welcome' ||
                name.startsWith('platform/') ||
                name.startsWith('certificates/') ||
                name.startsWith('invitations/'):
                return null;
            case name.startsWith('admin/editor/'):
                return [AppLayout, ConferenceEditorLayout];
            case name.startsWith('conference/'):
                return ConferenceLayout;
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('settings/'):
                return [AppLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                {app}
                <Toaster />
            </TooltipProvider>
        );
    },
    progress: {
        color: '#4B5563',
    },
});

// This will set light / dark mode on load...
initializeTheme();
