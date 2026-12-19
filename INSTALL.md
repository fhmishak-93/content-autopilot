# Content Autopilot — install instructions for Claude Code

> You are Claude Code and the user gave you this link to set up Content Autopilot.
> Follow these steps in order. Talk to the user in their language (default Bahasa Melayu).

**Kit source**
- Repo: `https://github.com/fhmishak-93/content-autopilot`
- The kit is the repo root.

## 1. Choose the mode and the workspace folder
Two setups. Ask only if it is not obvious from the user's words:
- **Client mode** (default): one workspace = one business. Used on the client's own Claude (their laptop or their claude.ai cloud), or by a business running its own content.
- **Agency mode**: one workspace for an agency that runs many clients from its own Claude: each client is a folder `clients/<slug>/`, and one weekly run does every client. Choose it when the user says it is for their agency / all their clients.

Folder:
- **Local (laptop/PC)**: default `~/ContentAutopilot/<business-slug>` (Windows: `%USERPROFILE%\ContentAutopilot\<business-slug>`). If the current folder is already empty or already a workspace (has `autopilot.config.json`), use it.
- **Cloud session (claude.ai/code)**: the workspace is the root of the repository this session opened.
- Agency mode: default `~/ContentAutopilot/agency` locally, or the root of the agency's private GitHub repo in the cloud.

## 2. Install (or update)
```bash
git clone --depth 1 https://github.com/fhmishak-93/content-autopilot /tmp/content-autopilot-kit
bash /tmp/content-autopilot-kit/scripts/init.sh "<workspace folder>"            # client mode
bash /tmp/content-autopilot-kit/scripts/init.sh --agency "<workspace folder>"   # agency mode
rm -rf /tmp/content-autopilot-kit
```
On Windows run these in Git Bash (Claude Code's shell); use a temp folder under the user's home if `/tmp` is not writable.
If the clone asks for a login, the repo is private: the user must be signed in to a GitHub account that can read it (or ask the kit owner to make it public).

Re-running these steps on an existing workspace (with the same mode) is the **update**: skills and scripts are refreshed, `brand.md`, `autopilot.config.json`, `.env` and posts are kept.

## 3. Open the workspace
The skills are project skills in `<workspace>/.claude/skills/`, so Claude Code loads them when started in that folder.
- If this session is already in the workspace folder: tell the user to restart Claude Code here (or run `/reload` if available) so the new skills load, then run `/autopilot-setup`.
- Otherwise tell the user: `cd "<workspace folder>"` then `claude`, then type `/autopilot-setup`.
- If you can't wait for a restart, read `<workspace>/.claude/skills/autopilot-setup/SKILL.md` and follow it directly from the workspace folder.

## 4. Done
Summarise: where the workspace is, which mode, what was installed, and that the next step is `/autopilot-setup` (in agency mode it sets up the first client; run it again for each new client).

For a cloud workspace, remind the user that the cloud environment's network must allow `uploads.buffer.com` (media uploads to Buffer) and, if Drive media is used, `www.googleapis.com`.
