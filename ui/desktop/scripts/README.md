# Bataky

Put `bataky` in your $PATH if you want to launch via:

```
bataky .
```

This will open batak GUI from any path you specify

# Unregister Deeplink Protocols (macos only)

`unregister-deeplink-protocols.js` is a script to unregister the deeplink protocol used by batak like `batak://`.
This is handy when you want to test deeplinks with the development version of Batak.

# Usage

To unregister the deeplink protocols, run the following command in your terminal:
Then launch Batak again and your deeplinks should work from the latest launched batak application as it is registered on startup.

```bash
node scripts/unregister-deeplink-protocols.js
```

