#!/bin/sh
# Sign the yt-studio browser in to YouTube (once per machine, and again whenever an upload finds it signed out).
#   sh bin/yt_login.sh          opens YouTube Studio in a normal Chrome window on the yt-studio profile
#   sh bin/yt_login.sh --path   prints the profile folder (INSTALL.md uses it to set up the yt-studio MCP server)
# A PERSON signs in, in that window: the agent never types a password or a code. Normal Chrome (not an automated one)
# is used so Google's sign-in accepts it; the yt-studio MCP server then opens the same profile already signed in.
# Close the window when done: the MCP server cannot open the profile while this window has it.
# Profile: $YT_PROFILE, else ${XDG_DATA_HOME:-~/.local/share}/auto-yt-shorts/yt-profile.
P=${YT_PROFILE:-${XDG_DATA_HOME:-$HOME/.local/share}/auto-yt-shorts/yt-profile}
[ "${1:-}" = "--path" ] && { echo "$P"; exit 0; }
mkdir -p "$P"
C=""
for c in google-chrome-stable google-chrome chrome; do command -v "$c" >/dev/null 2>&1 && { C=$(command -v "$c"); break; }; done
[ -z "$C" ] && [ -x "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" ] && C="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
for w in "${PROGRAMFILES:-}/Google/Chrome/Application/chrome.exe" "${LOCALAPPDATA:-}/Google/Chrome/Application/chrome.exe"; do
  [ -z "$C" ] && [ -f "$w" ] && C=$w; done
[ -z "$C" ] && { echo "Google Chrome is not installed: install it (INSTALL.md step 6), then run this again"; exit 1; }
# Same cookie storage as Playwright's Chrome (it uses --password-store=basic / --use-mock-keychain): otherwise the
# sign-in is saved where the automated browser cannot read it.
echo "opening YouTube Studio on the yt-studio profile ($P)"
echo "sign in to the channel's Google account in that window, check Studio shows the channel, then close the window."
exec "$C" --user-data-dir="$P" --password-store=basic --use-mock-keychain --no-first-run --no-default-browser-check \
  "https://studio.youtube.com"
