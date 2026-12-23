#!/bin/sh
# Fallback sign-in for the upload browser (INSTALL.md step 7.4): when Google refuses to sign in inside the automated
# Playwright window, open the SAME profile in a normal Chrome window, where a person signs in.
#   sh bin/yt_login.sh <profile-folder>   the Playwright MCP profile of the videos-folder session, e.g.
#                                         ~/.cache/ms-playwright-mcp/mcp-chrome-<hash> (the newest one)
# A PERSON signs in, in that window: the agent never types a password or a code. Close the window when done: the
# Playwright browser cannot open the profile while this window has it.
P=${1:?usage: sh bin/yt_login.sh <playwright profile folder>}
[ -d "$P" ] || { echo "no such folder: $P (open the Playwright browser once from a session in the videos folder first)"; exit 1; }
C=""
for c in google-chrome-stable google-chrome chrome; do command -v "$c" >/dev/null 2>&1 && { C=$(command -v "$c"); break; }; done
[ -z "$C" ] && [ -x "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" ] && C="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
for w in "${PROGRAMFILES:-}/Google/Chrome/Application/chrome.exe" "${LOCALAPPDATA:-}/Google/Chrome/Application/chrome.exe"; do
  [ -z "$C" ] && [ -f "$w" ] && C=$w; done
[ -z "$C" ] && { echo "Google Chrome is not installed: install it (INSTALL.md step 7), then run this again"; exit 1; }
# Same cookie storage as Playwright's Chrome (it uses --password-store=basic / --use-mock-keychain): otherwise the
# sign-in is saved where the automated browser cannot read it.
echo "opening YouTube Studio in normal Chrome on the Playwright profile ($P)"
echo "sign in to the channel's Google account in that window, check Studio shows the channel, then close the window."
exec "$C" --user-data-dir="$P" --password-store=basic --use-mock-keychain --no-first-run --no-default-browser-check \
  "https://studio.youtube.com"
