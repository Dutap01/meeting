import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// 관리자 웹 + 시연 홈. 컨테이너 5173 → 호스트 1001 (run_docker.sh)
//   /        시연 홈 — 앱(user1 · user2) 두 화면 + 관리자 바로가기
//   /admin   관리자 페이지
//   /app/    Expo 앱 웹 빌드 (app 에서 npm run export:web → public/app)
/** /app · /app/ · /app/?as=user1 → public/app/index.html (없으면 vite 가 관리자 index.html 을 돌려준다) */
const appIndex = (): Plugin => ({
  name: 'app-index',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (req.url && /^\/app\/?(\?.*)?$/.test(req.url)) req.url = req.url.replace(/^\/app\/?/, '/app/index.html');
      next();
    });
  },
});

export default defineConfig({
  plugins: [react(), appIndex()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@shared': fileURLToPath(new URL('../shared', import.meta.url)),
      '@assets': fileURLToPath(new URL('./assets', import.meta.url)),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    allowedHosts: true,
    watch: { usePolling: true },
    fs: { allow: ['..'] },
    proxy: {
      // 백엔드는 아직 연동하지 않는다 — 붙이면 이 경로로 넘어간다
      '/api': 'http://localhost:8080',
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: (id) => (id.includes('node_modules') ? 'vendor' : undefined),
      },
    },
  },
});
