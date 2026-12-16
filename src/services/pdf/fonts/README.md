# PDF fonts

Nunito Regular, Bold and ExtraBold (static TTF from Google Fonts, `v32`),
licensed under the SIL Open Font License 1.1 (`OFL.txt`). Each `nunito-*.ts`
module holds the TTF as base64 so the Cloudflare Worker bundle needs no binary
loader. `render.ts` embeds them with `@pdf-lib/fontkit` (subset) and falls back
to Helvetica when a text has glyphs Nunito lacks (research R12).

To regenerate, base64-encode the TTF into the matching module:

```bash
base64 -w0 Nunito-Regular.ttf
```
