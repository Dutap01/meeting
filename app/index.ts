import { registerRootComponent } from 'expo';

import App from './src/App';

// registerRootComponent 은 AppRegistry.registerComponent('main', () => App) 를 부르고,
// Expo Go · 네이티브 빌드 어디서든 환경을 맞춰 준다
registerRootComponent(App);
