import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({
    publicDir: 'images',
    plugins: [
        react(),
        VitePWA({
            registerType: 'prompt',
            includeAssets: ['favicon.svg', 'mascot-v1.png'],
            manifest: {
                name: '星芽学习乐园',
                short_name: '星芽学习',
                description: '适合儿童的唐诗朗读离线学习工具',
                theme_color: '#77b9e6',
                background_color: '#eef8ff',
                display: 'standalone',
                orientation: 'any',
                start_url: '/#/',
                scope: '/',
                icons: [
                    { src: 'pwa-icon-v1.png', sizes: '1024x1024', type: 'image/png' },
                    { src: 'pwa-icon-v1.png', sizes: '1024x1024', type: 'image/png', purpose: 'maskable' }
                ]
            },
            workbox: {
                globPatterns: ['**/*.{js,css,html,svg,png,gif,webp,woff2}'],
                maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
                navigateFallback: 'index.html',
                runtimeCaching: [
                    {
                        urlPattern: /\.(?:png|jpg|jpeg|svg|webp|gif|mp3|m4a)$/,
                        handler: 'CacheFirst',
                        options: {
                            cacheName: 'learning-assets-v1',
                            expiration: { maxEntries: 120, maxAgeSeconds: 60 * 60 * 24 * 365 }
                        }
                    }
                ]
            }
        })
    ]
});
