import { createApp, createSSRApp } from 'vue';
import App from './App.vue';
import './assets/styles.css';

const root = document.getElementById('app');
const factory = root.hasChildNodes() ? createSSRApp : createApp;
factory(App, { path: window.location.pathname }).mount(root);
