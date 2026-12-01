import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
    plugins: [
        laravel({
            input: [
                'resources/css/app.css',
                'resources/js/app.js',
                'resources/js/admin-entry.tsx',
            ],
            refresh: true,
        }),
        react(),
        tailwindcss(),
    ],
    resolve: {
        alias: {
            '@': path.resolve(__dirname, '../src'),
            'next/link': path.resolve(__dirname, 'resources/js/shims/next-link.jsx'),
            'next/navigation': path.resolve(__dirname, 'resources/js/shims/next-navigation.js'),
            'next/image': path.resolve(__dirname, 'resources/js/shims/next-image.jsx'),
            'react': path.resolve(__dirname, 'node_modules/react'),
            'react-dom': path.resolve(__dirname, 'node_modules/react-dom'),
            'lucide-react': path.resolve(__dirname, 'node_modules/lucide-react'),
            '@tiptap/react': path.resolve(__dirname, 'node_modules/@tiptap/react'),
            '@tiptap/pm': path.resolve(__dirname, 'node_modules/@tiptap/pm'),
            '@tiptap/starter-kit': path.resolve(__dirname, 'node_modules/@tiptap/starter-kit'),
            '@tiptap/extension-text-align': path.resolve(__dirname, 'node_modules/@tiptap/extension-text-align'),
        },
    },
    server: {
        watch: {
            ignored: ['**/storage/framework/views/**'],
        },
    },
});
