# Build Loop or Trio with Xcode Cloud

This is still in testing.

People who already build Loop or Trio with GitHub can use this to set up Xcode Cloud from an iPhone, without a Mac. The guides:

- Loop: https://loopkit.github.io/xcode-cloud-setup/
- Trio: https://loopkit.github.io/xcode-cloud-setup/trio/

**Trio works only from its `dev` branch for now.** The build script Xcode Cloud needs was added there in [nightscout/Trio#1914](https://github.com/nightscout/Trio/pull/1914) and isn't in `main` yet. Nobody has reported setting up Trio with this form on a real account yet.

The shortcut asks for your GitHub username once, when you add it. Each time you run it, it looks on GitHub for the build script in your fork, then opens a form on App Store Connect, in your own browser. It uses your existing sign-in there, never sees your password, and sends nothing to us. **Check** changes nothing, **Set up Xcode Cloud** creates the Xcode Cloud product and workflow, and **Start a build** starts a build.

It uses calls that Xcode and the App Store Connect website make but Apple doesn't document, so Apple could change them and it could stop working. EJM0 worked out the setup calls in [nightscout/Trio#1914](https://github.com/nightscout/Trio/pull/1914).

## Files

- `apps.mjs`: what differs between Loop and Trio. The other files are shared.
- `form.js`: the form. This is all the code that runs on Apple's page.
- `shortcut.py`: the shortcut's other steps: the questions, and looking for the build script.
- `page.html`: the guide.
- `build.mjs`: puts the guides and the signed shortcuts in `docs/`. Run `node build.mjs` on a Mac, or `node build.mjs trio` for one app. Signing changes a shortcut file every time, so if an app's form and steps didn't change, restore its shortcut with git.
- `signed.py`: opens a signed shortcut and stops the build unless it holds the right form. Build one app at a time.
- `test.mjs`: tests both forms in a browser against a stand-in for Apple's site. Run `node build.mjs`, then `node test.mjs`, and open http://localhost:8765/loop and http://localhost:8765/trio.

## First-time setup (early test)

`docs/new/` (https://loopkit.github.io/xcode-cloud-setup/new/) is for people who have never built Loop. The main guide doesn't link to it yet. Its shortcut runs twice. On developer.apple.com, `identifiers.js` creates the identifiers and App Group. On App Store Connect, `form.js` creates the app, sets up Xcode Cloud, and offers to add the person to TestFlight.

Every step has worked on an account that had never had Loop, with fixes along the way. Not tried yet: the final version from start to finish, a new GitHub account, and a second person.

## LoopFollow (early test)

`docs/loopfollow/` (https://loopkit.github.io/xcode-cloud-setup/loopfollow/) sets up LoopFollow, for new and existing builders alike. It uses the first-time page and both scripts. **It works only from LoopFollow's `dev` branch for now:** the build script was added there in [loopandlearn/LoopFollow#898](https://github.com/loopandlearn/LoopFollow/pull/898) and isn't in `main` yet. With that script it has worked once on a real Apple account, from identifiers to a build in TestFlight.

`docs/loopfollow-second/` and `docs/loopfollow-third/` do the same for [LoopFollow_Second](https://github.com/loopandlearn/LoopFollow_Second) and [LoopFollow_Third](https://github.com/loopandlearn/LoopFollow_Third), each with its own shortcut. They work from `main`, which has the build script. Nobody has tried them on a real Apple account yet. Build them with `node build.mjs followSecond` and `node build.mjs followThird`.
