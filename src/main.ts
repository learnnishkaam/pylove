import { mount } from 'svelte';
import './app.css';
import App from './App.svelte';
import { installDesktopBrowserGuards } from '@/desktop/updater';

installDesktopBrowserGuards();

const target = document.getElementById('app');
if (!target) {
  throw new Error('Missing #app mount container');
}

mount(App, { target });
