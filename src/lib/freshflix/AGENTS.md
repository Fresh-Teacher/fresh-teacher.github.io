# Reelplexi
- Every Reelplexi request goes through the one signed request helper in reelplexi.server.ts and is refused when the key or signing secret is missing; an unsigned live key gets the server blocked.
- Player and download links are requested fresh on each press and never stored, because they expire.
