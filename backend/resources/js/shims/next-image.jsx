import React from 'react';

export default function Image({ src, alt = '', width, height, fill, priority, unoptimized, sizes, ...rest }) {
    const resolvedSrc = typeof src === 'string' ? src : (src?.src || '');
    return <img src={resolvedSrc} alt={alt} width={width} height={height} {...rest} />;
}
