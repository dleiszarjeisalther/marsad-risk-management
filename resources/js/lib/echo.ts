import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

declare global {
    interface Window {
        Pusher: typeof Pusher;
    }
}

window.Pusher = Pusher;

const appKey = import.meta.env.VITE_PUSHER_APP_KEY;
const cluster = import.meta.env.VITE_PUSHER_APP_CLUSTER;

if (!appKey || !cluster) {
    console.warn(
        'Pusher is not configured; Marsad realtime updates are disabled.',
    );
}

export const echo =
    appKey && cluster
        ? new Echo({
              broadcaster: 'pusher',
              key: appKey,
              cluster,
              forceTLS: true,
          })
        : null;
