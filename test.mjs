// Serves a stand-in for App Store Connect that runs the real bookmarklet and drives it. Prints the results the page posts back.
// node test.mjs [port]; then open http://localhost:PORT/loop http://localhost:PORT/trio, /new, /follow, /followSecond, /followThird, /identifiers, /follow-identifiers, /followSecond-identifiers and /followThird-identifiers in the browser under test. Nothing here contacts Apple or GitHub.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
// Written out here, not taken from apps.mjs, so a wrong value there fails.
const expected = {
  loop: { name: 'Loop', fork: 'LoopWorkspace', bundle: 'com.ABCDE12345.loopkit.Loop', container: 'LoopWorkspace.xcworkspace', scheme: 'LoopWorkspace', minIOS: '17.6', variables: {} },
  trio: { name: 'Trio', fork: 'Trio', bundle: 'org.nightscout.ABCDE12345.trio', container: 'Trio.xcworkspace', scheme: 'Trio', minIOS: '17.6', variables: {} },
};
expected.loop.onlyPhones = true;
expected.new = { ...expected.loop, firstTime: true };
expected.follow = { name: 'LoopFollow', fork: 'LoopFollow', bundle: 'com.ABCDE12345.LoopFollow', container: 'LoopFollow.xcworkspace', scheme: 'LoopFollow', minIOS: '18.0', variables: {}, firstTime: true };
expected.followSecond = { name: 'LoopFollow_Second', fork: 'LoopFollow_Second', bundle: 'com.ABCDE12345.LoopFollow.Second', container: 'LoopFollow_Second.xcworkspace', scheme: 'LoopFollow', minIOS: '18.0', variables: {}, firstTime: true };
expected.followThird = { name: 'LoopFollow_Third', fork: 'LoopFollow_Third', bundle: 'com.ABCDE12345.LoopFollow.Third', container: 'LoopFollow_Third.xcworkspace', scheme: 'LoopFollow', minIOS: '18.0', variables: {}, firstTime: true };
// The page for Apple's developer site, and what each identifier must have there.
const developer = {
  identifiers: { mark: 'new', name: 'Loop', main: 'com.ABCDE12345.loopkit.Loop', group: 'group.com.ABCDE12345.loopkit.LoopGroup', needs: 'the App Group, Time Sensitive Notifications', caps: { '': 'APP_GROUPS,HEALTHKIT,NFC_TAG_READING,PUSH_NOTIFICATIONS,SIRIKIT,USERNOTIFICATIONS_TIMESENSITIVE', '.Loop-Intent-Extension': 'APP_GROUPS', '.statuswidget': 'APP_GROUPS', '.LoopWidgetExtension': 'APP_GROUPS', '.LoopWatch': '', '.LoopWatch.watchkitextension': 'HEALTHKIT,SIRIKIT' } },
  'follow-identifiers': { mark: 'follow', name: 'LoopFollow', main: 'com.ABCDE12345.LoopFollow', group: 'group.com.ABCDE12345.LoopFollow', needs: 'the App Group', caps: { '': 'APP_GROUPS,PUSH_NOTIFICATIONS', '.LoopFollowLAExtension': 'APP_GROUPS', '.LoopFollowNotificationService': 'APP_GROUPS', '.watchkitapp': 'APP_GROUPS', '.watchkitapp.widgets': 'APP_GROUPS' } },
  'followSecond-identifiers': { mark: 'followSecond', name: 'LoopFollow_Second', item: 'LoopFollowSecond', main: 'com.ABCDE12345.LoopFollow.Second', group: 'group.com.ABCDE12345.LoopFollow.Second', needs: 'the App Group', caps: { '': 'APP_GROUPS,PUSH_NOTIFICATIONS', '.LoopFollowLAExtension': 'APP_GROUPS', '.LoopFollowNotificationService': 'APP_GROUPS', '.watchkitapp': 'APP_GROUPS', '.watchkitapp.widgets': 'APP_GROUPS' } },
  'followThird-identifiers': { mark: 'followThird', name: 'LoopFollow_Third', item: 'LoopFollowThird', main: 'com.ABCDE12345.LoopFollow.Third', group: 'group.com.ABCDE12345.LoopFollow.Third', needs: 'the App Group', caps: { '': 'APP_GROUPS,PUSH_NOTIFICATIONS', '.LoopFollowLAExtension': 'APP_GROUPS', '.LoopFollowNotificationService': 'APP_GROUPS', '.watchkitapp': 'APP_GROUPS', '.watchkitapp.widgets': 'APP_GROUPS' } },
};
// The Loop page again, with automatic updates offered, which the published pages do not do yet.
expected.automatic = { ...expected.loop, automatic: true };
const source = key => key === 'automatic' ? readFileSync(new URL('bookmarklet-loop.txt', import.meta.url), 'utf8').replace(encodeURIComponent('AUTOMATIC = false'), encodeURIComponent('AUTOMATIC = true')) : readFileSync(new URL(`bookmarklet-${key}.txt`, import.meta.url), 'utf8');
const bookmark = key => source(key).replace("'appstoreconnect.apple.com'", "'localhost'").replace(encodeURIComponent("'appstoreconnect.apple.com'"), encodeURIComponent("'localhost'"));
// The same bookmark as on Apple's developer site: that host becomes this one instead.
const onDeveloperSite = key => readFileSync(new URL(`bookmarklet-${key}.txt`, import.meta.url), 'utf8').replaceAll(encodeURIComponent("'developer.apple.com'"), encodeURIComponent("'localhost'"));
function page(mark, app) {
  const calls = []; let mode = 'ok', failOnce = null, product = null, group = false, appMade = false, flow = {}, tester = false, unlisted = 0, groups = null, counter = 58, mac = true, vision = true, refuse = false;
  const T = '/ci/api/teams/t1', reply = (s, b) => new Response(b === undefined ? '' : JSON.stringify(b), { status: s });
  const real = window.fetch;
  // The page's own fetch hangs, as on Apple's page; the form must use the frame's.
  window.fetch = (url, o) => url === '/result' ? real(url, o) : new Promise(() => {});
  Object.defineProperty(HTMLIFrameElement.prototype, 'contentWindow', { get: () => ({ fetch: mock }) });
  const mock = async (url, o = {}) => {
    url = url.replace(location.origin, '');
    const m = o.method || 'GET', body = o.body && JSON.parse(o.body), p = url.replace(T, '');
    if (!url.startsWith('/')) out.push('FAIL contacted ' + url);
    if (m !== 'GET') calls.push({ m, p, body });
    if (failOnce && p.includes(failOnce)) { failOnce = null; return reply(500, 'boom'); }
    const person = (username, firstName) => ({ attributes: { username, firstName, lastName: 'B' } });
    if (url.startsWith('/iris/v1/users')) return reply(200, { data: [person('someone@example.com', 'A'), ...(mode === 'team' ? [person('other-someone@example.com', 'C')] : [])] });
    if (url === '/users/current/setup') return reply(200, { data: { email: 'Someone@example.com' } });
    const setting = (type, k, v) => ({ type, id: 's', attributes: { [k]: v } }), M = 'isOptedInToDistributeIosAppOnMacAppStore', V = 'isOptedInToDistributeIosAppToAppStoreOnVisionOs';
    if (m === 'PATCH' && refuse) return reply(403, { errors: [{ detail: 'no role' }] });
    if (m === 'PATCH' && url === '/iris/v1/macs/s') { mac = body.data.attributes[M]; return reply(200, { data: {} }); }
    if (m === 'PATCH' && url === '/iris/v1/visions/s') { vision = body.data.attributes[V]; return reply(200, { data: {} }); }
    if (m === 'PATCH' && url.startsWith('/iris/v1/betaGroups/')) { Object.assign(groups.find(g => g.id === body.data.id).attributes, body.data.attributes); return reply(200, { data: {} }); }
    if (url.startsWith('/iris/v1/apps/9?include=')) return reply(200, { data: { id: '9', relationships: { iosAppToMacAppStoreOptInSetting: { data: { type: 'macs', id: 's' } }, iosAppToAppStoreOnVisionOsOptInSetting: { data: { type: 'visions', id: 's' } } } }, included: [setting('macs', M, mac), setting('visions', V, vision)] });
    if (url.includes('/betaTesters?')) return reply(200, { data: tester ? [{}] : [] });
    if (url.startsWith('/iris/v1/betaGroups') && m === 'GET') return mode === 'nolookup' ? reply(403) : reply(200, { data: groups || group ? groups || [{ id: 'g1', attributes: { isInternalGroup: true, hasAccessToAllBuilds: true } }] : [{ attributes: { isInternalGroup: false } }] });
    if (url === '/iris/v1/betaGroups') { group = true; return reply(201, { data: { id: 'g1' } }); }
    if (url === '/iris/v1/betaTesters') { if (mode === 'notester') return reply(409, 'no'); tester = true; return reply(201, { data: {} }); }
    if (url === '/iris/v1/apps') {
      const name = body.included.find(i => i.type === 'appInfoLocalizations').attributes.name, no = detail => reply(409, { errors: [{ detail }] });
      if (name === 'Taken') return no('The name is already being used');
      if (mode === 'company' && !body.data.attributes.companyName) return no("Creation of apps for the platform(s) iOS is not available due to your provider's contract state.; You must provide a value for the attribute 'companyName'");
      appMade = true; return reply(201, { data: { id: '9' } });
    }
    if (url.startsWith('/iris/v1/')) return mode === 'nolookup' ? reply(403) : reply(200, { data: url.includes('/apps?') ? [{ id: '9', attributes: { bundleId: app.bundle } }] : ['9', '57', '12.1'].map(version => ({ attributes: { version } })) });
    if (mode === 'signedout') return reply(401);
    if (url === '/ci/api/teams-v2') return reply(200, [{ id: 't1', name: 'Test', wwdr_team_id: 'ABCDE12345', links: { scm_setup_link: 'https://example.com/connect' } }]);
    if (p.startsWith('/apps/find') && appMade && unlisted-- > 0) return reply(404);
    if (p.startsWith('/apps/find')) return ['noapp', 'company'].includes(mode) && !appMade ? reply(404) : reply(200, { name: app.name + ' ABC', primary_locale: 'en-US', sku: 'S' });
    if (p.startsWith('/products-v5')) return reply(200, { items: ['exists', 'otherflow', 'halfway'].includes(mode) || product?.linked ? [{ id: 'p9', name: app.name, app_id: '1', bundle_id: app.bundle }] : product ? [{ id: 'abc-0', name: app.name }] : [] });
    if (p === '/setup-flow/scm-repositories') return reply(200, ['noconnect', 'nolink'].includes(mode) ? [] : [{ repo_handle: { h: 1 } }]);
    if (p.startsWith('/setup-flow/scm-providers?')) return /[?&]redirectAfterSuccessUri=https/.test(url) && new URL(url, 'https://x').searchParams.get('git_clone_url') === `https://github.com/me/${app.fork}.git` ? reply(200, { state: 'x', web_url: mode === 'nolink' ? null : 'https://example.com/repo-connect' }) : reply(400);
    if (p === '/onboarding-preflight-v2') return reply(200, { issues: mode === 'issues' ? ['bad'] : [] });
    if (p === '/onboard-target') { product = {}; return reply(200, { onboard_result: { target_id: 'abc-0' } }); }
    if (p.endsWith('/repos-v2')) return reply(200, { primary_repos: [{ repo: { id: 'r1' } }] });
    if (p === '/configuration-options-v9') return reply(200, { default_xcode_version: 'x', default_macos_version: 'm', default_timezone: { id: 'UTC' } });
    if (m === 'GET' && p.includes('/workflows-v15/')) return mode === 'otherflow' ? reply(404) : reply(200, mode === 'halfway' && !flow.actions ? { content: { actions: [{ action_type: 'build' }] } } : { id: 'w', metadata: {}, content: flow });
    if (m === 'PUT' && p.includes('/workflows-v15/')) { flow = body; return reply(200); }
    if (m === 'GET' && p.endsWith('/next-build-number')) return reply(200, { next_build_number: counter });
    if (p.includes('/next-build-number') && !(Number(p.split('=')[1]) > 1)) return reply(400, { message: 'The build number must be greater than 1.' });
    if (p.endsWith('/distribution-setup') && ['noapp', 'company'].includes(mode) && !appMade) return reply(409, { message: 'Cannot register the product' });
    if (p.endsWith('/distribution-setup')) { product.linked = true; return reply(200); }
    return reply(200);
  };
  const wait = ms => new Promise(r => setTimeout(r, ms)), $ = () => document.getElementById('loop-xcc');
  const buttons = () => [...$().querySelectorAll('button')], text = () => $().querySelector('[style*="overflow-wrap"]').innerText;
  const open = async () => { location.href = mark; for (let i = 0; i < 40 && !($() && !buttons()[0].disabled); i++) await wait(50); await wait(100); };
  const fill = (r = 'me/' + app.fork, n = '') => { const f = $().querySelectorAll('input'); f[0].value = r; f[2].value = n; f.forEach(e => e.dispatchEvent(new Event('input'))); };
  const click = async i => { buttons()[i].click(); await wait(250); };
  const out = [], ok = (name, pass) => out.push((pass ? 'pass ' : 'FAIL ') + name);
  const made = () => calls.filter(c => c.m !== 'PATCH' && !/scm-repositories|preflight/.test(c.p)), turned = () => calls.filter(c => c.m === 'PATCH');
  // A workflow made before the form connected TestFlight groups, with settings the form does not know.
  const old = () => ({ name: 'TestFlight', actions: [{ id: 'a1', action_type: 'archive' }], post_actions: [], start_conditions: { manual: {} }, environment_variables: [{ id: 'v' }], future: { x: 1 } });
  const G = (id, all = true, inside = true) => ({ id, attributes: { isInternalGroup: inside, hasAccessToAllBuilds: all } }), sent = () => flow.post_actions?.[0]?.deployment_config?.testflight_deployment_ids?.beta_group_ids?.join();
  const scenario = async m => { mode = m; calls.length = 0; product = null; group = appMade = tester = false; groups = null; flow = m === 'exists' ? old() : {}; failOnce = null; $()?.remove(); await open(); };
  (async () => {
    try {
      await scenario('ok'); fill(); await click(0);
      ok('check creates nothing', made().length === 0 && /Nothing has been created/.test(text()) && !buttons()[1].hidden);
      fill('me/Other'); ok('editing after check hides set up', buttons()[1].hidden);
      fill(); await click(0); await click(1);
      const c = made();
      ok('order', c.map(x => x.p.split('?')[0]).join() === '/onboard-target,/products/abc-0/workflows-v15/abc-1,/targets/abc-0/distribution-setup,/products/abc-0/next-build-number,/products/abc-0/workflows-v15/abc-1');
      ok('build then archive', c[1]?.body.actions[0].action_type === 'build' && c[4]?.body.actions[0].action_type === 'archive' && c[4].body.actions[0].archive_config.distribution_type === 'testFlightInternalOnly');
      ok('only starts by hand', [c[1], c[4]].every(x => Object.keys(x.body.start_conditions).join() === 'manual')); ok('no build until asked', !c.some(x => x.p.includes('/builds/')) && !buttons()[3].hidden); ok('next build number 58', /next_build_number=58$/.test(c[3]?.p)); ok('done', /Done\./.test(text()));
      ok('product values', c[0]?.body.project_name === app.name && c[0].body.target_name === app.name && c[0].body.deployment_target === app.minIOS && c[2]?.body.bundle_id === app.bundle && c[2].body.app_name === app.name + ' ABC');
      ok('workflow values', [c[1], c[4]].every(x => x.body.container_file_path === app.container && x.body.actions[0].scheme === app.scheme));
      ok('workflow variables', [c[1], c[4]].every(x => x.body.environment_variables.every(v => /^[0-9a-f-]{36}$/.test(v.id)) && JSON.stringify(Object.fromEntries(x.body.environment_variables.map(v => [v.name, v.value.plaintext]))) === JSON.stringify(app.variables)));
      ok('names the app', $().querySelector('h2').textContent === 'Set up Xcode Cloud for ' + app.name);
      await scenario('ok'); fill('me'); await click(0); ok('username alone means the usual fork', calls.some(x => x.body.git_remote_url === `https://github.com/me/${app.fork}.git`));
      for (const [m, re] of [['noapp', app.firstTime ? new RegExp(`You have no ${app.name} app yet`) : /There is no app/], ['otherflow', /set up some other way/], ['issues', /Apple refuses/], ['noconnect', /Connect GitHub/]]) {
        await scenario(m); fill(); await click(0); ok(m, re.test(text()) && made().length === 0 && buttons()[1].hidden);
      }
      await scenario('exists'); fill(); await click(0);
      ok('already set up offers a build', /already set up/.test(text()) && made().length === 0 && buttons()[1].hidden && !buttons()[3].hidden);
      ok('links to the script in the fork', $().querySelector('a')?.href === `https://github.com/me/${app.fork}/blob/main/ci_scripts/ci_post_clone.sh`);
      await click(3); ok('starts one build', made().length === 1 && made()[0].m === 'PUT' && /^\/products\/p9\/builds\/[0-9a-f-]{36}$/.test(made()[0].p) && made()[0].body.workflowID === 'p0' && made()[0].body.branchName === 'main' && /Build started/.test(text()) && buttons()[3].hidden);
      const look = async g => { await scenario('exists'); tester = true; groups = g; fill(); await click(0); };
      await look([G('g1'), G('out', false, false), G('few', false)]); ok('check says the group is missing, changes nothing', /do not go to your TestFlight group/.test(text()) && made().length === 0 && !buttons()[4].hidden);
      await click(4); const { post_actions: [post, ...more], ...rest } = flow, { post_actions, ...was } = old();
      ok('sends builds to the group that gets every build', made().length === 1 && !more.length && sent() === 'g1' && post.type === 'testFlight_internal' && post.deployment_config.archive_action_id === 'a1' && /^[0-9a-f-]{36}$/.test(post.id) && Array.isArray(post.deployment_config.testflight_deployment_ids.beta_tester_ids));
      ok('keeps the rest of the workflow', JSON.stringify(rest) === JSON.stringify(was)); ok('then offers a build', !buttons()[3].hidden && buttons()[4].hidden);
      calls.length = 0; await click(0); ok('a connected group needs nothing', /your group gets every build/.test(text()) && buttons()[4].hidden && made().length === 0);
      groups.push(G('g2')); flow.post_actions.unshift({ id: 'n', type: 'notify' }); flow.post_actions[1].deployment_config.testflight_deployment_ids.beta_tester_ids = ['t']; await click(0); await click(4);
      const both = flow.post_actions[1].deployment_config.testflight_deployment_ids; ok('adds a group, keeps the others', flow.post_actions.length === 2 && flow.post_actions[0].id === 'n' && both.beta_group_ids.join() === 'g1,g2' && both.beta_tester_ids.join() === 't');
      await look([G('only', false)]); await click(4); ok('uses the only group', sent() === 'only');
      await look([G('a', false), G('b', false)]); ok('never picks between groups', /add the build there/.test(text()) && buttons()[4].hidden && made().length === 0 && !buttons()[3].hidden);
      await look([G('g1')]); failOnce = 'workflows-v15'; await click(4); ok('explains adding a build by hand', /HTTP 500/.test(text()) && /add the build there/.test(text()) && !flow.post_actions.length && !buttons()[3].hidden);
      await scenario('ok'); tester = true; groups = [G('g1')]; fill(); await click(0); await click(1); ok('a new setup connects the group', /your group gets every build/.test(text()) && sent() === 'g1' && flow.actions[0].id === flow.post_actions[0].deployment_config.archive_action_id);
      const go = async (script, b = 'main') => { window.SHORTCUT = { name: 'me', branch: b, script }; await scenario('exists'); tester = true; groups = [G('g1')]; await click(0); }, NEW = '#!/bin/sh\nLOOP_AUTO_UPDATE\nLOOP_AUTO_UPDATE';
      await go(NEW);
      if (!app.automatic) ok('does not offer automatic updates', buttons()[5].hidden && !/Automatic updates/.test(text()));
      else {
        ok('offers automatic updates, changes nothing', /Automatic updates: off/.test(text()) && /Turn on/.test(buttons()[5].textContent) && !buttons()[5].hidden && made().length === 0);
        counter = 20; const before = JSON.stringify(flow); await click(5); counter = 58; const w = flow.start_conditions.scheduled_branch, vars = flow.environment_variables;
        ok('builds that branch weekly', w.source.patterns.map(p => p.pattern + p.is_prefix).join() === 'mainfalse' && !w.source.is_all_match && w.schedule.frequency === 'weekly' && w.schedule.schedule.days.join() === 'sunday' && w.schedule.schedule.timezone.id === 'UTC');
        ok('every build uses the latest', vars.length === 2 && vars[0].id === 'v' && vars[1].name === 'LOOP_AUTO_UPDATE' && vars[1].value.plaintext === '1' && /^[0-9a-f-]{36}$/.test(vars[1].id));
        const { start_conditions: { scheduled_branch, ...starts }, environment_variables, ...rest } = flow, { start_conditions, environment_variables: v0, ...was } = old();
        ok('keeps the rest', JSON.stringify([starts, rest]) === JSON.stringify([start_conditions, was]) && made().length === 2); ok('raises the build number first', /next_build_number=58$/.test(made()[0].p)); ok('says who gets it', /every phone that uses your TestFlight/.test(text()));
        calls.length = 0; await click(0); ok('sees that they are on', /Automatic updates: on/.test(text()) && /Turn off/.test(buttons()[5].textContent) && made().length === 0);
        await click(5); ok('turns them off again, and warns', JSON.stringify(flow) === before && /may be older/.test(text()));
        flow.start_conditions.scheduled_branch = { mine: 1 }; const own = JSON.stringify(flow); await click(0); await click(5); ok("leaves someone's own schedule alone", /did not set up/.test(text()) && JSON.stringify(flow) === own);
        await go('#!/bin/sh'); ok('needs the new build script', buttons()[5].hidden && /older build script/.test(text()) && !buttons()[3].hidden);
        await go(NEW, 'dev'); await click(5); ok('works for dev', flow.start_conditions.scheduled_branch.source.patterns[0].pattern === 'dev');
        await go(NEW, 'mine'); ok('not offered for other branches', buttons()[5].hidden && !/Automatic updates/.test(text()));
        const fresh = async (script, b) => { window.SHORTCUT = { name: 'me', branch: b, script }; await scenario('ok'); tester = true; groups = [G('g1')]; await click(0); }, isOn = () => flow.start_conditions.scheduled_branch?.source.patterns[0].pattern + flow.environment_variables.filter(v => v.name === 'LOOP_AUTO_UPDATE').length;
        await fresh(NEW, 'main'); ok('says a new setup will have them on', /Automatic updates will be on/.test(text()) && made().length === 0);
        await click(1); ok('a new setup has them on', isOn() === 'main1' && sent() === 'g1' && /Automatic updates: on/.test(text()) && /every phone that uses your TestFlight/.test(text()) && /Turn off/.test(buttons()[5].textContent) && !buttons()[3].hidden && !made().some(x => x.p.includes('/builds/')));
        await click(5); ok('and can turn them off', !flow.start_conditions.scheduled_branch && !flow.environment_variables.some(v => v.name === 'LOOP_AUTO_UPDATE') && sent() === 'g1');
        await fresh(NEW, 'dev'); await click(1); ok('also for dev', isOn() === 'dev1');
        for (const [script, b] of [['#!/bin/sh', 'main'], [NEW, 'mine']]) { await fresh(script, b); const quiet = !/will be on/.test(text()); await click(1); ok(`sets up without them: ${b}, ${script.length > 9 ? 'new' : 'old'} script`, quiet && /Done\./.test(text()) && !flow.start_conditions.scheduled_branch && !buttons()[3].hidden); }
        delete window.SHORTCUT; await scenario('exists'); fill(); await click(0); ok('the bookmark explains', buttons()[5].hidden && /with the shortcut/.test(text()));
      }
      delete window.SHORTCUT;
      const macVision = { iosBuildsAvailableForAppleSiliconMac: true, iosBuildsAvailableForAppleVision: true }, phone = async () => { mac = vision = true; await scenario('ok'); tester = true; groups = [G('g1'), G('g2', false)]; Object.assign(groups[0].attributes, macVision); fill(); await click(0); };
      await phone(); ok('check leaves Mac and Vision Pro alone', turned().length === 0); await click(1); const g = groups[0].attributes;
      if (app.onlyPhones) {
        ok('turns off Mac and Vision Pro', !mac && !vision && !g.iosBuildsAvailableForAppleSiliconMac && !g.iosBuildsAvailableForAppleVision && g.hasAccessToAllBuilds && turned().length === 3 && /only for iPhone/.test(text()));
        await phone(); mac = false; delete groups[0].attributes.iosBuildsAvailableForAppleVision; await click(1); ok('changes only what is on', turned().map(c => c.p).sort().join() === '/iris/v1/betaGroups/g1,/iris/v1/visions/s');
        await phone(); refuse = true; await click(1); refuse = false; ok('setup finishes if Apple refuses that', /Done\./.test(text()) && /You can ignore this/.test(text()) && !buttons()[3].hidden);
      } else ok('leaves Mac and Vision Pro to other apps', turned().length === 0 && mac && vision && /Done\./.test(text()));
      await scenario('halfway'); fill(); await click(0); ok('notices a half-finished setup', /stopped halfway/.test(text()) && made().length === 0 && !buttons()[1].hidden && buttons()[3].hidden);
      await click(1); ok('finishes it without linking again', /Done\./.test(text()) && flow.actions[0].action_type === 'archive' && !made().some(x => /onboard-target|distribution-setup|builds/.test(x.p)));
      for (const [script, name, re] of [['#!/bin/sh', 'me', /found in your fork/], ['Not Found', 'me', /has no build script/], ['Not Found', 'other', /^(?!.*build script)/is], ['', 'me', /^(?!.*build script)/is]]) {
        window.SHORTCUT = { name, branch: 'main', script }; await scenario('exists'); const filled = $().querySelector('input').value === name; fill(); await click(0);
        ok(`shortcut: ${script || 'no answer'}, ${name}`, filled && re.test(text()) && buttons()[3].hidden === /has no/.test(re.source) && !!$().querySelector('a') === !/found|has no/.test(re.source));
      }
      delete window.SHORTCUT;
      await scenario('nolookup'); fill(); await click(0);
      ok('asks for the build number if the lookup fails', /Could not look up/.test(text()) && $().querySelectorAll('label')[3].style.display === 'block' && made().length === 0);
      fill(undefined, '0'); await click(0); await click(1); ok('leaves a first build number alone', !made().some(x => /next_build_number/.test(x.p)) && /Done\./.test(text()));
      await scenario('nolookup'); fill(); await click(0); fill(undefined, '80'); await click(0); await click(1); ok('uses the number entered', made().some(x => /next_build_number=81$/.test(x.p)) && /Done\./.test(text()));
      await scenario('noconnect'); fill(); await click(0);
      ok('connect link', /username above is right/.test(text()) && $().querySelector('a')?.href === 'https://example.com/repo-connect');
      await scenario('nolink'); fill(); await click(0); ok('no connect link', /gave no link/.test(text()) && !$().querySelector('a'));
      await scenario('signedout'); ok('signedout', /signed out/.test(text()));
      await scenario('ok'); fill('not a name'); await click(0); ok('bad fork name', /GitHub username/.test(text()) && calls.length === 0);
      for (const step of ['workflows-v15', 'distribution-setup', 'next-build-number']) {
        await scenario('ok'); fill(); await click(0); failOnce = step; await click(1);
        const stopped = /HTTP 500/.test(text()) && /Check again/.test(text()); await click(0); await click(1);
        ok('continues after ' + step + ' fails', stopped && /Done\./.test(text()) && made().filter(x => x.p === '/onboard-target').length === 1);
      }
      if (app.firstTime) {
        const name = v => { const e = $().querySelectorAll('input')[3]; if (v) { e.value = v; e.dispatchEvent(new Event('input')); } return e.value; };
        const group = () => calls.filter(c => /beta/.test(c.p));
        await scenario('noapp'); fill(); await click(0); ok('suggests an app name', name() === app.name + ' ABCDE12345' && $().querySelectorAll('label')[4].style.display === 'block');
        await click(0); ok('check still creates nothing', made().length === 0 && text().includes(`will be created as ${app.name} ABCDE12345`) && !buttons()[1].hidden);
        await click(1); const d = made().find(x => x.p.endsWith('/distribution-setup'))?.body;
        ok('creates the app', d?.app_name === app.name + ' ABCDE12345' && d.bundle_id === app.bundle && d.sku && d.primary_locale === 'en-US' && made()[0].p === '/iris/v1/apps' && made()[0].body.data.attributes.bundleId === app.bundle && /App: created/.test(text()) && !made().some(x => /next_build_number/.test(x.p)) && flow.actions[0].action_type === 'archive' && /Done\./.test(text()));
        ok('offers TestFlight, does not do it', !buttons()[2].hidden && !buttons()[3].hidden && group().length === 0);
        await click(2); ok('and connects the new group', sent() === 'g1'); ok('adds only this person', group().length === 2 && group()[0].body.data.attributes.isInternalGroup && group()[0].body.data.relationships.app.data.id === '9' && group()[1].body.data.attributes.email === 'someone@example.com' && /you are in the group/.test(text()) && !buttons()[3].hidden && buttons()[2].hidden);
        await click(0); ok('group is offered once', buttons()[2].hidden && !buttons()[3].hidden);
        await scenario('noapp'); fill(); await click(0); await click(0); unlisted = 1; await click(1); await wait(3500); ok('waits for Apple to list the app', /App: created/.test(text()) && /Done\./.test(text()) && made().filter(x => x.p === '/iris/v1/apps').length === 1); unlisted = 0;
        await scenario('noapp'); fill(); await click(0); name('Taken'); await click(0); await click(1); ok('name taken', /name is already being used/.test(text()) && !made().some(x => x.p === '/onboard-target'));
        name('Free'); await click(0); await click(1); ok('another name continues', /Done\./.test(text()) && made().filter(x => x.p === '/onboard-target').length === 1);
        await scenario('company'); fill(); await click(0); await click(0); await click(1);
        ok('links to the agreement', /accept an agreement/.test(text()) && $().querySelector('a')?.href === 'https://localhost/business');
        ok('asks for a company name', /companyName/.test(text()) && $().querySelectorAll('label')[5].style.display === 'block' && $().querySelectorAll('input')[4].value === 'Test');
        await click(0); await click(1); ok('company name continues', /Done\./.test(text()) && calls.filter(x => x.p === '/iris/v1/apps').at(-1).body.data.attributes.companyName === 'Test');
        await scenario('exists'); mode = 'notester'; product = { linked: true }; fill(); await click(0); await click(2); ok('explains adding yourself by hand', /by hand/.test(text()) && !buttons()[3].hidden);
        mode = 'exists'; await click(0); await click(2); ok('an empty group is used, not made again', /you are in the group/.test(text()) && group().filter(x => x.p === '/iris/v1/betaGroups').length === 1);
        await scenario('exists'); fill(); await click(0); mode = 'team'; await click(2); ok('finds the signed-in person on a team', group().at(-1).body.data.attributes.email === 'someone@example.com');
      } else { await scenario('exists'); fill(); await click(0); ok('never touches TestFlight groups', buttons()[2].hidden && !/Nobody is in TestFlight/.test(text())); }
      await scenario('ok'); fill(); await click(0);
    } catch (e) { out.push('FAIL ' + e.stack); }
    fetch('/result', { method: 'POST', body: app.name + ', ' + navigator.userAgent + '\n' + out.join('\n') + '\n' + (document.documentElement.scrollWidth <= innerWidth ? 'pass' : 'FAIL') + ' fits width ' + innerWidth });
  })();
}
// Stand-in for Apple's developer site: refuses changes without the latest token, as Apple does.
function devPage(mark, app) {
  const out = [], ok = (name, pass) => out.push((pass ? 'pass ' : 'FAIL ') + name), T = 'ABCDE12345', main = app.main, count = Object.keys(app.caps).length, isReady = () => text().includes(`ready for ${app.name}.`);
  let ids, groups, writes, failOnce, signedOut, n = 0, token = '0';
  const reply = (s, b) => { token = String(++n); return new Response(b === undefined ? null : JSON.stringify(b), { status: s, headers: { csrf: token, csrf_ts: 't' + token } }); };
  const real = window.fetch; window.alert = m => out.push('FAIL alert ' + m);
  const mock = async (url, o) => {
    const p = url.replace(location.origin + '/services-account', ''), type = o.headers['Content-Type'], how = o.headers['X-HTTP-Method-Override'] || o.method;
    if (!url.startsWith(location.origin + '/services-account/')) out.push('FAIL contacted ' + url);
    if (signedOut) return reply(401);
    const f = /form/.test(type) ? Object.fromEntries(new URLSearchParams(o.body)) : JSON.parse(o.body);
    if (p.endsWith('listTeams.action')) return reply(200, { resultCode: 0, teams: [{ teamId: T, name: 'Test' }] });
    if (p.endsWith('listApplicationGroups.action')) return reply(200, { resultCode: 0, applicationGroupList: groups });
    if (how === 'GET' && p === '/v1/bundleIds') return reply(200, { data: ids.map(i => ({ id: i.id, attributes: { identifier: i.identifier } })) });
    const one = ids.find(i => p === '/v1/bundleIds/' + i.id);
    if (how === 'GET') return reply(200, { data: { id: one.id, attributes: { identifier: one.identifier, name: one.name, permissions: { x: 1 }, '~x': 1 } }, included: Object.entries(one.caps).map(([id, g]) => ({ type: 'bundleIdCapabilities', attributes: { enabled: true }, relationships: { capability: { data: { id } }, ...(g.length && { appGroups: { data: g.map(id => ({ type: 'appGroups', id })) } }) } })) });
    writes.push({ how, p, f });
    if (o.headers.csrf !== token) { out.push('FAIL old token for ' + p); return reply(403); }
    if (failOnce === how) { failOnce = null; return reply(500, 'boom'); }
    if (p.endsWith('addApplicationGroup.action')) { if (f.name === '' ) return reply(200, { resultCode: 35, userString: 'bad' }); groups.push({ identifier: f.identifier, name: f.name, applicationGroup: 'G' + groups.length }); return reply(200, { resultCode: 0 }); }
    if (how === 'POST' && p === '/v1/bundleIds') { const a = f.data.attributes; if (f.teamId || a.platform !== 'IOS' || a.teamId !== T) out.push('FAIL create body'); ids.push({ id: 'I' + ids.length, identifier: a.identifier, name: a.name, caps: { IN_APP_PURCHASE: [] } }); return reply(201, {}); }
    if (how === 'PATCH') { const a = f.data.attributes; if (a.permissions || a['~x'] || a.name !== one.name || a.teamId !== T) out.push('FAIL patch body'); for (const c of f.data.relationships.bundleIdCapabilities.data) one.caps[c.relationships.capability.data.id] = (c.relationships.appGroups?.data || []).map(g => g.id); return reply(200, {}); }
    out.push('FAIL unexpected ' + how + ' ' + p); return reply(400);
  };
  Object.defineProperty(HTMLIFrameElement.prototype, 'contentWindow', { get: () => ({ fetch: mock }) });
  const wait = ms => new Promise(r => setTimeout(r, ms)), $ = () => document.getElementById('loop-ids'), b = () => $().querySelectorAll('button'), text = () => $().querySelector('[style*="overflow-wrap"]').innerText;
  const start = async (i = [], g = []) => { ids = i; groups = g; writes = []; failOnce = null; $()?.remove(); location.href = mark; for (let k = 0; k < 40 && !($() && !b()[0].disabled); k++) await wait(50); };
  const click = async i => { b()[i].click(); await wait(300); };
  (async () => {
    try {
      signedOut = false; await start(); ok('App Store Connect form stays away', !document.getElementById('loop-xcc'));
      await click(0); ok('check creates nothing', writes.length === 0 && (text().match(/missing/g) || []).length === count + 1 && !b()[1].hidden);
      await click(1); const caps = s => Object.keys(ids.find(i => i.identifier === main + s).caps).filter(c => c !== 'IN_APP_PURCHASE').sort().join();
      ok('App Group', groups.length === 1 && groups[0].identifier === app.group);
      ok('every identifier', ids.length === count && Object.entries(app.caps).every(([s, c]) => caps(s) === c));
      ok('linked to the App Group', ids.every(i => !i.caps.APP_GROUPS || i.caps.APP_GROUPS.join() === 'G0')); ok('says what is next', text().includes(`ready for ${app.name}. Next, open App Store Connect`));
      const before = writes.length; await click(0); ok('a second check finds nothing to do', isReady() && b()[1].hidden && writes.length === before);
      const mine = { id: 'X1', identifier: main, name: 'My own name', caps: { APP_GROUPS: ['OTHER'], HEALTHKIT: [], SIRIKIT: [], PUSH_NOTIFICATIONS: [], NFC_TAG_READING: [], ICLOUD: [] } }, stranger = { id: 'X2', identifier: 'com.other.app', name: 'Other', caps: {} };
      await start([mine, stranger], [{ identifier: 'group.other', applicationGroup: 'OTHER' }]); await click(0); ok('names what is missing', text().split('\n').some(l => l.trim() === `${app.item || app.name}: needs ${app.needs}`)); await click(1);
      ok('adds to an existing identifier and keeps the rest', mine.caps.APP_GROUPS.join() === 'OTHER,G1' && app.caps[''].split(',').every(c => c in mine.caps) && 'ICLOUD' in mine.caps && mine.name === 'My own name' && ids.length === count + 1);
      ok('leaves other apps alone', !Object.keys(stranger.caps).length && !writes.some(w => w.p.includes('X2') || w.how === 'DELETE' || /delete/i.test(w.p)));
      for (const how of ['POST', 'PATCH']) { await start(); await click(0); failOnce = how; await click(1); const stopped = /Stopped.*HTTP 500/.test(text()); await click(0); await click(1); ok(`continues after ${how} fails`, stopped && ids.length === count && groups.length === 1 && isReady()); }
      signedOut = true; await start(); ok('signed out', /signed out/.test(text()) && !/Check again/.test(text()));
      signedOut = false; await start(); await click(0);
    } catch (e) { out.push('FAIL ' + e.stack); }
    real('/result', { method: 'POST', body: `Apple's developer site for ${app.name}, ` + navigator.userAgent + '\n' + out.join('\n') + '\n' + (document.documentElement.scrollWidth <= innerWidth ? 'pass' : 'FAIL') + ' fits width ' + innerWidth });
  })();
}
const devHtml = key => `<!DOCTYPE html><meta name="viewport" content="width=device-width, initial-scale=1"><title>t</title><body><script>(${devPage})(${JSON.stringify(onDeveloperSite(developer[key].mark)).replace(/</g, '\\u003c')}, ${JSON.stringify(developer[key])})</script>`;
const html = key => `<!DOCTYPE html><meta name="viewport" content="width=device-width, initial-scale=1"><title>t</title><body><script>(${page})(${JSON.stringify(bookmark(key)).replace(/</g, '\\u003c')}, ${JSON.stringify(expected[key])})</script>`;
createServer((q, s) => {
  if (q.url === '/result') { let b = ''; q.on('data', d => b += d).on('end', () => { console.log(b + '\n'); s.end(); }); return; }
  const key = q.url.slice(1); s.setHeader('content-type', 'text/html; charset=utf-8');
  s.end(developer[key] ? devHtml(key) : expected[key] ? html(key) : [...Object.keys(expected), ...Object.keys(developer)].map(k => `<p><a href="/${k}">${k}</a>`).join(''));
}).listen(Number(process.argv[2] || 8765), 'localhost');
