const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const PERMISSIONS = [
  ['View Channels', 10n, 'Read channels and see server structure.'],
  ['Send Messages', 11n, 'Send messages in text channels.'],
  ['Embed Links', 14n, 'Render rich embeds from links and bot responses.'],
  ['Attach Files', 15n, 'Upload files and media.'],
  ['Read Message History', 16n, 'Read earlier channel messages.'],
  ['Add Reactions', 6n, 'React to messages.'],
  ['Use Application Commands', 31n, 'Run slash commands and context commands.'],
  ['Manage Messages', 13n, 'Delete or pin messages from other members.'],
  ['Mention Everyone', 17n, 'Use @everyone and @here mentions.'],
  ['Manage Channels', 4n, 'Create, edit, and delete channels.'],
  ['Manage Roles', 28n, 'Create and edit roles below the bot role.'],
  ['Kick Members', 1n, 'Remove members without banning them.'],
  ['Ban Members', 2n, 'Ban and unban members.'],
  ['Moderate Members', 40n, 'Timeout members and use moderation controls.'],
  ['Manage Webhooks', 29n, 'Create and edit channel webhooks.'],
  ['Manage Server', 5n, 'Change server settings.'],
  ['View Audit Log', 7n, 'Read server audit entries.'],
  ['Create Invite', 0n, 'Create instant invites.'],
  ['Connect', 20n, 'Join voice channels.'],
  ['Speak', 21n, 'Talk in voice channels.'],
  ['Mute Members', 22n, 'Mute members in voice.'],
  ['Deafen Members', 23n, 'Deafen members in voice.'],
  ['Move Members', 24n, 'Move members between voice channels.'],
  ['Use Voice Activity', 25n, 'Use voice activity detection.'],
  ['Manage Events', 33n, 'Create, edit, and cancel scheduled events.'],
  ['Create Events', 44n, 'Create scheduled events.'],
  ['Manage Threads', 34n, 'Moderate and manage threads.'],
  ['Create Public Threads', 35n, 'Create public threads.'],
  ['Create Private Threads', 36n, 'Create private threads.'],
  ['Send Messages in Threads', 38n, 'Send messages inside threads.'],
  ['Use External Emojis', 18n, 'Use emoji from other servers.'],
  ['Use External Stickers', 37n, 'Use stickers from other servers.'],
  ['Use Soundboard', 42n, 'Play soundboard audio in voice.'],
  ['Use External Sounds', 45n, 'Use sounds from other servers.'],
  ['Send Voice Messages', 46n, 'Send voice messages in text channels.'],
  ['Send Polls', 49n, 'Create polls in text channels.'],
  ['Administrator', 3n, 'Bypass all channel permission overwrites.']
].map(([name, bit, hint]) => ({ name, bit: 1n << bit, bitNumber: bit, hint }));

const PRESETS = {
  utility: ['View Channels','Send Messages','Embed Links','Attach Files','Read Message History','Add Reactions','Use Application Commands','Send Messages in Threads','Use External Emojis'],
  moderation: ['View Channels','Send Messages','Embed Links','Read Message History','Use Application Commands','Manage Messages','Kick Members','Ban Members','Moderate Members','View Audit Log','Manage Threads','Send Messages in Threads'],
  readonly: ['View Channels','Read Message History','View Audit Log']
};

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 1800);
}

async function copyText(text) {
  if (!text || text === '—') return toast('Nothing to copy yet.');
  try {
    await navigator.clipboard.writeText(text);
    toast('Copied.');
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand('copy');
    area.remove();
    toast('Copied.');
  }
}

function formatBigInt(value) {
  return value.toString();
}

function selectedPermissions() {
  return $$('#permissionGrid input:checked').map((input) => BigInt(input.value));
}

function permissionTotal() {
  return selectedPermissions().reduce((total, bit) => total | bit, 0n);
}

function updatePermissions() {
  const total = permissionTotal();
  $('#permissionInteger').textContent = formatBigInt(total);
  $('#permissionCount').textContent = selectedPermissions().length + ' flags';
  $('#permissionBits').textContent = '0x' + total.toString(16);

  const clientId = $('#clientId').value.trim();
  if (!/^\d{15,25}$/.test(clientId)) {
    $('#inviteUrl').textContent = '';
    return;
  }
  const params = new URLSearchParams({
    client_id: clientId,
    permissions: total.toString(),
    integration_type: '0',
    scope: 'bot applications.commands'
  });
  const guildId = $('#guildId').value.trim();
  if (/^\d{15,25}$/.test(guildId)) params.set('guild_id', guildId);
  $('#inviteUrl').textContent = 'https://discord.com/oauth2/authorize?' + params.toString();
}

function renderPermissions() {
  $('#permissionGrid').innerHTML = PERMISSIONS.map((permission, index) => `
    <label class="check-card">
      <input type="checkbox" value="${permission.bit}" id="perm-${index}">
      <span><strong>${permission.name}</strong><small>bit ${permission.bitNumber} · ${permission.hint}</small></span>
    </label>
  `).join('');
  $$('#permissionGrid input').forEach((input) => input.addEventListener('change', updatePermissions));
}

function applyPreset(name) {
  const wanted = new Set(PRESETS[name]);
  $$('#permissionGrid input').forEach((input, index) => {
    input.checked = wanted.has(PERMISSIONS[index].name);
  });
  updatePermissions();
  toast(name[0].toUpperCase() + name.slice(1) + ' preset applied.');
}

function decodePermissions() {
  const raw = $('#decodePermissions').value.trim();
  if (!/^\d+$/.test(raw)) return toast('Enter a decimal permission integer.');
  let value;
  try { value = BigInt(raw); } catch { return toast('That integer is too large or invalid.'); }
  $$('#permissionGrid input').forEach((input, index) => {
    input.checked = (value & PERMISSIONS[index].bit) === PERMISSIONS[index].bit;
  });
  updatePermissions();
  toast('Permission integer decoded.');
}

function decodeSnowflake() {
  const raw = $('#snowflakeInput').value.trim();
  if (!/^\d{15,25}$/.test(raw)) {
    $('#snowUtc').textContent = '—';
    $('#snowLocal').textContent = '—';
    $('#snowRelative').textContent = '—';
    $('#snowflakeParts').textContent = '';
    return;
  }
  const id = BigInt(raw);
  const epoch = 1420070400000n;
  const timestamp = Number((id >> 22n) + epoch);
  const date = new Date(timestamp);
  const seconds = Math.round((timestamp - Date.now()) / 1000);
  const abs = Math.abs(seconds);
  const units = [
    ['year', 31536000], ['month', 2592000], ['day', 86400],
    ['hour', 3600], ['minute', 60], ['second', 1]
  ];
  const [unit, size] = units.find(([, s]) => abs >= s) || ['second', 1];
  const relative = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' }).format(Math.round(seconds / size), unit);
  $('#snowUtc').textContent = date.toISOString().replace('T', ' ').replace('.000Z', ' UTC');
  $('#snowLocal').textContent = date.toLocaleString();
  $('#snowRelative').textContent = relative;
  $('#snowflakeParts').textContent = JSON.stringify({
    snowflake: raw,
    timestamp_ms: timestamp,
    worker_id: Number((id >> 17n) & 0x1fn),
    process_id: Number((id >> 12n) & 0x1fn),
    increment: Number(id & 0xfffn)
  }, null, 2);
}

const TIMESTAMP_STYLES = [
  ['Default', ''], ['Short time', 't'], ['Long time', 'T'], ['Short date', 'd'],
  ['Long date', 'D'], ['Long date/time', 'f'], ['Day of week + time', 'F'], ['Relative', 'R']
];

function updateTimestamps() {
  const input = $('#timestampInput').value;
  const unix = input ? Math.floor(new Date(input).getTime() / 1000) : Math.floor(Date.now() / 1000);
  $('#timestampList').innerHTML = TIMESTAMP_STYLES.map(([label, style]) => {
    const code = style ? `<t:${unix}:${style}>` : `<t:${unix}>`;
    return `<div class="check-card" style="cursor:default">
      <span style="min-width:0;width:100%"><strong>${label}</strong><small>${code}</small></span>
      <button class="glass-button" data-stamp="${code.replaceAll('"', '&quot;')}" type="button" style="min-height:34px;padding:7px 11px">Copy</button>
    </div>`;
  }).join('');
  $$('#timestampList [data-stamp]').forEach((button) => button.addEventListener('click', () => copyText(button.dataset.stamp)));
}

function initClock() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  $('#timestampInput').value = now.toISOString().slice(0, 16);
  updateTimestamps();
}

function initLiquidHighlights() {
  $$('.glass-card').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', ((event.clientX - rect.left) / rect.width * 100) + '%');
      card.style.setProperty('--my', ((event.clientY - rect.top) / rect.height * 100) + '%');
    });
  });
}

renderPermissions();
updatePermissions();
decodeSnowflake();
initClock();
initLiquidHighlights();

$('#clientId').addEventListener('input', updatePermissions);
$('#guildId').addEventListener('input', updatePermissions);
$('#decodeButton').addEventListener('click', decodePermissions);
$('#decodePermissions').addEventListener('keydown', (event) => { if (event.key === 'Enter') decodePermissions(); });
$('#clearPermissions').addEventListener('click', () => { $$('#permissionGrid input').forEach((input) => { input.checked = false; }); updatePermissions(); });
$$('[data-preset]').forEach((button) => button.addEventListener('click', () => applyPreset(button.dataset.preset)));
$('#snowflakeInput').addEventListener('input', decodeSnowflake);
$('#timestampInput').addEventListener('input', updateTimestamps);
$('#timestampNow').addEventListener('click', initClock);
$$('[data-copy]').forEach((button) => button.addEventListener('click', () => copyText($('#' + button.dataset.copy).textContent.trim())));
