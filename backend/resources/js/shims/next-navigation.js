export function usePathname() {
    return typeof window !== 'undefined' ? window.location.pathname : '/admin';
}

export function useSearchParams() {
    return new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
}

export function useRouter() {
    return {
        push: (url) => { window.location.href = url; },
        replace: (url) => { window.location.replace(url); },
        refresh: () => { window.location.reload(); },
        back: () => { window.history.back(); },
        prefetch: () => Promise.resolve(),
    };
}
