// App.js

import React from 'react';
import { Text } from 'react-native';
import { createStaticNavigation } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Home from './Home';
import Gallery from './Gallery';
import About from './About';

const TabNavigator = createBottomTabNavigator({
  screens: {
    Home: {
      screen: Home,
      options: {
        title: 'Inventory',
        tabBarIcon: () => <Text style={{ fontSize: 20 }}>📦</Text>,
      },
    },
    Manage: {
      screen: Gallery,
      options: {
        title: 'Kelola',
        tabBarIcon: () => <Text style={{ fontSize: 20 }}>➕</Text>,
      },
    },
    About: {
      screen: About,
      options: {
        title: 'Pengaturan',
        tabBarIcon: () => <Text style={{ fontSize: 20 }}>⚙️</Text>,
      },
    },
  },
});

const App = createStaticNavigation(TabNavigator);

export default App;
