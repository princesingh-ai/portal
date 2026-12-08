/**
 * @format
 */

import 'react-native-gesture-handler';
import {AppRegistry} from 'react-native';
import App from './App';
import {name as appName} from './app.json';
import {registerBackgroundNotifications} from './src/services/notifications';

// Registered outside React so notification taps wake a killed app.
registerBackgroundNotifications();

AppRegistry.registerComponent(appName, () => App);
