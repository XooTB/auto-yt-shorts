# Uploading a short to YouTube (SKILL.md step 12)

The upload goes through YouTube Studio in the **Playwright MCP browser** (the Playwright plugin; its tools are named
`mcp__plugin_playwright_playwright__browser_*`). That browser keeps a saved profile **per session folder**, signed in
to the channel by a person once (`INSTALL.md` step 7). So every run is started from a session opened in
this machine's **videos folder** (`SHORTS_VIDEOS`, set at install: `sh bin/machine.sh` prints it): from any other folder the browser has a different,
signed-out profile, and it cannot read the video either (it only reads files inside the session's folder).

## Rules
- **Only the DELIVERABLE file of this run.** Run `sh deliver.sh` in the project right before; upload the file it names.
- **Never type a password, a code or anything into a Google sign-in page, and never solve a CAPTCHA.** A sign-in page,
  "Verify it's you", a CAPTCHA or a "browser not secure" page ends the upload: write the run report ("the Playwright
  browser is signed out: open a session in <videos folder> and sign in, INSTALL.md step 7"), keep `upload.json`, stop.
- **Touch nothing else on the channel**: no other video, setting, comment, playlist or channel page. Close a dialog
  you did not expect with its Close / Cancel button; never confirm something you did not set out to do.
- **Find elements by their role and name in `browser_snapshot`, never by screen position.** Studio's layout changes;
  the names below are what to look for, not exact strings. After every field you fill, read the snapshot back and
  check it holds what you typed.
- **Never upload twice.** Before starting, check `uploads.log` (skill root) for this slug. If an earlier try was cut
  off, open the Content page and look for a video with this title first; if it is there, finish that one instead.

## Steps
1. **Check the inputs.** `out/<slug>/upload.json` exists (SKILL.md step 12). Title ≤100 characters, description ≤5000,
   tags ≤500 characters in all. Studio rejects `<` and `>` anywhere in the title or description: take them out.
   The session's folder is the videos folder and the video is inside it (the project lives there); if not: run report.
2. **Open Studio.** `browser_navigate` to `https://studio.youtube.com`, then `browser_snapshot`. A sign-in or verify
   page here: stop (Rules). The dashboard shows the channel name: it should be the channel this skill uploads to.
3. **Start the upload.** The **Create** button (top right) → **Upload videos**. In the dialog, click **Select files**;
   the click opens a file chooser: `browser_file_upload` with the video's absolute path. The dialog switches to
   **Details** while the file uploads.
4. **Details** (all from `upload.json`):
   - **Title** textbox: select all, then type the title (Studio pre-fills the file name). **Description** textbox:
     type the description. Read both back.
   - **Audience**: the radio **"No, it's not made for kids"** when `made_for_kids` is false (it is required).
   - **Altered content** (if Studio asks): answer from `contains_synthetic_media` (false: **No**).
   - **Show more**: **Tags**: type them comma-separated, then check the chips. **Language**: `default_language`
     (English). **Category**: from `category_id` (28 = Science & Technology). Leave everything else as it is.
   - No thumbnail and no playlist: Shorts take their frame from the video.
5. **Next** through **Video elements** and **Checks** (change nothing there). Note what Checks reports
   (copyright, restrictions) for the run report; a copyright claim on our own score is reported, not argued.
6. **Visibility**: the radio for `privacy` (**Private**, **Unlisted** or **Public**). When `upload.json` has
   `publish_at`, choose **Schedule** and set that date and time instead. Before saving, copy the **Video link** the
   dialog shows (`https://youtube.com/shorts/<id>` or `https://youtu.be/<id>`): the id is the part after the last `/`.
7. **Wait for the upload to finish, then save.** The dialog's status line must say the upload is complete (processing
   may still run; that is fine). Closing the browser before then kills the upload. Then **Save** (or **Publish** /
   **Schedule**, whichever the button says). Close the "Video published" / "Video saved" dialog with its Close button.
8. **Check and record.** Open `https://studio.youtube.com/video/<id>/edit`, snapshot, and check the title and the
   visibility are what you set. Take one screenshot to `out/<slug>/upload/studio.png`. Append one line to
   `uploads.log` in the skill folder: `YYYY-MM-DD <slug> | <title> | https://youtube.com/shorts/<id> | <privacy or
   publish_at>`. Commit the skill and end the run with the video link.

## If something goes wrong
| What you see | What to do |
|---|---|
| Sign-in, "Verify it's you", CAPTCHA, "This browser or app may not be secure" | Stop (Rules). A person signs in again (`INSTALL.md` step 7). |
| The file chooser does not take the file ("access denied", outside roots) | The session is not in the videos folder, or the project is not inside it: run report. |
| The upload stalls at the same percentage for 10 minutes | Close the dialog, delete the stuck draft from Content only if it is this run's video with this title, start again once; a second stall: run report. |
| "Daily upload limit reached" | Stop: run report; upload this short in the next run (the video and `upload.json` stay). |
| `mcp__plugin_playwright_playwright__*` tools are missing | The Playwright plugin is not installed or not on: `INSTALL.md` step 7. Run report, stop. |
| The browser says the profile is in use | A Chrome window from `bin/yt_login.sh` is still open on the profile: run report ("close that Chrome window"), stop. |
