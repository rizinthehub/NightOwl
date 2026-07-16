import { onInstalled } from './bootstrap';
import { onTabUpdated, onTabActivated, onTabRemoved } from './tabTracker';
import { onAlarm } from './alarmHandler';

chrome.runtime.onInstalled.addListener(onInstalled);
chrome.tabs.onUpdated.addListener(onTabUpdated);
chrome.tabs.onActivated.addListener(onTabActivated);
chrome.tabs.onRemoved.addListener(onTabRemoved);
chrome.alarms.onAlarm.addListener(onAlarm);

console.log('[NightOwl] Service worker registering listeners');
