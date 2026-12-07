const projectUrl = 'https://wobmtlcpszcntczkebtt.supabase.co';
const publishableKey = 'sb_publishable_7ZZEUDULfYaMHSeLIxfluQ_fZWSCi8R';

const form = document.querySelector('#email-form');
const google = document.querySelector('#google');
const status = document.querySelector('#status');
const account = document.querySelector('#account');
const signIn = document.querySelector('#sign-in');
const signOut = document.querySelector('#sign-out');
const install = document.querySelector('#install');
let installPrompt;
let authClient;

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
});
window.addEventListener('appinstalled', () => {
  installPrompt = null;
  install.hidden = true;
  document.querySelector('#install-help').hidden = true;
  status.textContent = 'Gradovia Academy इंस्टॉल हो गया।';
});
install.hidden = matchMedia('(display-mode: standalone)').matches || Boolean(navigator.standalone);
install.addEventListener('click', async () => {
  if (!installPrompt) {
    const help = document.querySelector('#install-help');
    help.hidden = !help.hidden;
    return;
  }
  const prompt = installPrompt;
  installPrompt = null;
  try {
    await prompt.prompt();
  } catch {
    document.querySelector('#install-help').hidden = false;
  }
});

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

const callback = new URL('login.html', location.href);
const params = new URLSearchParams(location.search);
const hash = new URLSearchParams(location.hash.slice(1));

async function getAuth() {
  authClient ??= import('https://esm.sh/@supabase/supabase-js@2.49.4')
    .then(({ createClient }) => createClient(projectUrl, publishableKey, {
      auth: { flowType: 'pkce', detectSessionInUrl: false }
    }))
    .catch(error => {
      authClient = null;
      throw error;
    });
  return (await authClient).auth;
}

function showSession(session) {
  account.hidden = !session;
  signIn.hidden = Boolean(session);
  document.querySelector('#account-email').textContent = session?.user?.email || '';
}

async function runAuth(action) {
  const controls = [form.querySelector('button'), google, signOut];
  controls.forEach(button => { button.disabled = true; });
  status.textContent = '';
  try {
    await action(await getAuth());
  } catch {
    status.textContent = 'साइन इन सेवा से संपर्क नहीं हो सका। इंटरनेट जाँचकर फिर कोशिश करें।';
  } finally {
    controls.forEach(button => { button.disabled = false; });
  }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const email = document.querySelector('#email').value.trim();
  runAuth(async auth => {
    const { error } = await auth.signInWithOtp({
      email,
      options: { emailRedirectTo: callback.href }
    });
    status.textContent = error
      ? 'लॉगिन लिंक नहीं भेजा जा सका। थोड़ी देर बाद फिर कोशिश करें।'
      : 'अपना इनबॉक्स देखें और लॉगिन लिंक इसी ब्राउज़र में खोलें।';
  });
});

google.addEventListener('click', () => runAuth(async auth => {
  const { data, error } = await auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: callback.href, skipBrowserRedirect: true }
  });
  if (error || !data?.url) {
    status.textContent = 'Google साइन-इन अभी शुरू नहीं हो सका। ईमेल से कोशिश करें।';
    return;
  }
  location.assign(data.url);
}));

signOut.addEventListener('click', () => runAuth(async auth => {
  const { error } = await auth.signOut({ scope: 'local' });
  if (error) {
    status.textContent = 'साइन आउट पूरा नहीं हुआ। फिर कोशिश करें।';
    return;
  }
  showSession(null);
  status.textContent = 'आप साइन आउट हो गए हैं।';
}));

runAuth(async auth => {
  const code = params.get('code');
  if (code || params.has('error') || hash.has('error')) {
    history.replaceState(null, '', callback.pathname);
    if (!code) {
      status.textContent = 'साइन इन पूरा नहीं हुआ। फिर कोशिश करें।';
      return;
    }
    const { data, error } = await auth.exchangeCodeForSession(code);
    if (error || !data.session) {
      status.textContent = 'लिंक से साइन इन पूरा नहीं हुआ। इसी ब्राउज़र से नया लिंक माँगें।';
      return;
    }
    showSession(data.session);
    status.textContent = 'आपका साइन इन हो गया है।';
    return;
  }
  const { data } = await auth.getSession();
  showSession(data.session);
});
