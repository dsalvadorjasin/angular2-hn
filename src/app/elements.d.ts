import type { HTMLAttributes } from 'react';

type Host = HTMLAttributes<HTMLElement>;

declare global {
    namespace JSX {
        interface IntrinsicElements {
            'app-header': Host;
            'app-footer': Host;
            'app-settings': Host;
            'app-feed': Host;
            'app-item-details': Host;
            'app-comment': Host;
            'app-user': Host;
            'app-loader': Host;
            'app-error-message': Host;
            item: Host;
            'router-outlet': Host;
        }
    }
}
