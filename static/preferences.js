// Apply the saved theme before first paint on both the app and login pages.
function readPreference(key, options) {
  try {
    const value = localStorage.getItem('yfit.' + key);
    if (options.includes(value)) return value;
  } catch {}
  return options[0];
}
function setPreference(key, value) {
  document.documentElement.dataset[key] = value;
  if (key === 'theme') {
    document.querySelector('meta[name=theme-color]').content = value === 'dark' ? '#101113' : '#f5f6f8';
  } else {
    document.documentElement.lang = value === 'tn' ? 'aeb-Latn-TN' : value;
  }
  try { localStorage.setItem('yfit.' + key, value); } catch {}
}
setPreference('theme', readPreference('theme', ['dark', 'light']));
setPreference('language', readPreference('language', ['fr', 'tn', 'en']));
