# Shell Tints

Watch the top bar and Ubuntu Dock as you switch between Files and Sublime Text. Both pick up the color of the window touching the top bar. Open Activities and the desktop settles back to charcoal.

![GNOME Shell switching between Files, Sublime Text with the Mariana theme, and the Activities overview](media/shell-tints.gif)

[Watch the full-resolution demo](media/shell-tints.mp4) · Recorded on Ubuntu with GNOME Shell 50.1 and a fixed Ubuntu Dock.

## Two independent extensions

- **[Panel Tint](panel-tint@local/)** samples a narrow strip near the top of a window and picks black or white panel text and icons for contrast. If two windows touch the bar, the focused one wins. Ubuntu Dock can use the same color, even with auto-hide enabled. Panel Tint also removes the full-length dock’s one-pixel inner border.
- **[Overview Ink](overview-ink@local/)** gives Activities and the app grid a `#131313` background. Turn off **Fine dots** in preferences for a solid color.

Panel Tint processes pixels in memory on your device. It checks for color changes every 750 ms and on desktop events. Both the panel and dock use the same sample.

## Install on GNOME Shell 50

Download [Panel Tint](https://github.com/iamcodedoctor/shell-tints/raw/main/panel-tint@local.shell-extension.zip) and [Overview Ink](https://github.com/iamcodedoctor/shell-tints/raw/main/overview-ink@local.shell-extension.zip). From the folder containing the ZIPs, run the commands for the extensions you want.

```sh
gnome-extensions install --force panel-tint@local.shell-extension.zip
gnome-extensions install --force overview-ink@local.shell-extension.zip
```

Sign out and back in, then enable your choices.

```sh
gnome-extensions enable panel-tint@local
gnome-extensions enable overview-ink@local
```

Open **Extensions → Panel Tint → Preferences** and turn off **Match dock to panel color** to keep Ubuntu Dock’s own background while the top bar follows your windows.
