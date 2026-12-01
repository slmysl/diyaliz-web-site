import React from 'react';

export default function Link({ href, children, prefetch, replace, scroll, ...rest }) {
    const url = typeof href === 'string' ? href : (href?.pathname || '/');
    return (
        <a href={url} {...rest}>
            {children}
        </a>
    );
}
