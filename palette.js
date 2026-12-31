/* Brick colours shared by Construction mode and the preview tool. */
(function (root) {
  "use strict";
  const LIST = [
    ["white", "White", 0xf1eee5], ["black", "Black", 0x2b303a], ["lightGray", "Light grey", 0xaeb4b8], ["darkGray", "Dark grey", 0x646b73],
    ["red", "Red", 0xc0352f], ["darkRed", "Dark red", 0x7c2425], ["orange", "Orange", 0xe3721c], ["yellow", "Yellow", 0xf2c230],
    ["lime", "Lime", 0xa3c51c], ["green", "Green", 0x2e8b45], ["darkGreen", "Dark green", 0x1f5134], ["sandGreen", "Sand green", 0x86a893],
    ["blue", "Blue", 0x2d6db3], ["darkBlue", "Dark blue", 0x1d3f66], ["mediumBlue", "Medium blue", 0x6a9bd8],
    ["tan", "Tan", 0xd9c08f], ["darkTan", "Dark tan", 0x948563], ["reddishBrown", "Reddish brown", 0x74402a], ["darkBrown", "Dark brown", 0x432b22],
    ["gold", "Pearl gold", 0xc9992e], ["glass", "Trans dark", 0x2e3d4a], ["transClear", "Trans clear", 0xdcecf2], ["transBlue", "Trans blue", 0x6cc3e8],
    ["transGreen", "Trans green", 0x6fdc7c], ["transYellow", "Trans yellow", 0xffd23f], ["transRed", "Trans red", 0xe0483d]
  ];
  const OPACITY = { glass: .82, transClear: .42, transBlue: .7, transGreen: .75, transYellow: .85, transRed: .78 };
  const api = {
    COLORS: Object.fromEntries(LIST.map(([id, , hex]) => [id, hex])),
    COLOR_NAMES: Object.fromEntries(LIST.map(([id, name]) => [id, name])),
    OPACITY
  };
  if (typeof module !== "undefined") module.exports = api;
  else root.Palette = api;
})(typeof window !== "undefined" ? window : this);
