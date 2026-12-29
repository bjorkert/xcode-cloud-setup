// What differs between the apps. form.js, page.html and shortcut.py are shared; {{name}} in them becomes the value here.
export const apps = {
  loop: {
    automatic: 'false', // 'true' once LoopWorkspace's main and dev have LOOP_AUTO_UPDATE
    onlyPhones: 'true', folder: '', firstTime: 'false', name: 'Loop', fork: 'LoopWorkspace', upstream: 'LoopKit/LoopWorkspace',
    container: 'LoopWorkspace.xcworkspace', scheme: 'LoopWorkspace', minIOS: '17.6', bundle: 'com.${team.wwdr_team_id}.loopkit.Loop',
    variables: '[]',
    noScript: 'Make sure the username and branch are right. If they are, sync your fork.',
    buildTime: 'It takes 15 to 40 minutes, then appears in TestFlight.',
    notice: '',
    pageNoScript: 'sync your fork as in step 1, then run the shortcut again.',
    pageBuildTime: 'After 15 to 40 minutes, Loop appears in TestFlight.',
    githubBuild: 'Then turn off your GitHub build, which can run by itself on Sundays.',
    otherApp: 'Do you use Trio? See <a href="trio/">Build Trio with Xcode Cloud</a>.',
  },
  trio: {
    folder: 'trio/', automatic: 'false', onlyPhones: 'false', firstTime: 'false', name: 'Trio', fork: 'Trio', upstream: 'nightscout/Trio',
    container: 'Trio.xcworkspace', scheme: 'Trio', minIOS: '17.6', bundle: 'org.nightscout.${team.wwdr_team_id}.trio',
    variables: '[]',
    noScript: 'Trio may not have one yet: see the top of the guide. If it does, make sure the username and branch are right, and sync your fork.',
    buildTime: 'When it finishes, it appears in TestFlight.',
    notice: `<div class="notice">
<p><b>For now, this works only with Trio's dev branch</b>, the development version. Xcode Cloud needs a build script that Trio <a href="https://github.com/nightscout/Trio/pull/1914">added to <b>dev</b></a> on December 28, 2026. It isn't in <b>main</b>, the released version, yet.</p>
<p>If you use <b>main</b>, keep building Trio the way you do now, and come back later. If you choose <b>main</b> in the shortcut, the form stops when you tap <b>Check</b>, and says GitHub has no build script. The bookmark near the end of this page can't look for the script, so it wouldn't stop.</p>
<p>If you use <b>dev</b>, sync that branch of your fork first, as in step 1. Then choose <b>dev</b> in the shortcut.</p>
<p>Nobody has told us yet that they set up Trio with this page on a real Apple account. If you do, tell us how it went.</p>
</div>
`,
    pageNoScript: 'look at the top of this page first. If Trio has the script by then, sync your fork as in step 1 and run the shortcut again.',
    pageBuildTime: 'When the build finishes, Trio appears in TestFlight.',
    githubBuild: 'Then turn off your GitHub build.',
    otherApp: 'Do you use Loop? See <a href="../">Build Loop with Xcode Cloud</a>.',
  },
};
// Loop for people who have never built it: identifiers.js runs first, on Apple's developer site. Separate until it has been tried on a new account.
apps.new = {
  ...apps.loop, folder: 'new/', page: 'page-new.html', shortcut: 'Set Up New Loop', firstTime: 'true', firstTitle: 'Build Loop for the first time',
  firstNotice: '<p><b>This is an early test.</b> We have finished it on one new Apple account so far, and Loop reached TestFlight. If a step stops, tell us which one and what it said.</p>',
  firstWho: '<p><b>This is for you if</b> you have never built Loop. If Loop is already in your TestFlight, use <a href="../">the other guide</a>.</p>',
  firstBefore: '<p><b>Before you start using Loop</b>, read <a href="https://loopkit.github.io/loopdocs/">LoopDocs</a>, and have another way to manage your diabetes ready.</p>',
  noScript: 'Make sure the username and branch are right, and that you have forked LoopWorkspace.',
  groupName: 'Loop App Group', group: 'group.com.${team}.loopkit.LoopGroup', identifierPrefix: 'com.${team}.loopkit.Loop',
  // The same as the "identifiers" lane in LoopWorkspace's Fastfile, plus Time Sensitive Notifications, which LoopDocs has people add by hand.
  identifiers: JSON.stringify([
    { name: 'Loop', suffix: '', capabilities: ['APP_GROUPS', 'HEALTHKIT', 'PUSH_NOTIFICATIONS', 'SIRIKIT', 'NFC_TAG_READING', 'USERNOTIFICATIONS_TIMESENSITIVE'] },
    { name: 'Loop Intent Extension', suffix: '.Loop-Intent-Extension', capabilities: ['APP_GROUPS'] },
    { name: 'Loop Status Extension', suffix: '.statuswidget', capabilities: ['APP_GROUPS'] },
    { name: 'WatchApp', suffix: '.LoopWatch', capabilities: [] },
    { name: 'WatchApp Extension', suffix: '.LoopWatch.watchkitextension', capabilities: ['HEALTHKIT', 'SIRIKIT'] },
    { name: 'Loop Widget Extension', suffix: '.LoopWidgetExtension', capabilities: ['APP_GROUPS'] },
  ]),
  capabilityNames: JSON.stringify({ APP_GROUPS: 'the App Group', HEALTHKIT: 'HealthKit', PUSH_NOTIFICATIONS: 'Push Notifications', SIRIKIT: 'Siri', NFC_TAG_READING: 'NFC', USERNOTIFICATIONS_TIMESENSITIVE: 'Time Sensitive Notifications' }),
};
// For people who already have the app: which steps to skip, and what looks different in the rest.
const already = (name, branch) => `<div class="notice">
<p><b>Is ${name} already in your TestFlight?</b> Then you have both accounts and your copy on GitHub, so you can skip steps 1 and 2:</p>
<ol><li>Open your copy of ${name} on GitHub, ${branch ? `choose the ${branch} branch, ` : ''}tap <b>Sync fork</b>, then <b>Update branch</b>.</li>
<li>Continue from <a href="#add">step 3</a>, and do all the steps after it. Step 4 adds only what your Apple account is missing.</li>
<li>In step 5, the form finds the app you have, so it doesn't ask for a name. If you don't see <b>Add me to TestFlight</b>, you are already in the group and can go on to <b>Start a build</b>.</li></ol>
<p>The new build updates the app you have.</p>
</div>`;
// LoopFollow, for new and existing builders alike: only what is missing is added. Its build script is in loopandlearn/LoopFollow#898.
apps.follow = {
  folder: 'loopfollow/', automatic: 'false', onlyPhones: 'false', page: 'page-new.html', shortcut: 'Set Up New LoopFollow', firstTime: 'true', name: 'LoopFollow', fork: 'LoopFollow', upstream: 'loopandlearn/LoopFollow',
  container: 'LoopFollow.xcworkspace', scheme: 'LoopFollow', minIOS: '18.0', bundle: 'com.${team.wwdr_team_id}.LoopFollow', variables: '[]',
  noScript: 'For now only the dev branch of LoopFollow has one. Make sure the username is right and the branch is dev, and sync your fork.',
  buildTime: 'When it finishes, it appears in TestFlight.', pageBuildTime: 'When the build finishes, LoopFollow appears there.',
  firstTitle: 'Build LoopFollow with Xcode Cloud',
  firstNotice: '<p><b>This is an early test, and only the <code>dev</code> branch works for now.</b> LoopFollow\'s released version doesn\'t have the build script yet. We have finished this once, and LoopFollow reached TestFlight.</p>\n<ul><li><b>New copy:</b> in step 2, turn off <b>Copy the main branch only</b>.</li><li><b>Copy you already have:</b> open its <b>dev</b> branch on GitHub and tap <b>Sync fork</b>.</li><li><b>Both:</b> choose <b>dev</b> in step 4 and again in step 5.</li></ul>',
  firstWho: '<p><b>This works whether or not you have built LoopFollow before.</b> It adds only what your Apple account is missing. To follow more people, there are also guides for <a href="../loopfollow-second/">LoopFollow_Second</a> and <a href="../loopfollow-third/">LoopFollow_Third</a>.</p>\n' + already('LoopFollow', '<b>dev</b>') + '\n<p><b>If you already build LoopFollow with GitHub</b>, turn that build off when you finish here. In your fork, open <b>Actions</b>, choose the build, tap the <b>...</b> menu, and choose <b>Disable workflow</b>. If you build both ways, both could use the same build number, and TestFlight would refuse the second one.</p>',
  firstBefore: '<p>To learn what LoopFollow does and how to set it up, read <a href="https://loopfollowdocs.org/">LoopFollowDocs</a>.</p>',
  groupName: 'LoopFollow App Group', group: 'group.com.${team}.LoopFollow', identifierPrefix: 'com.${team}.LoopFollow',
  // The same as the "identifiers" lane in LoopFollow's Fastfile.
  identifiers: JSON.stringify([
    { name: 'LoopFollow', suffix: '', capabilities: ['APP_GROUPS', 'PUSH_NOTIFICATIONS'] },
    { name: 'LoopFollow Live Activity Extension', suffix: '.LoopFollowLAExtension', capabilities: ['APP_GROUPS'] },
    { name: 'LoopFollow Notification Service', suffix: '.LoopFollowNotificationService', capabilities: ['APP_GROUPS'] },
    { name: 'LoopFollow Watch App', suffix: '.watchkitapp', capabilities: ['APP_GROUPS'] },
    { name: 'LoopFollow Watch Complications', suffix: '.watchkitapp.widgets', capabilities: ['APP_GROUPS'] },
  ]),
  capabilityNames: apps.new.capabilityNames,
};
// LoopFollow_Second and LoopFollow_Third: LoopFollow in repositories of their own, to follow more than one person from the same phone.
// Each has its own workspace, app, identifiers and App Group. The scheme is called LoopFollow in all three.
for (const [key, which] of [['followSecond', 'Second'], ['followThird', 'Third']]) {
  const { follow } = apps, name = 'LoopFollow_' + which;
  apps[key] = {
    ...follow, folder: `loopfollow-${which.toLowerCase()}/`, shortcut: 'Set Up New ' + name, name, fork: name, upstream: 'loopandlearn/' + name,
    container: name + '.xcworkspace', bundle: `${follow.bundle}.${which}`, group: `${follow.group}.${which}`, identifierPrefix: `${follow.identifierPrefix}.${which}`,
    // The names the "identifiers" lane gives them.
    groupName: `LoopFollow${which} App Group`,
    identifiers: JSON.stringify(JSON.parse(follow.identifiers).map(i => ({ ...i, name: i.name.replace('LoopFollow', 'LoopFollow' + which) }))),
    noScript: 'Make sure the username is right, and sync your fork.',
    pageBuildTime: `When the build finishes, ${name} appears there.`,
    firstTitle: `Build ${name} with Xcode Cloud`,
    firstNotice: '', branches: 'main',
    firstWho: `<p><b>${name} is an extra copy of LoopFollow</b>, for following more than one person from the same phone. It is a separate app, with its own copy on GitHub and its own shortcut. For the first person, use <a href="../loopfollow/">the LoopFollow guide</a>.</p>\n<p><b>This works whether or not you have built ${name} before.</b> It adds only what your Apple account is missing.</p>\n${already(name)}\n<p><b>If you already build ${name} with GitHub</b>, turn that build off when you finish here. In your fork, open <b>Actions</b>, choose the build, tap the <b>...</b> menu, and choose <b>Disable workflow</b>. If you build both ways, both could use the same build number, and TestFlight would refuse the second one.</p>`,
  };
}
// What the guides say about later builds, with and without automatic updates.
for (const app of Object.values(apps)) {
  const isNew = app.page === 'page-new.html';
  app.branches ||= 'main,dev'; // the shortcut asks which one, if there is a choice
  const choice = app.branches.includes(',');
  app.copyDev = choice ? ' To get the development version as well, first turn off <b>Copy the main branch only</b>.' : '';
  app.chooseBranch = choice ? '<li>Choose <b>main</b> (the released version) or <b>dev</b> (the development version).</li>\n' : '';
  app.noticeBox = app.firstNotice ? `<div class="notice">\n${app.firstNotice}\n</div>\n` : '';
  app.mailNote = app.onlyPhones !== 'true' ? '' : `\n<p><b>Apple may email you that the build "has one or more issues"</b>, about Macs with Apple silicon and Apple Vision Pro. You can ignore that email: ${app.name} isn't made for those devices, and it works the same on your iPhone.</p>`;
  app.later = app.automatic !== 'true'
    ? (isNew ? '<p>Builds never start by themselves, and each one expires after 90 days. To build again, open your copy on GitHub and tap <b>Sync fork</b>, then run the shortcut in App Store Connect, tap <b>Check</b>, and tap <b>Start a build</b>.</p>'
      : '<p>To build again later, sync your fork, run the shortcut the same way, tap <b>Check</b>, then <b>Start a build</b>. Builds never start by themselves, and each one expires after 90 days, so build again before then.</p>')
    : `<p><b>Updates are automatic.</b> Apple builds the latest ${app.name} every Sunday and puts it in your TestFlight, so you don't have to sync your ${isNew ? 'copy on GitHub' : 'fork'}. Each build still expires after 90 days, so install a newer one before then. If Automatic Updates is on in TestFlight, they install by themselves.${isNew ? '' : ' <b>If you set this up before automatic updates existed</b>, sync your fork once, download the shortcut again, and run it. Tap <b>Check</b>, then <b>Turn on automatic updates</b>.'}</p>
<p>To get a new version sooner, run the shortcut, tap <b>Check</b>, then <b>Start a build</b>. The same form can turn automatic updates off. If Apple emails you that a build failed, no new version was made, and the ${app.name} you have installed keeps working until it expires.</p>`;
}
export const fill = (text, app) => text.replace(/\{\{(\w+)\}\}/g, (_, key) => {
  if (app[key] === undefined) throw new Error('no value for ' + key);
  return app[key];
});
