# Tally agent — build, package, and install on a dealer machine

## 0. One-time per new dealer machine: register it with the gateway

Each physical dealer machine is one agent entry in `tally-gateway/agentConfigurations.js` —
the gateway won't route jobs to a machine it doesn't know about.

1. Generate a strong API key for this machine (don't reuse one from another machine):
   ```
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
2. Add an entry to `tally-gateway/agentConfigurations.js`:
   ```js
   {
     agentId: "th-<dealer-name>-prd",
     apiKey: "<the key you just generated>",
     dealerCodes: ["D00X"],
   },
   ```
3. Deploy/restart the gateway so it picks up the new config.
4. Keep that API key handy — it goes into the setup wizard below.

## 1. Build the bundle (on a dev machine — Linux/macOS/Windows, `pkg` cross-compiles)

```
cd tally
npm install
npm run build:win
```

This produces `tally/deploy/tally-agent.exe` (Node runtime bundled in — nothing needs to
be pre-installed on the dealer machine).

Download NSSM from nssm.cc, extract `win64/nssm.exe`, and place it in `tally/deploy/`
next to the exe (it's a binary, not checked into git — fetch it fresh per build or keep
one copy you reuse).

What's in this folder when you're done:

- `tally-agent.exe` — the packaged agent
- `nssm.exe` — service manager
- `install.bat` — one-time setup + service install
- `uninstall.bat` — stops and removes the service

Zip the whole `deploy` folder — that's the one artifact you carry to the dealer machine.

## 2. Get it onto the dealer machine

RDP file copy, USB drive, shared network folder, or remote-support tool (TeamViewer/
AnyDesk) — whatever your team already uses for that site. Extract to a **permanent**
location (e.g. `C:\TallyAgent\`), not Desktop/Downloads — the service runs with this
folder as its working directory for as long as it's installed.

## 3. Install (run as Administrator)

1. Right-click `install.bat` → **Run as administrator**.
2. It runs `tally-agent.exe --setup` and prompts for:
   - Agent API key (from step 0)
   - Full path to `tally.exe` on this machine (validated to exist)
   - Tally TDL load code
   - Full path where Tally should write its export JSON (parent folder validated to exist)
3. It writes `.env`, registers the `TallyAgent` Windows service (auto-start, restart on
   crash, logs redirected to `logs\`), and starts it.

## 4. Verify

1. `services.msc` → **TallyAgent** → Status **Running**, Startup type **Automatic**.
2. `logs\service.out.log` → should show `Agent started, waiting for jobs`.
3. Trigger a real job from BYD and confirm it's processed.
4. **Reboot test**: restart the machine without logging in, then recheck the service
   status and log — this is the actual proof "no manual intervention" holds.

## Ongoing operations

- **Reconfigure**: re-run `tally-agent.exe --setup` from this folder, then
  `nssm restart TallyAgent`.
- **Upgrade**: `nssm stop TallyAgent`, replace `tally-agent.exe`, `nssm start TallyAgent`.
  `.env` and `logs\` are untouched.
- **Decommission**: run `uninstall.bat` (removes the service, leaves `.env`/`logs\` in
  place in case of a reinstall).

## Known snags

- **Antivirus/SmartScreen** may flag the unsigned exe (common for `pkg` output). If it
  gets quarantined, add an exclusion for the folder, or plan to code-sign the exe.
- **Outbound HTTPS** to `thcmconnect.tatahitachi.co.in` must be reachable from the
  dealer site's network — check `logs\service.err.log` for `Polling the gateway failed`
  if jobs never seem to arrive.
